import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';

const PORT = parseInt(process.env.PORT || '3001');
const HOST = process.env.HOST || '0.0.0.0';
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) { console.error('FATAL: JWT_SECRET required'); process.exit(1); }

const customers = [
  { id: '1', name: '北京科技有限公司', contact: '张三', phone: '13800138001', email: 'zhangsan@tech.com', taxNumber: '91110000MA01XXXX', address: '北京市朝阳区', createdAt: '2024-01-15' },
  { id: '2', name: '上海贸易有限公司', contact: '李四', phone: '13800138002', email: 'lisi@trade.com', taxNumber: '91310000MA01XXXX', address: '上海市浦东新区', createdAt: '2024-02-20' },
  { id: '3', name: '深圳科技有限公司', contact: '王五', phone: '13800138003', email: 'wangwu@sz.com', taxNumber: '91440300MA01XXXX', address: '深圳市南山区', createdAt: '2024-03-10' },
];

const suppliers = [
  { id: '1', name: '原材料供应商A', contact: '赵六', phone: '13900139001', email: 'zhaoliu@supply.com', taxNumber: '91110000MA02XXXX', address: '北京市海淀区', createdAt: '2024-01-10' },
  { id: '2', name: '设备供应商B', contact: '钱七', phone: '13900139002', email: 'qianqi@equip.com', taxNumber: '91310000MA02XXXX', address: '上海市闵行区', createdAt: '2024-02-15' },
];

const invoices = [
  { id: '1', number: 'INV-2024-001', type: 'SALES', status: 'PAID', date: '2024-01-15', amount: 50000, taxAmount: 6500, totalAmount: 56500, customerId: '1', customerName: '北京科技有限公司', createdAt: '2024-01-15' },
  { id: '2', number: 'INV-2024-002', type: 'SALES', status: 'PENDING', date: '2024-02-20', amount: 30000, taxAmount: 3900, totalAmount: 33900, customerId: '2', customerName: '上海贸易有限公司', createdAt: '2024-02-20' },
  { id: '3', number: 'INV-2024-003', type: 'PURCHASE', status: 'PAID', date: '2024-03-10', amount: 20000, taxAmount: 2600, totalAmount: 22600, supplierId: '1', supplierName: '原材料供应商A', createdAt: '2024-03-10' },
];

const receivables = [
  { id: '1', customerId: '1', customerName: '北京科技有限公司', amount: 56500, paidAmount: 56500, remainAmount: 0, dueDate: '2024-02-15', status: 'PAID', invoiceId: '1', createdAt: '2024-01-15' },
  { id: '2', customerId: '2', customerName: '上海贸易有限公司', amount: 33900, paidAmount: 0, remainAmount: 33900, dueDate: '2024-03-20', status: 'PENDING', invoiceId: '2', createdAt: '2024-02-20' },
];

const payables = [
  { id: '1', supplierId: '1', supplierName: '原材料供应商A', amount: 22600, paidAmount: 22600, remainAmount: 0, dueDate: '2024-04-10', status: 'PAID', invoiceId: '3', createdAt: '2024-03-10' },
];

