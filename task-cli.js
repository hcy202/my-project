#!/usr/bin/env node
/**
 * Claude Cluster CLI
 *
 * 命令：
 *   cluster start              启动集群（负载均衡器 + 任务分发器）
 *   cluster gateway             仅启动 API 网关
 *   cluster dashboard           打开监控面板
 *   cluster status              查看集群状态
 *   cluster submit <file>       提交批量任务
 *   cluster run <workflow>      运行工作流
 *   cluster workflows           列出可用工作流
 *   cluster queue               查看任务队列
 *   cluster endpoints           查看端点状态
 */
import { existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Dispatcher } from './src/dispatcher.js';
import { WorkflowEngine } from './src/workflow-engine.js';
import { loadConfig, log, ts } from './src/utils.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const command = args[0];

function usage() {
  console.log(`
  Claude Cluster CLI

  命令:
    cluster start              启动完整集群（网关 + 分发器）
    cluster gateway             仅启动 API 网关（负载均衡）
    cluster dashboard           打开监控面板
    cluster status              查看集群状态
    cluster submit <file>       从 JSON 文件提交批量任务
    cluster run <workflow>      运行预定义工作流
    cluster workflows           列出可用工作流
    cluster queue               查看任务队列

  示例:
    node task-cli.js start
    node task-cli.js gateway
    node task-cli.js submit tasks.json
    node task-cli.js run feature-dev
  `);
}

async function cmdStart() {
  console.log(`[${ts()}] Starting Claude Cluster...`);

  // 启动负载均衡器
  const { createServer } = await import('http');
  const lbModule = await import('./src/load-balancer.js');

  // 启动分发器
  const dispatcher = new Dispatcher();
  dispatcher.start();

  console.log(`[${ts()}] ✅ Claude Cluster is running`);
  console.log(`  Gateway:    http://127.0.0.1:8800`);
  console.log(`  Status:     http://127.0.0.1:8800/cluster/status`);
  console.log(`  Dashboard:  node task-cli.js dashboard`);

  // 优雅退出
  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    dispatcher.stop();
    process.exit(0);
  });
}

async function cmdGateway() {
  await import('./src/load-balancer.js');
}

async function cmdDashboard() {
  await import('./src/dashboard.js');
}

async function cmdStatus() {
  try {
    const res = await fetch('http://127.0.0.1:8800/cluster/status');
    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
  } catch {
    console.log('Cluster gateway not running. Start it with: node task-cli.js gateway');
  }
}

async function cmdSubmit(file) {
  if (!file) {
    console.log('Usage: cluster submit <tasks.json>');
    console.log('  tasks.json format: [{ "type": "coder", "payload": { "prompt": "..." }, "priority": 5 }]');
    return;
  }

  const filePath = join(process.cwd(), file);
  if (!existsSync(filePath)) {
    console.log(`File not found: ${filePath}`);
    return;
  }

  const tasks = JSON.parse(readFileSync(filePath, 'utf-8'));
  const dispatcher = new Dispatcher();
  const queue = dispatcher.getQueue();

  const submitted = queue.submitBatch(tasks);
  console.log(`Submitted ${submitted.length} tasks:`);
  for (const t of submitted) {
    console.log(`  ${t.id} [${t.type}] priority=${t.priority}`);
  }
}

async function cmdRun(workflowId) {
  if (!workflowId) {
    console.log('Usage: cluster run <workflow-id>');
    console.log('Available workflows:');
    const dispatcher = new Dispatcher();
    const engine = new WorkflowEngine(dispatcher);
    const wfs = engine.listWorkflows();
    if (wfs.length === 0) {
      console.log('  No workflows found in ./workflows/');
    } else {
      for (const wf of wfs) {
        console.log(`  ${wf.id} - ${wf.name} (${wf.steps} steps)`);
      }
    }
    return;
  }

  console.log(`Starting workflow: ${workflowId}`);
  const dispatcher = new Dispatcher();
  dispatcher.start();
  const engine = new WorkflowEngine(dispatcher);

  const result = await engine.run(workflowId);
  console.log('\nWorkflow result:', JSON.stringify(result, null, 2));
  dispatcher.stop();
}

async function cmdWorkflows() {
  const dispatcher = new Dispatcher();
  const engine = new WorkflowEngine(dispatcher);
  const wfs = engine.listWorkflows();

  if (wfs.length === 0) {
    console.log('No workflows found. Add YAML files to ./workflows/');
  } else {
    console.log('Available workflows:\n');
    for (const wf of wfs) {
      console.log(`  ${wf.id}`);
      console.log(`    Name: ${wf.name}`);
      console.log(`    Description: ${wf.description}`);
      console.log(`    Steps: ${wf.steps}`);
      console.log();
    }
  }
}

async function cmdQueue() {
  const config = loadConfig('config.yaml');
  const { TaskQueue } = await import('./src/task-queue.js');
  const queue = new TaskQueue(config.dispatcher.queue_file);
  const stats = queue.stats();
  const tasks = queue.list({ limit: 20 });

  console.log('Queue Stats:', JSON.stringify(stats, null, 2));
  console.log('\nRecent Tasks:');
  for (const t of tasks) {
    console.log(`  ${t.id} [${t.status}] ${t.type} - ${t.payload?.prompt?.slice(0, 60) || '-'}`);
  }
}

// 路由
switch (command) {
  case 'start': cmdStart(); break;
  case 'gateway': cmdGateway(); break;
  case 'dashboard': cmdDashboard(); break;
  case 'status': cmdStatus(); break;
  case 'submit': cmdSubmit(args[1]); break;
  case 'run': cmdRun(args[1]); break;
  case 'workflows': cmdWorkflows(); break;
  case 'queue': cmdQueue(); break;
  default: usage();
}
