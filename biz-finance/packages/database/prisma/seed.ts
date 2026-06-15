import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// 默认会计科目
const DEFAULT_ACCOUNTS = [
  { code: '1001', name: '库存现金', type: 'ASSET', level: 1 },
  { code: '1002', name: '银行存款', type: 'ASSET', level: 1 },
  { code: '1122', name: '应收账款', type: 'ASSET', level: 1 },
  { code: '1221', name: '其他应收款', type: 'ASSET', level: 1 },
  { code: '1405', name: '库存商品', type: 'ASSET', level: 1 },
  { code: '1601', name: '固定资产', type: 'ASSET', level: 1 },
  { code: '2202', name: '应付账款', type: 'LIABILITY', level: 1 },
  { code: '2211', name: '应付职工薪酬', type: 'LIABILITY', level: 1 },
  { code: '2221', name: '应交税费', type: 'LIABILITY', level: 1 },
  { code: '3001', name: '实收资本', type: 'EQUITY', level: 1 },
  { code: '3103', name: '本年利润', type: 'EQUITY', level: 1 },
  { code: '5001', name: '主营业务成本', type: 'COST', level: 1 },
  { code: '5601', name: '销售费用', type: 'COST', level: 1 },
  { code: '5602', name: '管理费用', type: 'COST', level: 1 },
  { code: '5603', name: '财务费用', type: 'COST', level: 1 },
  { code: '6001', name: '主营业务收入', type: 'REVENUE', level: 1 },
  { code: '6051', name: '其他业务收入', type: 'REVENUE', level: 1 },
];

async function main() {
  console.log('开始初始化数据...');

  // 创建默认公司
  const company = await prisma.company.upsert({
    where: { id: 'default-company' },
    update: {},
    create: {
      id: 'default-company',
      name: '示例公司',
      taxNumber: '91110108MA01XXXXX',
      address: '北京市朝阳区示例路123号',
      phone: '010-12345678',
      bankAccount: '中国工商银行 6222 0000 0000 0000 000',
    },
  });
  console.log('✓ 创建默认公司:', company.name);

  // 创建会计科目
  for (const account of DEFAULT_ACCOUNTS) {
    await prisma.account.upsert({
      where: {
        code_companyId: {
          code: account.code,
          companyId: company.id,
        },
      },
      update: {},
      create: {
        ...account,
        companyId: company.id,
      },
    });
  }
  console.log('✓ 创建会计科目:', DEFAULT_ACCOUNTS.length, '个');

  // 创建管理员用户
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashedPassword,
      name: '管理员',
      role: 'ADMIN',
      companyId: company.id,
    },
  });
  console.log('✓ 创建管理员用户:', admin.username);

  // 创建示例客户
  const customers = [
    { name: '北京科技有限公司', contact: '张经理', phone: '13800138001' },
    { name: '上海贸易有限公司', contact: '李总', phone: '13900139002' },
    { name: '广州制造有限公司', contact: '王主管', phone: '13700137003' },
  ];

  for (const customer of customers) {
    await prisma.customer.create({
      data: {
        ...customer,
        companyId: company.id,
      },
    });
  }
  console.log('✓ 创建示例客户:', customers.length, '个');

  // 创建示例供应商
  const suppliers = [
    { name: '原材料供应商A', contact: '赵经理', phone: '13600136001' },
    { name: '包装材料供应商B', contact: '钱主管', phone: '13500135002' },
    { name: '物流服务商C', contact: '孙总', phone: '13400134003' },
  ];

  for (const supplier of suppliers) {
    await prisma.supplier.create({
      data: {
        ...supplier,
        companyId: company.id,
      },
    });
  }
  console.log('✓ 创建示例供应商:', suppliers.length, '个');

  console.log('\n数据初始化完成！');
  console.log('默认管理员账号: admin / admin123');
}

main()
  .catch((e) => {
    console.error('数据初始化失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
