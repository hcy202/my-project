/**
 * Claude API 负载均衡器
 *
 * 功能：
 * - 多端点加权轮询
 * - 健康检查自动剔除/恢复
 * - 请求重试和故障转移
 * - 速率限制保护
 * - 请求日志和指标
 */
import { createServer } from 'http';
import { loadConfig, log, sleep, genId, fetchWithTimeout, resolveEnvVar, ts } from './utils.js';

// ============ 状态管理 ============

class EndpointState {
  constructor(def) {
    this.id = def.id;
    this.name = def.name;
    this.url = def.url;
    this.apiKey = def.api_key || resolveEnvVar(process.env[def.api_key_env] || '');
    this.weight = def.weight || 1;
    this.maxConcurrency = def.max_concurrency || 5;
    this.timeoutMs = def.timeout_ms || 120000;
    this.models = def.models || [];
    this.headers = def.headers || {};

    // 运行时状态
    this.healthy = true;
    this.currentConnections = 0;
    this.totalRequests = 0;
    this.totalErrors = 0;
    this.totalTokens = 0;
    this.avgLatencyMs = 0;
    this.lastCheck = null;
    this.consecutiveFailures = 0;
    this.consecutiveSuccesses = 0;
    this._latencies = [];
  }

  recordRequest(latencyMs, success, tokens = 0) {
    this.totalRequests++;
    this.currentConnections = Math.max(0, this.currentConnections - 1);
    if (!success) this.totalErrors++;
    this.totalTokens += tokens;

    // 滑动窗口延迟
    this._latencies.push(latencyMs);
    if (this._latencies.length > 50) this._latencies.shift();
    this.avgLatencyMs = Math.round(this._latencies.reduce((a, b) => a + b, 0) / this._latencies.length);
  }

  toJSON() {
    return {
      id: this.id, name: this.name, url: this.url,
      healthy: this.healthy, weight: this.weight,
      connections: this.currentConnections,
      total: this.totalRequests, errors: this.totalErrors,
      errorRate: this.totalRequests ? (this.totalErrors / this.totalRequests * 100).toFixed(1) + '%' : '0%',
      tokens: this.totalTokens,
      avgLatency: this.avgLatencyMs + 'ms',
      consecutiveFailures: this.consecutiveFailures,
    };
  }
}

// ============ 负载均衡器 ============

class LoadBalancer {
  constructor(configPath) {
    this.config = loadConfig('config.yaml');
    this.lbConfig = this.config.load_balancer;
    this.endpoints = [];
    this.currentIndex = 0;
    this.totalWeight = 0;
    this.requestLog = [];
    this._rrCounter = 0; // 加权轮询计数器
  }

  async init() {
    const epConfig = loadConfig('endpoints.yaml');
    this.endpoints = epConfig.endpoints.map(def => new EndpointState(def));
    this.totalWeight = this.endpoints.reduce((s, e) => s + e.weight, 0);

    log('info', `Loaded ${this.endpoints.length} endpoints`, {
      endpoints: this.endpoints.map(e => `${e.id}(w=${e.weight})`)
    });

    // 启动健康检查
    this._startHealthCheck();
  }

  /** 加权轮询选择端点 */
  selectEndpoint() {
    const healthy = this.endpoints.filter(e => e.healthy && e.currentConnections < e.maxConcurrency);
    if (healthy.length === 0) {
      // 降级：选择连接数最少的
      log('warn', 'No healthy endpoints, falling back to least connections');
      return this.endpoints.reduce((min, e) =>
        e.currentConnections < min.currentConnections ? e : min
      );
    }

    // 加权轮询：按权重比例分配，保证每个端点都能分到请求
    // 构建加权列表：权重 3 的端点出现 3 次，权重 2 的出现 2 次
    const weighted = [];
    for (const ep of healthy) {
      for (let i = 0; i < ep.weight; i++) {
        weighted.push(ep);
      }
    }

    // 轮询选择
    const selected = weighted[this._rrCounter % weighted.length];
    this._rrCounter++;
    return selected;
  }

  /** 健康检查 */
  _startHealthCheck() {
    const interval = this.lbConfig.health_check.interval_ms;
    const timeout = this.lbConfig.health_check.timeout_ms;
    const threshold = this.lbConfig.health_check.unhealthy_threshold;
    const recovery = this.lbConfig.health_check.healthy_threshold;

    setInterval(async () => {
      for (const ep of this.endpoints) {
        try {
          const start = Date.now();
          const res = await fetchWithTimeout(ep.url + '/v1/models', {
            method: 'GET',
            headers: {
              'x-api-key': ep.apiKey,
              'anthropic-version': '2023-06-01',
            },
          }, timeout);

          const latency = Date.now() - start;
          ep.lastCheck = ts();

          // 任何 HTTP 响应都说明端点可达（401/403/404/405 都是正常连通）
          // 只有连接失败（网络错误）才算不健康
          if (res.status > 0) {
            ep.consecutiveFailures = 0;
            ep.consecutiveSuccesses++;
            if (!ep.healthy && ep.consecutiveSuccesses >= recovery) {
              ep.healthy = true;
              log('info', `Endpoint ${ep.id} recovered`, { latency });
            }
          } else {
            ep.consecutiveSuccesses = 0;
            ep.consecutiveFailures++;
            if (ep.healthy && ep.consecutiveFailures >= threshold) {
              ep.healthy = false;
              log('warn', `Endpoint ${ep.id} marked unhealthy`, { status: res.status });
            }
          }
        } catch (err) {
          ep.consecutiveSuccesses = 0;
          ep.consecutiveFailures++;
          ep.lastCheck = ts();
          if (ep.healthy && ep.consecutiveFailures >= threshold) {
            ep.healthy = false;
            log('warn', `Endpoint ${ep.id} marked unhealthy`, { error: err.message });
          }
        }
      }
    }, interval);
  }

