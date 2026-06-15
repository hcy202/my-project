import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import bcrypt from 'bcryptjs';
import { LoginSchema } from '@biz-finance/shared/validators';
import { z } from 'zod';

// [H7] 登录速率限制配置
const loginRateLimit = {
  max: 5,
  timeWindow: '15 minutes',
};

// 注册 schema - 不包含 role，由服务端强制设置
const RegisterSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(20),
  password: z.string().min(6, '密码至少6个字符').max(50),
  name: z.string().min(1, '姓名不能为空').max(50),
});

export async function authRoutes(app: FastifyInstance) {
  // 登录
  app.post('/login', {
    config: { rateLimit: loginRateLimit },
  }, async (request, reply) => {
    const { username, password } = LoginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { username },
      include: { company: true },
    });

    if (!user) {
      return reply.status(401).send({
        success: false,
        error: '用户名或密码错误',
      });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return reply.status(401).send({
        success: false,
        error: '用户名或密码错误',
      });
    }

    const token = app.jwt.sign({
      id: user.id,
      username: user.username,
      role: user.role,
      companyId: user.companyId,
    });

    return {
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          company: user.company,
        },
      },
    };
  });

  // [C1] 注册 - 移除公开注册端点，使用管理员创建用户
  // 注册端点已禁用，用户必须通过管理员创建

  // 获取当前用户信息
  app.get('/me', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { id } = request.user as any;

    const user = await prisma.user.findUnique({
      where: { id },
      include: { company: true },
    });

    if (!user) {
      throw new Error('用户不存在');
    }

    return {
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        company: user.company,
      },
    };
  });
}
