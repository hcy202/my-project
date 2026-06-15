import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import bcrypt from 'bcryptjs';
import { UserSchema } from '@biz-finance/shared/validators';
import { z } from 'zod';

// [H3] 用户更新 schema - 更严格的验证
const UserUpdateSchema = z.object({
  name: z.string().min(1, '姓名不能为空').max(50).optional(),
  role: z.enum(['ADMIN', 'USER', 'VIEWER']).optional(),
  password: z.string().min(6, '密码至少6个字符').max(50).optional(),
});

export async function userRoutes(app: FastifyInstance) {
  // [C3] 获取用户列表 - 只返回当前公司的用户
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { role, companyId } = request.user as any;

    if (role !== 'ADMIN') {
      return reply.status(403).send({ success: false, error: '权限不足' });
    }

    const users = await prisma.user.findMany({
      where: { companyId },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return { success: true, data: users };
  });

  // 创建用户
  app.post('/', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { role: currentUserRole, companyId } = request.user as any;

    if (currentUserRole !== 'ADMIN') {
      return reply.status(403).send({ success: false, error: '权限不足' });
    }

    const { username, password, name, role } = UserSchema.parse(request.body);

    const existing = await prisma.user.findUnique({
      where: { username },
    });

    if (existing) {
      return reply.status(400).send({ success: false, error: '用户名已存在' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        name,
        role,
        companyId,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    return { success: true, data: user, message: '用户创建成功' };
  });

  // [C3][H3] 更新用户 - 添加 companyId 验证 + 输入验证
  app.put('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { role: currentUserRole, companyId } = request.user as any;
    const { id } = request.params as any;

    if (currentUserRole !== 'ADMIN') {
      return reply.status(403).send({ success: false, error: '权限不足' });
    }

    // 验证用户属于当前公司
    const existing = await prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '用户不存在' });
    }

    const { name, role, password } = UserUpdateSchema.parse(request.body);

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (password !== undefined) updateData.password = await bcrypt.hash(password, 10);

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    return { success: true, data: user, message: '用户更新成功' };
  });

  // [C3] 删除用户 - 添加 companyId 验证
  app.delete('/:id', {
    preHandler: [app.authenticate],
  }, async (request, reply) => {
    const { role: currentUserRole, id: currentUserId, companyId } = request.user as any;
    const { id } = request.params as any;

    if (currentUserRole !== 'ADMIN') {
      return reply.status(403).send({ success: false, error: '权限不足' });
    }

    if (id === currentUserId) {
      return reply.status(400).send({ success: false, error: '不能删除当前登录用户' });
    }

    // 验证用户属于当前公司
    const existing = await prisma.user.findFirst({
      where: { id, companyId },
    });

    if (!existing) {
      return reply.status(404).send({ success: false, error: '用户不存在' });
    }

    await prisma.user.delete({ where: { id } });

    return { success: true, message: '用户删除成功' };
  });
}