async function main() {
  const app = Fastify({ logger: { level: 'info' } });
  await app.register(cors, { origin: '*', credentials: true });
  await app.register(jwt, { secret: JWT_SECRET });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

  app.decorate('authenticate', async (request: any, reply: any) => {
    try { await request.jwtVerify(); }
    catch (err) { return reply.status(401).send({ success: false, error: 'Unauthorized' }); }
  });

  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  app.post('/api/auth/login', async (request: any, reply: any) => {
    const { username, password } = request.body as any;
    if (username === 'admin' && password === 'admin123') {
      const token = app.jwt.sign({ id: '1', username: 'admin', role: 'ADMIN', companyId: 'default' });
      return { success: true, data: { token, user: { id: '1', username: 'admin', name: 'Admin', role: 'ADMIN' } } };
    }
    return reply.status(401).send({ success: false, error: 'Invalid credentials' });
  });

  app.get('/api/auth/me', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { id: '1', username: 'admin', name: 'Admin', role: 'ADMIN', company: { name: '示例公司' } } };
  });

  app.get('/api/company', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { id: '1', name: '示例公司', taxNumber: '91110000MA01XXXX', address: '北京市朝阳区', phone: '010-12345678' } };
  });

  app.put('/api/company', { preHandler: [app.authenticate] }, async () => {
    return { success: true, message: '更新成功' };
  });

  app.get('/api/customers', { preHandler: [app.authenticate] }, async (request: any) => {
    const { search } = request.query as any;
    let filtered = [...customers];
    if (search) filtered = filtered.filter(c => c.name.includes(search));
    return { success: true, data: { items: filtered, total: filtered.length } };
  });

  app.get('/api/customers/:id', { preHandler: [app.authenticate] }, async (request: any) => {
    const customer = customers.find(c => c.id === (request.params as any).id);
    if (!customer) return { success: false, error: 'Not found' };
    return { success: true, data: customer };
  });

  app.post('/api/customers', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/customers/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/customers/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));

  app.get('/api/suppliers', { preHandler: [app.authenticate] }, async (request: any) => {
    const { search } = request.query as any;
    let filtered = [...suppliers];
    if (search) filtered = filtered.filter(s => s.name.includes(search));
    return { success: true, data: { items: filtered, total: filtered.length } };
  });

  app.get('/api/suppliers/:id', { preHandler: [app.authenticate] }, async (request: any) => {
    const supplier = suppliers.find(s => s.id === (request.params as any).id);
    if (!supplier) return { success: false, error: 'Not found' };
    return { success: true, data: supplier };
  });

  app.post('/api/suppliers', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/suppliers/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/suppliers/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));

  app.get('/api/invoices', { preHandler: [app.authenticate] }, async (request: any) => {
    const { search, type, status } = request.query as any;
    let filtered = [...invoices];
    if (search) filtered = filtered.filter(i => i.number.includes(search));
    if (type) filtered = filtered.filter(i => i.type === type);
    if (status) filtered = filtered.filter(i => i.status === status);
    return { success: true, data: { items: filtered, total: filtered.length } };
  });

  app.get('/api/invoices/stats/summary', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { totalSales: 80000, totalPurchase: 20000, totalTax: 13000, count: 3 } };
  });

  app.get('/api/invoices/:id', { preHandler: [app.authenticate] }, async (request: any) => {
    const invoice = invoices.find(i => i.id === (request.params as any).id);
    if (!invoice) return { success: false, error: 'Not found' };
    return { success: true, data: invoice };
  });

  app.post('/api/invoices', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/invoices/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.patch('/api/invoices/:id/status', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '状态更新成功' }));
  app.delete('/api/invoices/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));

  app.get('/api/receivables', { preHandler: [app.authenticate] }, async (request: any) => {
    const { status } = request.query as any;
    let filtered = [...receivables];
    if (status) filtered = filtered.filter(r => r.status === status);
    return { success: true, data: { items: filtered, total: filtered.length } };
  });

  app.get('/api/receivables/aging/analysis', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { current: 33900, days30: 0, days60: 0, days90: 0, over90: 0 } };
  });

  app.get('/api/receivables/:id', { preHandler: [app.authenticate] }, async (request: any) => {
    const receivable = receivables.find(r => r.id === (request.params as any).id);
    if (!receivable) return { success: false, error: 'Not found' };
    return { success: true, data: receivable };
  });

  app.post('/api/receivables', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/receivables/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/receivables/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));
  app.post('/api/receivables/:id/payments', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '收款成功' }));

  app.get('/api/payables', { preHandler: [app.authenticate] }, async (request: any) => {
    const { status } = request.query as any;
    let filtered = [...payables];
    if (status) filtered = filtered.filter(p => p.status === status);
    return { success: true, data: { items: filtered, total: filtered.length } };
  });

  app.get('/api/payables/aging/analysis', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 } };
  });

  app.get('/api/payables/:id', { preHandler: [app.authenticate] }, async (request: any) => {
    const payable = payables.find(p => p.id === (request.params as any).id);
    if (!payable) return { success: false, error: 'Not found' };
    return { success: true, data: payable };
  });

  app.post('/api/payables', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/payables/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/payables/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));
  app.post('/api/payables/:id/payments', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '付款成功' }));

  app.get('/api/reports/profit-loss', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { revenue: 80000, cost: 20000, grossProfit: 60000, expenses: 15000, netProfit: 45000 } };
  });

  app.get('/api/reports/receivable-aging', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { current: 33900, days30: 0, days60: 0, days90: 0, over90: 0 } };
  });

  app.get('/api/reports/payable-aging', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { current: 0, days30: 0, days60: 0, days90: 0, over90: 0 } };
  });

  app.get('/api/reports/invoice-stats', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: { monthly: [{ month: '2024-01', sales: 50000, purchase: 0 }, { month: '2024-02', sales: 30000, purchase: 0 }, { month: '2024-03', sales: 0, purchase: 20000 }] } };
  });

  app.get('/api/users', { preHandler: [app.authenticate] }, async () => {
    return { success: true, data: [{ id: '1', username: 'admin', name: 'Admin', role: 'ADMIN' }] };
  });

  app.post('/api/users', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/users/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/users/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));

  app.get('/api/accounts', { preHandler: [app.authenticate] }, async () => ({ success: true, data: { items: [], total: 0 } }));
  app.get('/api/accounts/tree', { preHandler: [app.authenticate] }, async () => ({ success: true, data: [] }));
  app.post('/api/accounts', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '创建成功' }));
  app.put('/api/accounts/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '更新成功' }));
  app.delete('/api/accounts/:id', { preHandler: [app.authenticate] }, async () => ({ success: true, message: '删除成功' }));

  app.post('/api/ai/chat', { preHandler: [app.authenticate] }, async (request: any) => {
    const { message } = request.body as any;
    const response = await fetch(process.env.MIMO_API_URL + '/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.MIMO_API_KEY!, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.MIMO_MODEL, max_tokens: 2048, system: 'You are a financial assistant. Answer in Chinese.', messages: [{ role: 'user', content: message }] }),
    });
    const data = await response.json() as any;
    const answer = data.content?.find((c: any) => c.type === 'text')?.text || '无法获取回答';
    return { success: true, data: { answer } };
  });

  app.post('/api/ai/invoice-ocr', { preHandler: [app.authenticate] }, async (request: any) => {
    const { image } = request.body as any;
    const response = await fetch(process.env.MIMO_API_URL + '/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.MIMO_API_KEY!, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.MIMO_MODEL, max_tokens: 4096, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } }, { type: 'text', text: 'Identify invoice, return JSON: {number,type,date,amount,taxAmount,totalAmount,sellerName,buyerName}' }] }] }),
    });
    const data = await response.json() as any;
    const raw = data.content?.find((c: any) => c.type === 'text')?.text || '';
    let parsed = null;
    try { const match = raw.match(/\{[^}]+\}/); if (match) parsed = JSON.parse(match[0]); } catch {}
    return { success: true, data: { raw, parsed } };
  });

  app.post('/api/ai/analyze-report', { preHandler: [app.authenticate] }, async (request: any) => {
    const { type } = request.body as any;
    const response = await fetch(process.env.MIMO_API_URL + '/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.MIMO_API_KEY!, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.MIMO_MODEL, max_tokens: 2048, system: 'You are a financial analyst. Analyze in Chinese.', messages: [{ role: 'user', content: '分析' + type + '报表数据: 收入80000, 成本20000, 毛利60000, 费用15000, 净利润45000' }] }),
    });
    const data = await response.json() as any;
    const answer = data.content?.find((c: any) => c.type === 'text')?.text || '无法分析';
    return { success: true, data: { answer } };
  });

  app.post('/api/ai/predict', { preHandler: [app.authenticate] }, async () => {
    const response = await fetch(process.env.MIMO_API_URL + '/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.MIMO_API_KEY!, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.MIMO_MODEL, max_tokens: 2048, system: 'You are a financial forecaster. Predict in Chinese.', messages: [{ role: 'user', content: '基于历史数据预测下月财务情况: 月均收入80000, 月均成本20000, 月均费用15000' }] }),
    });
    const data = await response.json() as any;
    const answer = data.content?.find((c: any) => c.type === 'text')?.text || '无法预测';
    return { success: true, data: { answer } };
  });

  try {
    await app.listen({ port: PORT, host: HOST });
    console.log('Server running on http://' + HOST + ':' + PORT);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  const shutdown = async () => {
    console.log('Shutting down...');
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
