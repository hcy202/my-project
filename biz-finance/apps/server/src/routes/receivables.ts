import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { ReceivableSchema, ReceivablePaymentSchema } from '@biz-finance/shared/validators';

export async function receivableRoutes(app: FastifyInstance) {
  // 获取应收账款列表
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { page = '1', pageSize = '20', status, customerId, search } = request.query as any;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = Math.min(parseInt(pageSize, 10) || 20, 100);

    const where: any = { companyId };
    if (status) where.status = status;
    if (customerId) where.customerId = customerId;
    if (search) {
      where.OR = [
        { customer: { name: { contains: search } } },
        { remark: { contains: search } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.receivable.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          payments: { orderBy: { date: 'desc' } },
        },
        skip: (pageNum - 1) * pageSizeNum,
        take: pageSizeNum,
        orderBy: { dueDate: 'asc' },
      }),
      prisma.receivable.count({ where }),
    ]);

    return {
      success: true,
      data: {
        items,
        total,
        page: pageNum,
        pageSize: pageSizeNum,
        totalPages: Math.ceil(total / pageSizeNum),
      },
    };
  });

  // [C3] 获取应收账款详情 - 添加 companyId 验证
  app.get('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const receivable = await prisma.receivable.findFirst({
      where: { id, companyId },
      include: {
        customer: true,
        payments: { orderBy: { date: 'desc' } },
      },
    });

    if (!receivable) {
      return reply.status(404).send({ success: false, error: '应收账款不存在' });
    }

    return { success: true, data: receivable };
  });

  // 创建应收账款
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = ReceivableSchema.parse(request.body);

    const receivable = await prisma.receivable.create({
      data: {
        amount: data.amount,
        dueDate: new Date(data.dueDate),
        remark: data.remark,
        companyId,
        customerId: data.customerId,
        invoiceId: data.invoiceId,
      },
      include: { customer: true },
    });

    return { success: true, data: receivable, message: '应收账款创建成功' };
  });

  // [C3] 更新应收账款 - 添加 companyId 验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = ReceivableSchema.partial().parse(request.body);

    const existing = await prisma.receivable.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '应收账款不存在' });
    }

    const receivable = await prisma.receivable.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
    });

    return { success: true, data: receivable, message: '应收账款更新成功' };
  });

  // [C3] 删除应收账款 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const existing = await prisma.receivable.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '应收账款不存在' });
    }

    const payments = await prisma.receivablePayment.count({
      where: { receivableId: id },
    });

    if (payments > 0) {
      return reply.status(400).send({
        success: false,
        error: '该应收账款已有收款记录，无法删除',
      });
    }

    await prisma.receivable.delete({ where: { id } });

    return { success: true, message: '应收账款删除成功' };
  });

  // [C3][H5] 添加收款记录 - 使用事务防止竞态条件
  app.post('/:id/payments', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = ReceivablePaymentSchema.parse(request.body);

    // 使用事务防止竞态条件
    const result = await prisma.$transaction(async (tx) => {
      const receivable = await tx.receivable.findFirst({
        where: { id, companyId },
      });

      if (!receivable) {
        throw new Error('NOT_FOUND');
      }

      const newPaidAmount = Number(receivable.paidAmount) + data.amount;
      if (newPaidAmount > Number(receivable.amount)) {
        throw new Error('OVERPAYMENT');
      }

      const payment = await tx.receivablePayment.create({
        data: {
          amount: data.amount,
          date: new Date(data.date),
          method: data.method,
          remark: data.remark,
          receivableId: id,
        },
      });

      const status = newPaidAmount >= Number(receivable.amount) ? 'PAID' : 'PARTIAL';
      await tx.receivable.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          status,
        },
      });

      return payment;
    }).catch((err) => {
      if (err.message === 'NOT_FOUND') {
        return reply.status(404).send({ success: false, error: '应收账款不存在' });
      }
      if (err.message === 'OVERPAYMENT') {
        return reply.status(400).send({ success: false, error: '收款金额超过应收金额' });
      }
      throw err;
    });

    return { success: true, data: result, message: '收款成功' };
  });

  // 账龄分析
  app.get('/aging/analysis', {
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
    const aging = {
      current: { amount: 0, count: 0 },
      days30: { amount: 0, count: 0 },
      days60: { amount: 0, count: 0 },
      days90Plus: { amount: 0, count: 0 },
    };

    receivables.forEach((r) => {
      const remaining = Number(r.amount) - Number(r.paidAmount);
      const days = Math.ceil((now.getTime() - new Date(r.dueDate).getTime()) / (1000 * 60 * 60 * 24));

      if (days <= 30) {
        aging.current.amount += remaining;
        aging.current.count++;
      } else if (days <= 60) {
        aging.days30.amount += remaining;
        aging.days30.count++;
      } else if (days <= 90) {
        aging.days60.amount += remaining;
        aging.days60.count++;
      } else {
        aging.days90Plus.amount += remaining;
        aging.days90Plus.count++;
      }
    });

    return { success: true, data: aging };
  });
}
