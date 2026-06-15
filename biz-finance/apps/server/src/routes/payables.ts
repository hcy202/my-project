import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { PayableSchema, PayablePaymentSchema } from '@biz-finance/shared/validators';

export async function payableRoutes(app: FastifyInstance) {
  // 获取应付账款列表
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { page = '1', pageSize = '20', status, supplierId, search } = request.query as any;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = Math.min(parseInt(pageSize, 10) || 20, 100);

    const where: any = { companyId };
    if (status) where.status = status;
    if (supplierId) where.supplierId = supplierId;
    if (search) {
      where.OR = [
        { supplier: { name: { contains: search } } },
        { remark: { contains: search } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.payable.findMany({
        where,
        include: {
          supplier: { select: { id: true, name: true } },
          payments: { orderBy: { date: 'desc' } },
        },
        skip: (pageNum - 1) * pageSizeNum,
        take: pageSizeNum,
        orderBy: { dueDate: 'asc' },
      }),
      prisma.payable.count({ where }),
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

  // [C3] 获取应付账款详情 - 添加 companyId 验证
  app.get('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const payable = await prisma.payable.findFirst({
      where: { id, companyId },
      include: {
        supplier: true,
        payments: { orderBy: { date: 'desc' } },
      },
    });

    if (!payable) {
      return reply.status(404).send({ success: false, error: '应付账款不存在' });
    }

    return { success: true, data: payable };
  });

  // 创建应付账款
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = PayableSchema.parse(request.body);

    const payable = await prisma.payable.create({
      data: {
        amount: data.amount,
        dueDate: new Date(data.dueDate),
        remark: data.remark,
        companyId,
        supplierId: data.supplierId,
        invoiceId: data.invoiceId,
      },
      include: { supplier: true },
    });

    return { success: true, data: payable, message: '应付账款创建成功' };
  });

  // [C3] 更新应付账款 - 添加 companyId 验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = PayableSchema.partial().parse(request.body);

    const existing = await prisma.payable.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '应付账款不存在' });
    }

    const payable = await prisma.payable.update({
      where: { id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      },
    });

    return { success: true, data: payable, message: '应付账款更新成功' };
  });

  // [C3] 删除应付账款 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const existing = await prisma.payable.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '应付账款不存在' });
    }

    const payments = await prisma.payablePayment.count({
      where: { payableId: id },
    });

    if (payments > 0) {
      return reply.status(400).send({
        success: false,
        error: '该应付账款已有付款记录，无法删除',
      });
    }

    await prisma.payable.delete({ where: { id } });

    return { success: true, message: '应付账款删除成功' };
  });

  // [C3][H5] 添加付款记录 - 使用事务防止竞态条件
  app.post('/:id/payments', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = PayablePaymentSchema.parse(request.body);

    const result = await prisma.$transaction(async (tx) => {
      const payable = await tx.payable.findFirst({
        where: { id, companyId },
      });

      if (!payable) {
        throw new Error('NOT_FOUND');
      }

      const newPaidAmount = Number(payable.paidAmount) + data.amount;
      if (newPaidAmount > Number(payable.amount)) {
        throw new Error('OVERPAYMENT');
      }

      const payment = await tx.payablePayment.create({
        data: {
          amount: data.amount,
          date: new Date(data.date),
          method: data.method,
          remark: data.remark,
          payableId: id,
        },
      });

      const status = newPaidAmount >= Number(payable.amount) ? 'PAID' : 'PARTIAL';
      await tx.payable.update({
        where: { id },
        data: {
          paidAmount: newPaidAmount,
          status,
        },
      });

      return payment;
    }).catch((err) => {
      if (err.message === 'NOT_FOUND') {
        return reply.status(404).send({ success: false, error: '应付账款不存在' });
      }
      if (err.message === 'OVERPAYMENT') {
        return reply.status(400).send({ success: false, error: '付款金额超过应付金额' });
      }
      throw err;
    });

    return { success: true, data: result, message: '付款成功' };
  });

  // 账龄分析
  app.get('/aging/analysis', {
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
    const aging = {
      current: { amount: 0, count: 0 },
      days30: { amount: 0, count: 0 },
      days60: { amount: 0, count: 0 },
      days90Plus: { amount: 0, count: 0 },
    };

    payables.forEach((p) => {
      const remaining = Number(p.amount) - Number(p.paidAmount);
      const days = Math.ceil((now.getTime() - new Date(p.dueDate).getTime()) / (1000 * 60 * 60 * 24));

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
