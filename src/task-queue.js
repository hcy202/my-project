/**
 * 任务队列 - 文件持久化 + 内存缓存
 *
 * 功能：
 * - 任务提交、查询、取消
 * - 优先级排序
 * - 依赖关系
 * - 状态追踪：pending → queued → running → done/failed/cancelled
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { ensureDataDir, genId, ts, log } from './utils.js';

const STATUS = {
  PENDING: 'pending',
  QUEUED: 'queued',
  RUNNING: 'running',
  DONE: 'done',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
};

class Task {
  constructor({ id, type, payload, priority = 5, dependsOn = [], metadata = {} }) {
    this.id = id || genId('task');
    this.type = type;
    this.payload = payload;
    this.priority = priority; // 1=最高, 10=最低
    this.dependsOn = dependsOn || [];
    this.metadata = metadata;
    this.status = STATUS.PENDING;
    this.createdAt = ts();
    this.updatedAt = ts();
    this.startedAt = null;
    this.completedAt = null;
    this.result = null;
    this.error = null;
    this.attempts = 0;
    this.maxAttempts = 3;
    this.assignedAgent = null;
  }
}

class TaskQueue {
  constructor(queueFile) {
    this.queueFile = queueFile || join(ensureDataDir(), 'task-queue.json');
    this.tasks = new Map();
    this._load();
  }

  _load() {
    if (existsSync(this.queueFile)) {
      try {
        const data = JSON.parse(readFileSync(this.queueFile, 'utf-8'));
        for (const t of data.tasks || []) {
          this.tasks.set(t.id, t);
        }
        log('info', `Loaded ${this.tasks.size} tasks from queue`);
      } catch (err) {
        log('warn', `Failed to load queue: ${err.message}`);
      }
    }
  }

  _save() {
    try {
      const data = {
        version: 1,
        savedAt: ts(),
        tasks: Array.from(this.tasks.values()),
      };
      writeFileSync(this.queueFile, JSON.stringify(data, null, 2));
    } catch (err) {
      log('error', `Failed to save queue: ${err.message}`);
    }
  }

  /** 提交任务 */
  submit(taskDef) {
    const task = new Task(taskDef);
    task.status = STATUS.QUEUED;
    this.tasks.set(task.id, task);
    this._save();
    log('info', `Task submitted: ${task.id}`, { type: task.type, priority: task.priority });
    return task;
  }

  /** 批量提交 */
  submitBatch(taskDefs) {
    return taskDefs.map(def => this.submit(def));
  }

  /** 获取下一个可执行任务（考虑依赖） */
  getNext(agentType = null) {
    const candidates = Array.from(this.tasks.values())
      .filter(t => t.status === STATUS.QUEUED)
      .filter(t => this._depsResolved(t))
      .sort((a, b) => a.priority - b.priority || new Date(a.createdAt) - new Date(b.createdAt));

    // 如果指定了 agent 类型，优先匹配
    if (agentType) {
      const matched = candidates.find(t => t.type === agentType);
      if (matched) return matched;
    }

    return candidates[0] || null;
  }

  /** 检查依赖是否已解决 */
  _depsResolved(task) {
    return (task.dependsOn || []).every(depId => {
      const dep = this.tasks.get(depId);
      return dep && dep.status === STATUS.DONE;
    });
  }

  /** 标记任务开始执行 */
  markRunning(taskId, agentId) {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    task.status = STATUS.RUNNING;
    task.startedAt = ts();
    task.updatedAt = ts();
    task.attempts++;
    task.assignedAgent = agentId;
    this._save();
    return task;
  }

  /** 标记任务完成 */
  markDone(taskId, result) {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    task.status = STATUS.DONE;
    task.completedAt = ts();
    task.updatedAt = ts();
    task.result = result;
    this._save();
    log('info', `Task done: ${taskId}`);
    return task;
  }

  /** 标记任务失败 */
  markFailed(taskId, error) {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    task.error = error;
    task.updatedAt = ts();

    if (task.attempts < task.maxAttempts) {
      task.status = STATUS.QUEUED; // 重试
      log('warn', `Task ${taskId} failed, will retry (${task.attempts}/${task.maxAttempts})`);
    } else {
      task.status = STATUS.FAILED;
      task.completedAt = ts();
      log('error', `Task ${taskId} permanently failed`);
    }
    this._save();
    return task;
  }

  /** 取消任务 */
  cancel(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) return null;
    task.status = STATUS.CANCELLED;
    task.updatedAt = ts();
    task.completedAt = ts();
    this._save();
    return task;
  }

  /** 查询任务 */
  get(taskId) {
    return this.tasks.get(taskId) || null;
  }

  /** 列出任务 */
  list({ status, type, limit = 50 } = {}) {
    let tasks = Array.from(this.tasks.values());
    if (status) tasks = tasks.filter(t => t.status === status);
    if (type) tasks = tasks.filter(t => t.type === type);
    return tasks.slice(0, limit);
  }

  /** 队列统计 */
  stats() {
    const all = Array.from(this.tasks.values());
    return {
      total: all.length,
      queued: all.filter(t => t.status === STATUS.QUEUED).length,
      running: all.filter(t => t.status === STATUS.RUNNING).length,
      done: all.filter(t => t.status === STATUS.DONE).length,
      failed: all.filter(t => t.status === STATUS.FAILED).length,
      cancelled: all.filter(t => t.status === STATUS.CANCELLED).length,
    };
  }

  /** 清理已完成任务 */
  cleanup(olderThanMs = 86400000) {
    const cutoff = Date.now() - olderThanMs;
    let cleaned = 0;
    for (const [id, task] of this.tasks) {
      if ([STATUS.DONE, STATUS.FAILED, STATUS.CANCELLED].includes(task.status)) {
        const completed = new Date(task.completedAt).getTime();
        if (completed < cutoff) {
          this.tasks.delete(id);
          cleaned++;
        }
      }
    }
    if (cleaned > 0) {
      this._save();
      log('info', `Cleaned up ${cleaned} old tasks`);
    }
    return cleaned;
  }
}

export { TaskQueue, Task, STATUS };
