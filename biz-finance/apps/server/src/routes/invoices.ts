import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { InvoiceSchema } from '@biz-finance/shared/validators';
import { calculateTax, calculateTotal } from '@biz-finance/shared/utils';
import { z } from 'zod';

// [H2] 发票状态验证 schema
const InvoiceStatusSchema = z.object({
  status: z.enum(['DRAFT', 'ISSUED', 'RECEIVED', 'CANCELLED']),
});

export async function invoiceRoutes(app: FastifyInstance) {
  // 获取发票列表
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { page = '1', pageSize = '20', type, status, startDate, endDate, search } = request.query as any;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = Math.min(parseInt(pageSize, 10) || 20, 100); // [M1] 限制最大分页

    const where: any = { companyId };
    if (type) where.type = type;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }
    if (search) {
      where.OR = [
        { number: { contains: search } },
        { customer: { name: { contains: search } } },
        { supplier: { name: { contains: search } } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          supplier: { select: { id: true, name: true } },
          items: true,
        },
        skip: (pageNum - 1) * pageSizeNum,
        take: pageSizeNum,
        orderBy: { date: 'desc' },
      }),
      prisma.invoice.count({ where }),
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

  // [C3] 获取发票详情 - 添加 companyId 验证
  app.get('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const invoice = await prisma.invoice.findFirst({
      where: { id, companyId },
      include: {
        customer: true,
        supplier: true,
        items: true,
      },
    });

    if (!invoice) {
      return reply.status(404).send({ success: false, error: '发票不存在' });
    }

    return { success: true, data: invoice };
  });

  // 创建发票
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = InvoiceSchema.parse(request.body);

    const items = data.items.map((item) => {
      const amount = Math.round(item.quantity * item.price * 100) / 100;
      const taxAmount = calculateTax(amount, item.taxRate);
      return { ...item, amount, taxAmount };
    });

    const amount = items.reduce((sum, item) => sum + item.amount, 0);
    const taxAmount = items.reduce((sum, item) => sum + item.taxAmount, 0);
    const totalAmount = calculateTotal(amount, taxAmount);

    const invoice = await prisma.invoice.create({
      data: {
        number: data.number,
        type: data.type,
        date: new Date(data.date),
        amount,
        taxAmount,
        totalAmount,
        remark: data.remark,
        companyId,
        customerId: data.customerId,
        supplierId: data.supplierId,
        items: { create: items },
      },
      include: { items: true, customer: true, supplier: true },
    });

    return { success: true, data: invoice, message: '发票创建成功' };
  });

  // [C3][H4] 更新发票 - 添加 companyId 验证 + 事务保护
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = InvoiceSchema.partial().parse(request.body);

    // 验证发票属于当前公司
    const existing = await prisma.invoice.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '发票不存在' });
    }

    let updateData: any = { ...data };
    if (data.items) {
      const items = data.items.map((item) => {
        const amount = Math.round(item.quantity * item.price * 100) / 100;
        const taxAmount = calculateTax(amount, item.taxRate);
        return { ...item, amount, taxAmount };
      });

      updateData.amount = items.reduce((sum, item) => sum + item.amount, 0);
      updateData.taxAmount = items.reduce((sum, item) => sum + item.taxAmount, 0);
      updateData.totalAmount = calculateTotal(updateData.amount, updateData.taxAmount);

      // [H4] 使用事务保护删除和创建操作
      const [_, invoice] = await prisma.$transaction([
        prisma.invoiceItem.deleteMany({ where: { invoiceId: id } }),
        prisma.invoice.update({
          where: { id },
          data: { ...updateData, items: { create: items } },
          include: { items: true },
        }),
      ]);

      return { success: true, data: invoice, message: '发票更新成功' };
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data: updateData,
      include: { items: true },
    });

    return { success: true, data: invoice, message: '发票更新成功' };
  });

  // [C3][H2] 更新发票状态 - 添加 companyId 验证 + 状态验证
  app.patch('/:id/status', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const { status } = InvoiceStatusSchema.parse(request.body);

    // 验证发票属于当前公司
    const existing = await prisma.invoice.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '发票不存在' });
    }

    const invoice = await prisma.invoice.update({
      where: { id },
      data: { status },
    });

    return { success: true, data: invoice, message: '发票状态更新成功' };
  });

  // [C3] 删除发票 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    // 验证发票属于当前公司
    const existing = await prisma.invoice.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '发票不存在' });
    }

    await prisma.invoice.delete({ where: { id } });

    return { success: true, message: '发票删除成功' };
  });

  // 发票统计
  app.get('/stats/summary', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { year, month } = request.query as any;

    const startDate = new Date(year || new Date().getFullYear(), month ? month - 1 : 0, 1);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    const [inputInvoices, outputInvoices] = await Promise.all([
      prisma.invoice.aggregate({
        where: {
          companyId,
          type: 'INPUT',
          date: { gte: startDate, lt: endDate },
          status: { not: 'CANCELLED' },
        },
        _sum: { amount: true, taxAmount: true, totalAmount: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: {
          companyId,
          type: 'OUTPUT',
          date: { gte: startDate, lt: endDate },
          status: { not: 'CANCELLED' },
        },
        _sum: { amount: true, taxAmount: true, totalAmount: true },
        _count: true,
      }),
    ]);

    return {
      success: true,
      data: {
        input: {
          count: inputInvoices._count,
          amount: inputInvoices._sum.amount || 0,
          taxAmount: inputInvoices._sum.taxAmount || 0,
          totalAmount: inputInvoices._sum.totalAmount || 0,
        },
        output: {
          count: outputInvoices._count,
          amount: outputInvoices._sum.amount || 0,
          taxAmount: outputInvoices._sum.taxAmount || 0,
          totalAmount: outputInvoices._sum.totalAmount || 0,
        },
      },
    };
  });
}
