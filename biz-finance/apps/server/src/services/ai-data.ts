// AI 数据查询服务 - 根据用户问题查询相关财务数据构建上下文

import { prisma } from '@biz-finance/database';

// 获取公司财务概览
export async function getCompanyOverview(companyId: string) {
  const [company, invoiceStats, receivableStats, payableStats] = await Promise.all([
    prisma.company.findUnique({ where: { id: companyId } }),
    prisma.invoice.aggregate({
      where: { companyId },
      _sum: { totalAmount: true },
      _count: true,
    }),
    prisma.receivable.aggregate({
      where: { companyId },
      _sum: { amount: true, paidAmount: true },
      _count: true,
    }),
    prisma.payable.aggregate({
      where: { companyId },
      _sum: { amount: true, paidAmount: true },
      _count: true,
    }),
  ]);

  return {
    company: company?.name,
    invoices: {
      total: invoiceStats._count,
      totalAmount: invoiceStats._sum.totalAmount || 0,
    },
    receivables: {
      total: receivableStats._count,
      totalAmount: receivableStats._sum.amount || 0,
      paidAmount: receivableStats._sum.paidAmount || 0,
      unpaidAmount: Number(receivableStats._sum.amount || 0) - Number(receivableStats._sum.paidAmount || 0),
    },
    payables: {
      total: payableStats._count,
      totalAmount: payableStats._sum.amount || 0,
      paidAmount: payableStats._sum.paidAmount || 0,
      unpaidAmount: Number(payableStats._sum.amount || 0) - Number(payableStats._sum.paidAmount || 0),
    },
  };
}

// 获取逾期应收
export async function getOverdueReceivables(companyId: string) {
  return prisma.receivable.findMany({
    where: {
      companyId,
      status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      dueDate: { lt: new Date() },
    },
    include: { customer: true },
    orderBy: { dueDate: 'asc' },
    take: 20,
  });
}

// 获取逾期应付
export async function getOverduePayables(companyId: string) {
  return prisma.payable.findMany({
    where: {
      companyId,
      status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      dueDate: { lt: new Date() },
    },
    include: { supplier: true },
    orderBy: { dueDate: 'asc' },
    take: 20,
  });
}

// 获取最近发票
export async function getRecentInvoices(companyId: string, limit = 10) {
  return prisma.invoice.findMany({
    where: { companyId },
    include: { customer: true, supplier: true },
    orderBy: { date: 'desc' },
    take: limit,
  });
}

// 获取客户列表
export async function getCustomers(companyId: string) {
  return prisma.customer.findMany({
    where: { companyId },
    include: {
      receivables: {
        where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      },
    },
  });
}

// 获取供应商列表
export async function getSuppliers(companyId: string) {
  return prisma.supplier.findMany({
    where: { companyId },
    include: {
      payables: {
        where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      },
    },
  });
}

// 月度收支统计
export async function getMonthlyStats(companyId: string, months = 6) {
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - months);

  const [invoices, receivablePayments, payablePayments] = await Promise.all([
    prisma.invoice.findMany({
      where: { companyId, date: { gte: startDate } },
      select: { type: true, totalAmount: true, date: true },
    }),
    prisma.receivablePayment.findMany({
      where: { createdAt: { gte: startDate }, receivable: { companyId } },
      select: { amount: true, date: true },
    }),
    prisma.payablePayment.findMany({
      where: { createdAt: { gte: startDate }, payable: { companyId } },
      select: { amount: true, date: true },
    }),
  ]);

  return { invoices, receivablePayments, payablePayments };
}

// 根据用户问题构建 AI 上下文
export async function buildAIContext(companyId: string, userQuestion: string) {
  const question = userQuestion.toLowerCase();

  // 总是包含概览
  const overview = await getCompanyOverview(companyId);

  const contextParts: string[] = [
    `## 公司财务概览`,
    `- 公司名称: ${overview.company}`,
    `- 发票总数: ${overview.invoices.total}，总金额: ¥${Number(overview.invoices.totalAmount).toLocaleString()}`,
    `- 应收账款: ${overview.receivables.total}笔，总额: ¥${Number(overview.receivables.totalAmount).toLocaleString()}，未收: ¥${overview.receivables.unpaidAmount.toLocaleString()}`,
    `- 应付账款: ${overview.payables.total}笔，总额: ¥${Number(overview.payables.totalAmount).toLocaleString()}，未付: ¥${overview.payables.unpaidAmount.toLocaleString()}`,
  ];

  // 根据问题关键词加载额外数据
  if (question.includes('逾期') || question.includes('过期') || question.includes('催收')) {
    const overdueReceivables = await getOverdueReceivables(companyId);
    const overduePayables = await getOverduePayables(companyId);

    if (overdueReceivables.length > 0) {
      contextParts.push(`\n## 逾期应收账款`);
      overdueReceivables.forEach((r, i) => {
        contextParts.push(`${i + 1}. 客户: ${r.customer.name}，金额: ¥${Number(r.amount).toLocaleString()}，到期日: ${r.dueDate.toISOString().split('T')[0]}，状态: ${r.status}`);
      });
    }

    if (overduePayables.length > 0) {
      contextParts.push(`\n## 逾期应付账款`);
      overduePayables.forEach((p, i) => {
        contextParts.push(`${i + 1}. 供应商: ${p.supplier.name}，金额: ¥${Number(p.amount).toLocaleString()}，到期日: ${p.dueDate.toISOString().split('T')[0]}，状态: ${p.status}`);
      });
    }
  }

  if (question.includes('发票') || question.includes('开票')) {
    const recentInvoices = await getRecentInvoices(companyId);
    contextParts.push(`\n## 最近发票`);
    recentInvoices.forEach((inv, i) => {
      const party = inv.customer?.name || inv.supplier?.name || '未知';
      contextParts.push(`${i + 1}. ${inv.number}，${inv.type === 'OUTPUT' ? '开给' : '来自'} ${party}，金额: ¥${Number(inv.totalAmount).toLocaleString()}，日期: ${inv.date.toISOString().split('T')[0]}`);
    });
  }

  if (question.includes('客户')) {
    const customers = await getCustomers(companyId);
    contextParts.push(`\n## 客户列表`);
    customers.forEach((c, i) => {
      const unpaid = c.receivables.reduce((sum, r) => sum + Number(r.amount) - Number(r.paidAmount), 0);
      contextParts.push(`${i + 1}. ${c.name}，联系人: ${c.contact || '无'}，未收金额: ¥${unpaid.toLocaleString()}`);
    });
  }

  if (question.includes('供应商') || question.includes('采购')) {
    const suppliers = await getSuppliers(companyId);
    contextParts.push(`\n## 供应商列表`);
    suppliers.forEach((s, i) => {
      const unpaid = s.payables.reduce((sum, p) => sum + Number(p.amount) - Number(p.paidAmount), 0);
      contextParts.push(`${i + 1}. ${s.name}，联系人: ${s.contact || '无'}，未付金额: ¥${unpaid.toLocaleString()}`);
    });
  }

  return contextParts.join('\n');
}
