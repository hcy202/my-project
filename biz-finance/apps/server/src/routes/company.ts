import { FastifyInstance } from 'fastify';
import { prisma } from '@biz-finance/database';
import { CompanySchema } from '@biz-finance/shared/validators';

export async function companyRoutes(app: FastifyInstance) {
  // 获取公司信息
  app.get('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;

    const company = await prisma.company.findUnique({
      where: { id: companyId },
    });

    return {
      success: true,
      data: company,
    };
  });

  // 更新公司信息
  app.put('/', {
    preHandler: [app.authenticate],
  }, async (request) => {
    const { companyId } = request.user as any;
    const data = CompanySchema.parse(request.body);

    const company = await prisma.company.update({
      where: { id: companyId },
      data,
    });

    return {
      success: true,
      data: company,
      message: '公司信息更新成功',
    };
  });
}
