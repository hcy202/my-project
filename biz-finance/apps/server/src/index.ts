import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { prisma } from '@biz-finance/database';
import { companyRoutes } from './routes/company.js';
import { accountRoutes } from './routes/accounts.js';
import { customerRoutes } from './routes/customers.js';
import { supplierRoutes } from './routes/suppliers.js';
import { invoiceRoutes } from './routes/invoices.js';
import { receivableRoutes } from './routes/receivables.js';
import { payableRoutes } from './routes/payables.js';
import { reportRoutes } from './routes/reports.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { aiRoutes } from './routes/ai.js';

const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || '0.0.0.0';

// [H1] JWT secret 必须设置，不允许使用默认值
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET 环境变量必须设置');
  process.exit(1);
}

async function main() {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'development' ? 'info' : 'warn',
    },
  });

  // [H6] CORS 限制为指定来源
  await app.register(cors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  });

  await app.register(jwt, {
    secret: JWT_SECRET,
  });

  // [H7] 速率限制
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // [C2] 认证装饰器 - 必须 return reply 以停止执行
  app.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      return reply.status(401).send({ success: false, error: '未授权访问' });
    }
  });

  // 注册路由
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(companyRoutes, { prefix: '/api/company' });
  await app.register(accountRoutes, { prefix: '/api/accounts' });
  await app.register(customerRoutes, { prefix: '/api/customers' });
  await app.register(supplierRoutes, { prefix: '/api/suppliers' });
  await app.register(invoiceRoutes, { prefix: '/api/invoices' });
  await app.register(receivableRoutes, { prefix: '/api/receivables' });
  await app.register(payableRoutes, { prefix: '/api/payables' });
  await app.register(reportRoutes, { prefix: '/api/reports' });
  await app.register(userRoutes, { prefix: '/api/users' });
  await app.register(aiRoutes, { prefix: '/api/ai' });

  // 健康检查
  app.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // 启动服务器
  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(`🚀 服务器运行在 http://${HOST}:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  // 优雅关闭
  const shutdown = async () => {
    console.log('正在关闭服务器...');
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
