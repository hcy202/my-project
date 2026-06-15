/**
 * 任务分发器 - 调度和执行任务
 *
 * 功能：
 * - 从队列取任务分配给 Agent
 * - 并发控制
 * - 超时处理
 * - 结果收集
 */
import { spawn } from 'child_process';
import { TaskQueue, STATUS } from './task-queue.js';
import { loadConfig, log, sleep, ts, genId } from './utils.js';

class Agent {
  constructor(id, type) {
    this.id = id;
    this.type = type;
    this.busy = false;
    this.currentTask = null;
    this.totalCompleted = 0;
    this.totalFailed = 0;
    this.startedAt = ts();
  }

  toJSON() {
    return {
      id: this.id,
      type: this.type,
      busy: this.busy,
      currentTask: this.currentTask?.id || null,
      completed: this.totalCompleted,
      failed: this.totalFailed,
    };
  }
}

class Dispatcher {
  constructor() {
    this.config = loadConfig('config.yaml');
    this.queue = new TaskQueue(this.config.dispatcher.queue_file);
    this.agents = new Map();
    this.running = false;
    this.maxConcurrency = this.config.dispatcher.max_concurrency;
    this.taskTimeoutMs = this.config.dispatcher.task_timeout_ms;
    this._pollTimer = null;
  }

  /** 创建 Agent 池 */
  initAgentPool() {
    const poolConfig = this.config.agent_pool;
    for (const agentDef of poolConfig.agent_types) {
      for (let i = 0; i < agentDef.concurrency; i++) {
        const agentId = `${agentDef.name}-${i + 1}`;
        this.agents.set(agentId, new Agent(agentId, agentDef.name));
      }
    }
    log('info', `Agent pool initialized: ${this.agents.size} agents`, {
      types: poolConfig.agent_types.map(a => `${a.name}x${a.concurrency}`)
    });
  }

  /** 获取空闲 Agent */
  getIdleAgent(type = null) {
    for (const agent of this.agents.values()) {
      if (!agent.busy) {
        if (!type || agent.type === type) return agent;
      }
    }
    return null;
  }

  /** 启动分发循环 */
  start() {
    if (this.running) return;
    this.running = true;
    this.initAgentPool();
    log('info', 'Dispatcher started', { maxConcurrency: this.maxConcurrency });
    this._poll();
  }

  /** 停止分发 */
  stop() {
    this.running = false;
    if (this._pollTimer) clearTimeout(this._pollTimer);
    log('info', 'Dispatcher stopped');
  }

  /** 轮询队列 */
  async _poll() {
    if (!this.running) return;

    try {
      // 尝试分配任务
      let dispatched = 0;
      while (dispatched < this.maxConcurrency) {
        const agent = this.getIdleAgent();
        if (!agent) break;

        const task = this.queue.getNext(agent.type);
        if (!task) break;

        await this._dispatch(task, agent);
        dispatched++;
      }
    } catch (err) {
      log('error', `Poll error: ${err.message}`);
    }

    // 下次轮询
    this._pollTimer = setTimeout(() => this._poll(), 1000);
  }

  /** 分发任务给 Agent */
  async _dispatch(task, agent) {
    agent.busy = true;
    agent.currentTask = task;
    this.queue.markRunning(task.id, agent.id);

    log('info', `Dispatching task ${task.id} to agent ${agent.id}`, {
      type: task.type, priority: task.priority
    });

    // 超时控制
    const timeout = setTimeout(() => {
      log('warn', `Task ${task.id} timed out`);
      this._taskDone(task, agent, null, 'Task timed out');
    }, this.taskTimeoutMs);

    try {
      // 执行任务
      const result = await this._executeTask(task, agent);
      clearTimeout(timeout);
      this._taskDone(task, agent, result, null);
    } catch (err) {
      clearTimeout(timeout);
      this._taskDone(task, agent, null, err.message);
    }
  }

  /** 执行任务 - 通过 Claude CLI */
  async _executeTask(task, agent) {
    return new Promise((resolve, reject) => {
      const prompt = this._buildPrompt(task, agent);
      const args = [
        '-p', prompt,
        '--output-format', 'text',
        '--max-turns', '5',
      ];

      // 如果任务指定了工作目录
      const cwd = task.payload?.cwd || process.cwd();

      log('info', `Executing: claude ${args.slice(0, 2).join(' ')}...`, {
        taskId: task.id, agent: agent.id
      });

      const child = spawn('claude', args, {
        cwd,
        shell: true,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env },
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', data => { stdout += data.toString(); });
      child.stderr.on('data', data => { stderr += data.toString(); });

      child.on('close', code => {
        if (code === 0) {
          resolve({ output: stdout.trim(), exitCode: code });
        } else {
          reject(new Error(`Claude exited with code ${code}: ${stderr.trim()}`));
        }
      });

      child.on('error', err => {
        reject(new Error(`Failed to spawn claude: ${err.message}`));
      });
    });
  }

  /** 构建 Agent 提示词 */
  _buildPrompt(task, agent) {
    const parts = [];

    // Agent 角色
    parts.push(`[Agent: ${agent.type}] [Task ID: ${task.id}]`);

    // 任务描述
    parts.push(task.payload.prompt || task.payload.description || JSON.stringify(task.payload));

    // 依赖任务的结果
    if (task.dependsOn?.length > 0) {
      const depResults = task.dependsOn
        .map(depId => this.queue.get(depId))
        .filter(d => d?.result)
        .map(d => `[${d.id} result]: ${d.result.output?.slice(0, 500)}`)
        .join('\n');

      if (depResults) {
        parts.push(`\n--- Dependency Results ---\n${depResults}`);
      }
    }

    return parts.join('\n');
  }

  /** 任务完成处理 */
  _taskDone(task, agent, result, error) {
    agent.busy = false;
    agent.currentTask = null;

    if (error) {
      this.queue.markFailed(task.id, error);
      agent.totalFailed++;
    } else {
      this.queue.markDone(task.id, result);
      agent.totalCompleted++;
    }
  }

  /** 获取状态 */
  getStatus() {
    return {
      running: this.running,
      agents: Array.from(this.agents.values()).map(a => a.toJSON()),
      queue: this.queue.stats(),
    };
  }

  /** 获取队列引用 */
  getQueue() {
    return this.queue;
  }
}

export { Dispatcher, Agent };
