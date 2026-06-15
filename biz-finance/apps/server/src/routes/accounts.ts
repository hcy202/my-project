import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { AccountSchema } from '@biz-finance/shared/validators';

export async function accountRoutes(app: FastifyInstance) {
  // 获取科目列表
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const { type } = request.query as any;

    const where: any = { companyId };
    if (type) where.type = type;

    const accounts = await prisma.account.findMany({
      where,
      orderBy: { code: 'asc' },
    });

    return {
      success: true,
      data: accounts,
    };
  });

  // 获取科目树
  app.get('/tree', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;

    const accounts = await prisma.account.findMany({
      where: { companyId },
      orderBy: { code: 'asc' },
    });

    // 构建树形结构
    const tree = accounts.reduce((acc: any[], account) => {
      if (!account.parentId) {
        acc.push({
          ...account,
          children: accounts.filter((a) => a.parentId === account.id),
        });
      }
      return acc;
    }, []);

    return {
      success: true,
      data: tree,
    };
  });

  // 创建科目
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { companyId } = request.user as any;
    const data = AccountSchema.parse(request.body);

    // 检查科目代码是否重复
    const existing = await prisma.account.findUnique({
      where: {
        code_companyId: {
          code: data.code,
          companyId,
        },
      },
    });

    if (existing) {
      return reply.status(400).send({
        success: false,
        error: '科目代码已存在',
      });
    }

    const account = await prisma.account.create({
      data: {
        ...data,
        companyId,
      },
    });

    return {
      success: true,
      data: account,
      message: '科目创建成功',
    };
  });

  // [C3] 更新科目 - 添加 companyId 验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;
    const data = AccountSchema.partial().parse(request.body);

    const existing = await prisma.account.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '科目不存在' });
    }

    const account = await prisma.account.update({
      where: { id },
      data,
    });

    return { success: true, data: account, message: '科目更新成功' };
  });

  // [C3] 删除科目 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { id } = request.params as any;
    const { companyId } = request.user as any;

    const existing = await prisma.account.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '科目不存在' });
    }

    const children = await prisma.account.findMany({
      where: { parentId: id },
    });

    if (children.length > 0) {
      return reply.status(400).send({
        success: false,
        error: '该科目下有子科目，无法删除',
      });
    }

    await prisma.account.delete({ where: { id } });

    return { success: true, message: '科目删除成功' };
  });
}
