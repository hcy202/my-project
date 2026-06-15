/**
 * Claude Cluster 工具函数
 */
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { parse as parseYaml } from 'yaml';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

/** 读取 YAML 配置 */
export function loadConfig(name) {
  const path = join(ROOT, name);
  if (!existsSync(path)) throw new Error(`Config not found: ${path}`);
  return parseYaml(readFileSync(path, 'utf-8'));
}

/** 确保数据目录存在 */
export function ensureDataDir() {
  const dataDir = join(ROOT, 'data');
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  return dataDir;
}

/** 生成唯一 ID */
export function genId(prefix = 'task') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** 时间戳格式化 */
export function ts() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

/** 日志 */
export function log(level, msg, meta = {}) {
  const line = `[${ts()}] [${level.toUpperCase()}] ${msg}`;
  const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  console.log(line + extra);

  try {
    const dataDir = ensureDataDir();
    const logFile = join(dataDir, 'cluster.log');
    appendFileSync(logFile, line + extra + '\n');
  } catch {}
}

/** 延迟 */
export function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/** 安全 JSON 解析 */
export function safeJson(str, fallback = null) {
  try { return JSON.parse(str); } catch { return fallback; }
}

/** 带超时的 fetch */
export async function fetchWithTimeout(url, opts = {}, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

/** 读取环境变量，支持 ${VAR} 引用 */
export function resolveEnvVar(val) {
  if (typeof val !== 'string') return val;
  return val.replace(/\$\{(\w+)\}/g, (_, key) => process.env[key] || '');
}