  /** 代理请求 */
  async proxyRequest(req, res) {
    const requestId = genId('req');
    const maxRetries = this.lbConfig.retry.max_retries;

    // 读取请求体
    let body = '';
    for await (const chunk of req) body += chunk;

    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const ep = this.selectEndpoint();
      if (!ep) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'No endpoints available' }));
        return;
      }

      ep.currentConnections++;
      const start = Date.now();

      try {
        const headers = {
          'content-type': 'application/json',
          'x-api-key': ep.apiKey,
          ...ep.headers,
        };

        const targetUrl = ep.url + '/v1/messages';
        const proxyRes = await fetchWithTimeout(targetUrl, {
          method: 'POST',
          headers,
          body,
        }, ep.timeoutMs);

        const latency = Date.now() - start;

        // 流式响应
        if (proxyRes.headers.get('content-type')?.includes('text/event-stream')) {
          ep.recordRequest(latency, true);
          log('info', `[${requestId}] Stream started`, { endpoint: ep.id, attempt });

          res.writeHead(proxyRes.status, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
          });

          const reader = proxyRes.body.getReader();
          const decoder = new TextDecoder();
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(decoder.decode(value, { stream: true }));
            }
          } catch {}
          res.end();
          return;
        }

        // 非流式响应
        const resBody = await proxyRes.text();
        const shouldRetry = this.lbConfig.retry.retry_on_status.includes(proxyRes.status);

        if (shouldRetry && attempt < maxRetries) {
          ep.recordRequest(latency, false);
          log('warn', `[${requestId}] Retry ${attempt + 1}/${maxRetries}`, {
            endpoint: ep.id, status: proxyRes.status
          });
          await sleep(this.lbConfig.retry.retry_delay_ms * (attempt + 1));
          continue;
        }

        ep.recordRequest(latency, proxyRes.ok);

        // 添加集群头部
        res.writeHead(proxyRes.status, {
          'Content-Type': proxyRes.headers.get('content-type') || 'application/json',
          'X-Cluster-Endpoint': ep.id,
          'X-Cluster-Request-Id': requestId,
          'X-Cluster-Attempt': String(attempt + 1),
          'X-Cluster-Latency': latency + 'ms',
        });
        res.end(resBody);

        log('info', `[${requestId}] ${proxyRes.status}`, {
          endpoint: ep.id, latency, attempt: attempt + 1
        });
        return;

      } catch (err) {
        const latency = Date.now() - start;
        ep.recordRequest(latency, false);
        lastError = err;

        if (attempt < maxRetries) {
          log('warn', `[${requestId}] Error, retry ${attempt + 1}`, {
            endpoint: ep.id, error: err.message
          });
          await sleep(this.lbConfig.retry.retry_delay_ms * (attempt + 1));
          continue;
        }
      }
    }

    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      error: 'All retries exhausted',
      details: lastError?.message,
    }));
  }

  /** 获取集群状态 */
  getStatus() {
    return {
      cluster: this.config.cluster.name,
      uptime: process.uptime().toFixed(0) + 's',
      endpoints: this.endpoints.map(e => e.toJSON()),
      totalRequests: this.endpoints.reduce((s, e) => s + e.totalRequests, 0),
      totalErrors: this.endpoints.reduce((s, e) => s + e.totalErrors, 0),
      healthyEndpoints: this.endpoints.filter(e => e.healthy).length,
      totalEndpoints: this.endpoints.length,
    };
  }
}

// ============ HTTP 服务器 ============

async function main() {
  const lb = new LoadBalancer();
  await lb.init();

  const { port, host } = lb.lbConfig;

  const server = createServer(async (req, res) => {
    // CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 状态端点
    if (req.url === '/cluster/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(lb.getStatus(), null, 2));
      return;
    }

    // 健康检查
    if (req.url === '/cluster/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', timestamp: ts() }));
      return;
    }

    // 代理 API 请求
    if (req.url === '/v1/messages' && req.method === 'POST') {
      await lb.proxyRequest(req, res);
      return;
    }

    // 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found', endpoints: ['/v1/messages', '/cluster/status', '/cluster/health'] }));
  });

  server.listen(port, host, () => {
    log('info', `🚀 Claude Cluster Gateway running at http://${host}:${port}`);
    log('info', `   Status: http://${host}:${port}/cluster/status`);
    log('info', `   Health: http://${host}:${port}/cluster/health`);
    log('info', `   Proxy:  http://${host}:${port}/v1/messages`);
  });
}

main().catch(err => {
  log('error', 'Failed to start', { error: err.message });
  process.exit(1);
});
