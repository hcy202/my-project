import { z } from 'zod';

// 公司信息验证
export const CompanySchema = z.object({
  name: z.string().min(1, '公司名称不能为空').max(100),
  taxNumber: z.string().max(20).optional(),
  address: z.string().max(200).optional(),
  phone: z.string().max(20).optional(),
  bankAccount: z.string().max(50).optional(),
});

// 会计科目验证
export const AccountSchema = z.object({
  code: z.string().min(1, '科目代码不能为空').max(10),
  name: z.string().min(1, '科目名称不能为空').max(50),
  type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'COST', 'REVENUE']),
  parentId: z.string().optional(),
});

// 客户验证
export const CustomerSchema = z.object({
  name: z.string().min(1, '客户名称不能为空').max(100),
  contact: z.string().max(50).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email('邮箱格式不正确').max(100).optional(),
  address: z.string().max(200).optional(),
  taxNumber: z.string().max(20).optional(),
});

// 供应商验证
export const SupplierSchema = z.object({
  name: z.string().min(1, '供应商名称不能为空').max(100),
  contact: z.string().max(50).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email('邮箱格式不正确').max(100).optional(),
  address: z.string().max(200).optional(),
  taxNumber: z.string().max(20).optional(),
});

// 发票明细验证
export const InvoiceItemSchema = z.object({
  name: z.string().min(1, '商品名称不能为空').max(100),
  spec: z.string().max(50).optional(),
  unit: z.string().max(20).optional(),
  quantity: z.number().min(0, '数量不能为负'),
  price: z.number().min(0, '单价不能为负'),
  taxRate: z.number().min(0).max(1, '税率范围 0-1'),
});

// 发票验证
export const InvoiceSchema = z.object({
  number: z.string().min(1, '发票号码不能为空').max(30),
  type: z.enum(['INPUT', 'OUTPUT']),
  date: z.string().or(z.date()),
  items: z.array(InvoiceItemSchema).min(1, '至少需要一个发票明细'),
  customerId: z.string().optional(),
  supplierId: z.string().optional(),
  remark: z.string().max(500).optional(),
}).refine(
  (data) => {
    if (data.type === 'OUTPUT' && !data.customerId) {
      return false;
    }
    if (data.type === 'INPUT' && !data.supplierId) {
      return false;
    }
    return true;
  },
  {
    message: '销项发票需要选择客户，进项发票需要选择供应商',
  }
);

// 应收账款验证
export const ReceivableSchema = z.object({
  amount: z.number().positive('金额必须大于0'),
  dueDate: z.string().or(z.date()),
  customerId: z.string().min(1, '客户不能为空'),
  invoiceId: z.string().optional(),
  remark: z.string().max(500).optional(),
});

// 收款记录验证
export const ReceivablePaymentSchema = z.object({
  amount: z.number().positive('收款金额必须大于0'),
  date: z.string().or(z.date()),
  method: z.enum(['BANK', 'CASH', 'WECHAT', 'ALIPAY']),
  remark: z.string().max(500).optional(),
});

// 应付账款验证
export const PayableSchema = z.object({
  amount: z.number().positive('金额必须大于0'),
  dueDate: z.string().or(z.date()),
  supplierId: z.string().min(1, '供应商不能为空'),
  invoiceId: z.string().optional(),
  remark: z.string().max(500).optional(),
});

// 付款记录验证
export const PayablePaymentSchema = z.object({
  amount: z.number().positive('付款金额必须大于0'),
  date: z.string().or(z.date()),
  method: z.enum(['BANK', 'CASH', 'WECHAT', 'ALIPAY']),
  remark: z.string().max(500).optional(),
});

// 用户验证
export const UserSchema = z.object({
  username: z.string().min(3, '用户名至少3个字符').max(20),
  password: z.string().min(6, '密码至少6个字符').max(50),
  name: z.string().min(1, '姓名不能为空').max(50),
  role: z.enum(['ADMIN', 'USER', 'VIEWER']).default('USER'),
});

// 登录验证
export const LoginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空'),
});

// 分页参数验证
export const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

// 导出类型
export type CompanyInput = z.infer<typeof CompanySchema>;
export type AccountInput = z.infer<typeof AccountSchema>;
export type CustomerInput = z.infer<typeof CustomerSchema>;
export type SupplierInput = z.infer<typeof SupplierSchema>;
export type InvoiceInput = z.infer<typeof InvoiceSchema>;
export type InvoiceItemInput = z.infer<typeof InvoiceItemSchema>;
export type ReceivableInput = z.infer<typeof ReceivableSchema>;
export type ReceivablePaymentInput = z.infer<typeof ReceivablePaymentSchema>;
export type PayableInput = z.infer<typeof PayableSchema>;
export type PayablePaymentInput = z.infer<typeof PayablePaymentSchema>;
export type UserInput = z.infer<typeof UserSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type PaginationInput = z.infer<typeof PaginationSchema>;
