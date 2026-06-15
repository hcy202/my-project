import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { SupplierSchema } from '@biz-finance/shared/validators';

export async function supplierRoutes(app: FastifyInstance) {
  // 获取供应商列表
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
      prisma.supplier.findMany({
        where,
        skip: (pageNum - 1) * pageSizeNum,
        take: pageSizeNum,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.supplier.count({ where }),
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

  // [C3] 获取供应商详情 - 添加 companyId 验证
  app.get('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const supplier = await prisma.supplier.findFirst({
      where: { id, companyId },
      include: {
        invoices: {
          orderBy: { date: 'desc' },
          take: 10,
        },
        payables: {
          orderBy: { dueDate: 'desc' },
          take: 10,
        },
      },
    });

    if (!supplier) {
      return reply.status(404).send({ success: false, error: '供应商不存在' });
    }

    return { success: true, data: supplier };
  });

  // 创建供应商
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = SupplierSchema.parse(request.body);

    const supplier = await prisma.supplier.create({
      data: {
        ...data,
        companyId,
      },
    });

    return {
      success: true,
      data: supplier,
      message: '供应商创建成功',
    };
  });

  // [C3] 更新供应商 - 添加 companyId 验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = SupplierSchema.partial().parse(request.body);

    const existing = await prisma.supplier.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '供应商不存在' });
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data,
    });

    return { success: true, data: supplier, message: '供应商更新成功' };
  });

  // [C3] 删除供应商 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const existing = await prisma.supplier.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '供应商不存在' });
    }

    const [invoices, payables] = await Promise.all([
      prisma.invoice.count({ where: { supplierId: id } }),
      prisma.payable.count({ where: { supplierId: id } }),
    ]);

    if (invoices > 0 || payables > 0) {
      return reply.status(400).send({
        success: false,
        error: '该供应商有关联的发票或应付账款，无法删除',
      });
    }

    await prisma.supplier.delete({ where: { id } });

    return { success: true, message: '供应商删除成功' };
  });
}
