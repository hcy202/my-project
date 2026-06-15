/**
 * 工作流引擎 - DAG 任务编排
 *
 * 功能：
 * - 定义工作流（YAML 格式）
 * - DAG 依赖解析
 * - 串行/并行/条件执行
 * - 结果聚合
 */
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { parse as parseYaml } from 'yaml';
import { Dispatcher } from './dispatcher.js';
import { loadConfig, log, genId, ts } from './utils.js';

class WorkflowStep {
  constructor(def) {
    this.id = def.id;
    this.name = def.name || def.id;
    this.type = def.type; // agent-task | parallel | serial | condition
    this.agentType = def.agent_type || 'coder';
    this.prompt = def.prompt;
    this.dependsOn = def.depends_on || [];
    this.condition = def.condition; // JavaScript 表达式
    this.children = (def.children || []).map(c => new WorkflowStep(c));
    this.status = 'pending';
    this.result = null;
    this.taskId = null;
  }
}

class Workflow {
  constructor(def) {
    this.id = def.id || genId('wf');
    this.name = def.name;
    this.description = def.description;
    this.steps = (def.steps || []).map(s => new WorkflowStep(s));
    this.status = 'pending';
    this.createdAt = ts();
    this.startedAt = null;
    this.completedAt = null;
    this.context = {}; // 步骤间共享上下文
  }
}

class WorkflowEngine {
  constructor(dispatcher) {
    this.dispatcher = dispatcher;
    this.workflows = new Map();
    this.workflowsDir = join(process.cwd(), 'workflows');
    this._loadWorkflows();
  }

  /** 加载预定义工作流 */
  _loadWorkflows() {
    if (!existsSync(this.workflowsDir)) return;

    const files = readdirSync(this.workflowsDir).filter(f => f.endsWith('.yaml') || f.endsWith('.yml'));
    for (const file of files) {
      try {
        const content = readFileSync(join(this.workflowsDir, file), 'utf-8');
        const def = parseYaml(content);
        if (def.id) {
          this.workflows.set(def.id, def);
          log('info', `Loaded workflow: ${def.id} (${def.name})`);
        }
      } catch (err) {
        log('warn', `Failed to load workflow ${file}: ${err.message}`);
      }
    }
  }

  /** 列出可用工作流 */
  listWorkflows() {
    return Array.from(this.workflows.values()).map(w => ({
      id: w.id,
      name: w.name,
      description: w.description,
      steps: w.steps?.length || 0,
    }));
  }

  /** 启动工作流 */
  async run(workflowId, input = {}) {
    const def = this.workflows.get(workflowId);
    if (!def) throw new Error(`Workflow not found: ${workflowId}`);

    const workflow = new Workflow({ ...def, id: genId('wf') });
    workflow.context = { ...input };
    workflow.status = 'running';
    workflow.startedAt = ts();

    log('info', `Starting workflow: ${workflow.name}`, { wfId: workflow.id });

    try {
      await this._executeSteps(workflow, workflow.steps);
      workflow.status = 'done';
    } catch (err) {
      workflow.status = 'failed';
      log('error', `Workflow ${workflow.id} failed: ${err.message}`);
    }

    workflow.completedAt = ts();
    log('info', `Workflow ${workflow.id} completed`, { status: workflow.status });
    return workflow;
  }

  /** 执行步骤列表 */
  async _executeSteps(workflow, steps) {
    // 按依赖排序
    const sorted = this._topoSort(steps);

    for (const step of sorted) {
      // 检查条件
      if (step.condition) {
        const shouldRun = this._evalCondition(step.condition, workflow.context);
        if (!shouldRun) {
          step.status = 'skipped';
          log('info', `Step ${step.id} skipped (condition not met)`);
          continue;
        }
      }

      // 执行步骤
      step.status = 'running';

      if (step.type === 'parallel' && step.children.length > 0) {
        // 并行执行子步骤
        const promises = step.children.map(child => this._executeStep(workflow, child));
        const results = await Promise.allSettled(promises);
        step.result = results.map(r => r.status === 'fulfilled' ? r.value : { error: r.reason?.message });
        step.status = results.every(r => r.status === 'fulfilled') ? 'done' : 'partial';

      } else if (step.type === 'serial' && step.children.length > 0) {
        // 串行执行子步骤
        const results = [];
        for (const child of step.children) {
          const result = await this._executeStep(workflow, child);
          results.push(result);
        }
        step.result = results;
        step.status = 'done';

      } else {
        // 单个 Agent 任务
        step.result = await this._executeStep(workflow, step);
        step.status = 'done';
      }

      // 保存结果到上下文
      workflow.context[step.id] = step.result;
    }
  }

  /** 执行单个步骤 */
  async _executeStep(workflow, step) {
    log('info', `Executing step: ${step.id}`, { agentType: step.agentType });

    // 创建任务
    const queue = this.dispatcher.getQueue();
    const task = queue.submit({
      type: step.agentType,
      payload: {
        prompt: this._interpolate(step.prompt, workflow.context),
        workflowId: workflow.id,
        stepId: step.id,
      },
      priority: 3,
      dependsOn: step.dependsOn,
    });

    step.taskId = task.id;

    // 等待任务完成（轮询）
    return new Promise((resolve, reject) => {
      const check = () => {
        const current = queue.get(task.id);
        if (!current) {
          reject(new Error('Task not found'));
          return;
        }

        if (current.status === 'done') {
          resolve(current.result);
        } else if (current.status === 'failed') {
          reject(new Error(current.error));
        } else {
          setTimeout(check, 2000);
        }
      };
      check();
    });
  }

  /** 拓扑排序 */
  _topoSort(steps) {
    const sorted = [];
    const visited = new Set();
    const stepMap = new Map(steps.map(s => [s.id, s]));

    function visit(step) {
      if (visited.has(step.id)) return;
      visited.add(step.id);
      for (const depId of step.dependsOn) {
        const dep = stepMap.get(depId);
        if (dep) visit(dep);
      }
      sorted.push(step);
    }

    for (const step of steps) visit(step);
    return sorted;
  }

  /** 条件求值 */
  _evalCondition(expr, context) {
    try {
      const fn = new Function('context', `return ${expr}`);
      return !!fn(context);
    } catch {
      return true; // 条件出错时默认执行
    }
  }

  /** 模板插值 */
  _interpolate(template, context) {
    if (!template) return '';
    return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_, path) => {
      const val = path.split('.').reduce((obj, key) => obj?.[key], context);
      return val !== undefined ? String(val) : `{{${path}}}`;
    });
  }
}

export { WorkflowEngine, Workflow, WorkflowStep };
