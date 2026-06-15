/**
 * 终端监控面板
 *
 * 实时显示：
 * - 集群状态
 * - Agent 状态
 * - 任务队列
 * - API 端点健康
 */
import { loadConfig, ts } from './utils.js';

const COLORS = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgBlack: '\x1b[40m',
  bgBlue: '\x1b[44m',
  bgGreen: '\x1b[42m',
  bgRed: '\x1b[41m',
  bgYellow: '\x1b[43m',
};

const C = COLORS;

function clear() {
  process.stdout.write('\x1b[2J\x1b[H');
}

function pad(str, len, char = ' ') {
  return String(str).padEnd(len, char);
}

function rpad(str, len, char = ' ') {
  return String(str).padStart(len, char);
}

function progressBar(ratio, width = 20) {
  const filled = Math.round(ratio * width);
  const empty = width - filled;
  return `${C.green}${'█'.repeat(filled)}${C.dim}${'░'.repeat(empty)}${C.reset}`;
}

function statusColor(status) {
  switch (status) {
    case 'done': return C.green;
    case 'running': return C.yellow;
    case 'queued': return C.cyan;
    case 'failed': return C.red;
    case 'cancelled': return C.dim;
    default: return C.white;
  }
}

function healthColor(healthy) {
  return healthy ? `${C.green}● HEALTHY${C.reset}` : `${C.red}● DOWN${C.reset}`;
}

function renderHeader() {
  const title = '╔══════════════════════════════════════════════════════════════╗';
  const subtitle = '║              🚀 Claude Cluster Dashboard                    ║';
  const bottom = '╚══════════════════════════════════════════════════════════════╝';
  console.log(`${C.cyan}${title}${C.reset}`);
  console.log(`${C.cyan}${subtitle}${C.reset}`);
  console.log(`${C.cyan}${bottom}${C.reset}`);
  console.log(`${C.dim}  ${ts()}  |  Press Ctrl+C to exit${C.reset}`);
  console.log();
}

function renderEndpoints(endpoints) {
  console.log(`${C.bold}${C.blue}━━━ API Endpoints ━━━${C.reset}`);
  console.log();

  if (!endpoints || endpoints.length === 0) {
    console.log(`  ${C.dim}No endpoints configured${C.reset}`);
    return;
  }

  // 表头
  console.log(`  ${C.dim}${pad('ID', 15)} ${pad('Status', 14)} ${rpad('Weight', 7)} ${rpad('Reqs', 7)} ${rpad('Errs', 7)} ${rpad('Latency', 10)} ${rpad('Connections', 12)}${C.reset}`);
  console.log(`  ${C.dim}${'─'.repeat(75)}${C.reset}`);

  for (const ep of endpoints) {
    const status = healthColor(ep.healthy);
    console.log(
      `  ${pad(ep.id, 15)} ${status} ${rpad(String(ep.weight), 7)} ${rpad(String(ep.total), 7)} ${rpad(String(ep.errors), 7)} ${rpad(ep.avgLatency, 10)} ${rpad(String(ep.connections), 12)}`
    );
  }
  console.log();
}

function renderAgents(agents) {
  console.log(`${C.bold}${C.blue}━━━ Agent Pool ━━━${C.reset}`);
  console.log();

  if (!agents || agents.length === 0) {
    console.log(`  ${C.dim}No agents running${C.reset}`);
    return;
  }

  console.log(`  ${C.dim}${pad('Agent ID', 18)} ${pad('Type', 12)} ${pad('Status', 10)} ${rpad('Done', 6)} ${rpad('Failed', 7)} ${pad('Current Task', 20)}${C.reset}`);
  console.log(`  ${C.dim}${'─'.repeat(75)}${C.reset}`);

  for (const agent of agents) {
    const status = agent.busy ? `${C.yellow}● BUSY${C.reset}` : `${C.green}● IDLE${C.reset}`;
    const task = agent.currentTask ? agent.currentTask.slice(0, 20) : `${C.dim}-${C.reset}`;
    console.log(
      `  ${pad(agent.id, 18)} ${pad(agent.type, 12)} ${status}       ${rpad(String(agent.completed), 6)} ${rpad(String(agent.failed), 7)} ${task}`
    );
  }
  console.log();
}

