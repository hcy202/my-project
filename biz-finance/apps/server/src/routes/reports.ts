import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';

export async function reportRoutes(app: FastifyInstance) {
  // 利润表
  app.get('/profit-loss', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { year, month } = request.query as any;

    const startDate = new Date(year || new Date().getFullYear(), month ? month - 1 : 0, 1);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    // 获取收入（销项发票金额）
    const revenue = await prisma.invoice.aggregate({
      where: {
        companyId,
        type: 'OUTPUT',
        date: { gte: startDate, lt: endDate },
        status: { not: 'CANCELLED' },
      },
      _sum: { amount: true },
    });

    // 获取成本（进项发票金额）
    const cost = await prisma.invoice.aggregate({
      where: {
        companyId,
        type: 'INPUT',
        date: { gte: startDate, lt: endDate },
        status: { not: 'CANCELLED' },
      },
      _sum: { amount: true },
    });

    const revenueAmount = Number(revenue._sum.amount) || 0;
    const costAmount = Number(cost._sum.amount) || 0;
    const grossProfit = revenueAmount - costAmount;

    return {
      success: true,
      data: {
        revenue: revenueAmount,
        cost: costAmount,
        grossProfit,
        period: `${year || new Date().getFullYear()}-${String(month || 1).padStart(2, '0')}`,
      },
    };
  });

  // 应收账龄报告
  app.get('/receivable-aging', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;

    const receivables = await prisma.receivable.findMany({
      where: {
        companyId,
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      },
      include: {
        customer: { select: { id: true, name: true } },
      },
    });

    const now = new Date();
    const byCustomer: Record<string, any> = {};

    receivables.forEach((r) => {
      const remaining = Number(r.amount) - Number(r.paidAmount);
      const days = Math.ceil((now.getTime() - new Date(r.dueDate).getTime()) / (1000 * 60 * 60 * 24));
      const customerId = r.customerId;

      if (!byCustomer[customerId]) {
        byCustomer[customerId] = {
          customer: r.customer,
          current: 0,
          days30: 0,
          days60: 0,
          days90Plus: 0,
          total: 0,
        };
      }

      if (days <= 30) byCustomer[customerId].current += remaining;
      else if (days <= 60) byCustomer[customerId].days30 += remaining;
      else if (days <= 90) byCustomer[customerId].days60 += remaining;
      else byCustomer[customerId].days90Plus += remaining;

      byCustomer[customerId].total += remaining;
    });

    return {
      success: true,
      data: Object.values(byCustomer),
    };
  });

  // 应付账龄报告
  app.get('/payable-aging', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;

    const payables = await prisma.payable.findMany({
      where: {
        companyId,
        status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] },
      },
      include: {
        supplier: { select: { id: true, name: true } },
      },
    });

    const now = new Date();
    const bySupplier: Record<string, any> = {};

    payables.forEach((p) => {
      const remaining = Number(p.amount) - Number(p.paidAmount);
      const days = Math.ceil((now.getTime() - new Date(p.dueDate).getTime()) / (1000 * 60 * 60 * 24));
      const supplierId = p.supplierId;

      if (!bySupplier[supplierId]) {
        bySupplier[supplierId] = {
          supplier: p.supplier,
          current: 0,
          days30: 0,
          days60: 0,
          days90Plus: 0,
          total: 0,
        };
      }

      if (days <= 30) bySupplier[supplierId].current += remaining;
      else if (days <= 60) bySupplier[supplierId].days30 += remaining;
      else if (days <= 90) bySupplier[supplierId].days60 += remaining;
      else bySupplier[supplierId].days90Plus += remaining;

      bySupplier[supplierId].total += remaining;
    });

    return {
      success: true,
      data: Object.values(bySupplier),
    };
  });

  // 发票统计报告
  app.get('/invoice-stats', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { year } = request.query as any;

    const targetYear = year || new Date().getFullYear();
    const months = [];

    for (let month = 1; month <= 12; month++) {
      const startDate = new Date(targetYear, month - 1, 1);
      const endDate = new Date(targetYear, month, 1);

      const [input, output] = await Promise.all([
        prisma.invoice.aggregate({
          where: {
            companyId,
            type: 'INPUT',
            date: { gte: startDate, lt: endDate },
            status: { not: 'CANCELLED' },
          },
          _sum: { totalAmount: true },
          _count: true,
        }),
        prisma.invoice.aggregate({
          where: {
            companyId,
            type: 'OUTPUT',
            date: { gte: startDate, lt: endDate },
            status: { not: 'CANCELLED' },
          },
          _sum: { totalAmount: true },
          _count: true,
        }),
      ]);

      months.push({
        month,
        input: {
          count: input._count,
          amount: Number(input._sum.totalAmount) || 0,
        },
        output: {
          count: output._count,
          amount: Number(output._sum.totalAmount) || 0,
        },
      });
    }

    return {
      success: true,
      data: months,
    };
  });
}
