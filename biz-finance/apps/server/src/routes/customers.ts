import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { CustomerSchema, PaginationSchema } from '@biz-finance/shared/validators';

export async function customerRoutes(app: FastifyInstance) {
  // 获取客户列表
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { page = '1', pageSize = '20', search } = request.query as any;
    const pageNum = parseInt(page, 10) || 1;
    const pageSizeNum = parseInt(pageSize, 10) || 20;

    const where: any = { companyId };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { contact: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip: (pageNum - 1) * pageSizeNum,
        take: pageSizeNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.customer.count({ where }),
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

  // [C3] 获取客户详情 - 添加 companyId 验证
  app.get('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const customer = await prisma.customer.findFirst({
      where: { id, companyId },
      include: {
        invoices: {
          orderBy: { date: 'desc' },
          take: 10,
        },
        receivables: {
          orderBy: { dueDate: 'desc' },
          take: 10,
        },
      },
    });

    if (!customer) {
      return reply.status(404).send({ success: false, error: '客户不存在' });
    }

    return { success: true, data: customer };
  });

  // 创建客户
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = CustomerSchema.parse(request.body);

    const customer = await prisma.customer.create({
      data: {
        ...data,
        companyId,
      },
    });

    return {
      success: true,
      data: customer,
      message: '客户创建成功',
    };
  });

  // [C3] 更新客户 - 添加 companyId 验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = CustomerSchema.partial().parse(request.body);

    const existing = await prisma.customer.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '客户不存在' });
    }

    const customer = await prisma.customer.update({
      where: { id },
      data,
    });

    return { success: true, data: customer, message: '客户更新成功' };
  });

  // [C3] 删除客户 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const existing = await prisma.customer.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '客户不存在' });
    }

    const [invoices, receivables] = await Promise.all([
      prisma.invoice.count({ where: { customerId: id } }),
      prisma.receivable.count({ where: { customerId: id } }),
    ]);

    if (invoices > 0 || receivables > 0) {
      return reply.status(400).send({
        success: false,
        error: '该客户有关联的发票或应收账款，无法删除',
      });
    }

    await prisma.customer.delete({ where: { id } });

    return { success: true, message: '客户删除成功' };
  });
}