function renderQueue(stats) {
  console.log(`${C.bold}${C.blue}━━━ Task Queue ━━━${C.reset}`);
  console.log();

  if (!stats) {
    console.log(`  ${C.dim}No queue data${C.reset}`);
    return;
  }

  const total = stats.total || 1;
  const doneRatio = stats.done / total;
  const failRatio = stats.failed / total;

  console.log(`  Total: ${C.bold}${stats.total}${C.reset}  |  Queued: ${C.cyan}${stats.queued}${C.reset}  |  Running: ${C.yellow}${stats.running}${C.reset}  |  Done: ${C.green}${stats.done}${C.reset}  |  Failed: ${C.red}${stats.failed}${C.reset}`);
  console.log();
  console.log(`  Progress: ${progressBar(doneRatio)} ${C.bold}${(doneRatio * 100).toFixed(1)}%${C.reset}`);
  if (stats.failed > 0) {
    console.log(`  Failures: ${progressBar(failRatio)} ${C.red}${(failRatio * 100).toFixed(1)}%${C.reset}`);
  }
  console.log();
}

function renderRecentTasks(tasks) {
  console.log(`${C.bold}${C.blue}━━━ Recent Tasks ━━━${C.reset}`);
  console.log();

  if (!tasks || tasks.length === 0) {
    console.log(`  ${C.dim}No tasks${C.reset}`);
    return;
  }

  console.log(`  ${C.dim}${pad('Task ID', 22)} ${pad('Type', 12)} ${pad('Status', 12)} ${pad('Agent', 14)} ${rpad('Priority', 8)}${C.reset}`);
  console.log(`  ${C.dim}${'─'.repeat(70)}${C.reset}`);

  const recent = tasks.slice(-10);
  for (const task of recent) {
    const color = statusColor(task.status);
    console.log(
      `  ${pad(task.id, 22)} ${pad(task.type || '-', 12)} ${color}${pad(task.status, 12)}${C.reset} ${pad(task.assignedAgent || '-', 14)} ${rpad(String(task.priority), 8)}`
    );
  }
  console.log();
}

function renderFooter(status) {
  console.log(`${C.dim}${'─'.repeat(75)}${C.reset}`);
  const totalReqs = status.endpoints?.reduce((s, e) => s + (e.total || 0), 0) || 0;
  const totalTokens = status.endpoints?.reduce((s, e) => s + (e.tokens || 0), 0) || 0;
  console.log(`${C.dim}  Cluster: ${status.cluster || 'N/A'}  |  Uptime: ${status.uptime || 'N/A'}  |  Total Requests: ${totalReqs}  |  Total Tokens: ${totalTokens}${C.reset}`);
  console.log();
}

/**
 * 渲染完整面板
 * @param {Object} status - 来自 load-balancer 的状态
 * @param {Object} dispatcherStatus - 来自 dispatcher 的状态
 */
export function renderDashboard(status = {}, dispatcherStatus = {}) {
  clear();
  renderHeader();
  renderEndpoints(status.endpoints);
  renderAgents(dispatcherStatus.agents);
  renderQueue(dispatcherStatus.queue);
  renderRecentTasks(dispatcherStatus.recentTasks);
  renderFooter(status);
}

/** 从 HTTP 获取状态并渲染 */
async function fetchAndRender(gatewayUrl) {
  try {
    const [statusRes, dispatchRes] = await Promise.all([
      fetch(`${gatewayUrl}/cluster/status`).then(r => r.json()).catch(() => ({})),
      fetch(`${gatewayUrl}/cluster/dispatcher`).then(r => r.json()).catch(() => ({})),
    ]);
    renderDashboard(statusRes, dispatchRes);
  } catch (err) {
    clear();
    renderHeader();
    console.log(`  ${C.red}Failed to connect to cluster gateway: ${err.message}${C.reset}`);
    console.log(`  ${C.dim}Make sure the gateway is running: node src/load-balancer.js${C.reset}`);
  }
}

// 直接运行
const gatewayUrl = process.argv[2] || 'http://127.0.0.1:8800';
const refreshMs = parseInt(process.argv[3]) || 3000;

console.log(`${C.cyan}Connecting to cluster gateway at ${gatewayUrl}...${C.reset}`);

// 首次渲染
await fetchAndRender(gatewayUrl);

// 定时刷新
setInterval(() => fetchAndRender(gatewayUrl), refreshMs);
