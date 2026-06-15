// 公司信息
export interface Company {
  id: string;
  name: string;
  taxNumber?: string;
  address?: string;
  phone?: string;
  bankAccount?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 会计科目
export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
  level: number;
  companyId: string;
}

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'COST' | 'REVENUE';

// 客户
export interface Customer {
  id: string;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxNumber?: string;
  companyId: string;
  createdAt: Date;
}

// 供应商
export interface Supplier {
  id: string;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  address?: string;
  taxNumber?: string;
  companyId: string;
  createdAt: Date;
}

// 发票类型
export type InvoiceType = 'INPUT' | 'OUTPUT';

// 发票状态
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'RECEIVED' | 'CANCELLED';

// 发票
export interface Invoice {
  id: string;
  number: string;
  type: InvoiceType;
  date: Date;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  status: InvoiceStatus;
  remark?: string;
  companyId: string;
  customerId?: string;
  supplierId?: string;
  customer?: { id: string; name: string };
  supplier?: { id: string; name: string };
  createdAt: Date;
  updatedAt: Date;
  items?: InvoiceItem[];
}

// 发票明细
export interface InvoiceItem {
  id: string;
  name: string;
  spec?: string;
  unit?: string;
  quantity: number;
  price: number;
  amount: number;
  taxRate: number;
  taxAmount: number;
  invoiceId: string;
}

// 应收状态
export type ReceivableStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

// 应收账款
export interface Receivable {
  id: string;
  amount: number;
  dueDate: Date;
  status: ReceivableStatus;
  paidAmount: number;
  remark?: string;
  companyId: string;
  customerId: string;
  invoiceId?: string;
  createdAt: Date;
  updatedAt: Date;
  payments?: ReceivablePayment[];
}

// 应收收款记录
export interface ReceivablePayment {
  id: string;
  amount: number;
  date: Date;
  method: PaymentMethod;
  remark?: string;
  receivableId: string;
  createdAt: Date;
}

// 应付状态
export type PayableStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

// 应付账款
export interface Payable {
  id: string;
  amount: number;
  dueDate: Date;
  status: PayableStatus;
  paidAmount: number;
  remark?: string;
  companyId: string;
  supplierId: string;
  invoiceId?: string;
  createdAt: Date;
  updatedAt: Date;
  payments?: PayablePayment[];
}

// 应付付款记录
export interface PayablePayment {
  id: string;
  amount: number;
  date: Date;
  method: PaymentMethod;
  remark?: string;
  payableId: string;
  createdAt: Date;
}

// 支付方式
export type PaymentMethod = 'BANK' | 'CASH' | 'WECHAT' | 'ALIPAY';

// 用户角色
export type UserRole = 'ADMIN' | 'USER' | 'VIEWER';

// 用户
export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  companyId: string;
  createdAt: Date;
}

// API 响应格式
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 分页参数
export interface PaginationParams {
  page: number;
  pageSize: number;
}

// 分页响应
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// 账龄分析
export interface AgingReport {
  current: number;      // 0-30天
  days30: number;       // 31-60天
  days60: number;       // 61-90天
  days90Plus: number;   // 90天以上
  total: number;
}

// 利润表
export interface ProfitLossReport {
  revenue: number;      // 营业收入
  cost: number;         // 营业成本
  grossProfit: number;  // 毛利润
  expenses: number;     // 费用
  operatingProfit: number; // 营业利润
  otherIncome: number;  // 其他收入
  otherExpense: number; // 其他支出
  netProfit: number;    // 净利润
  period: string;       // 期间
}

// 资产负债表
export interface BalanceSheetReport {
  assets: {
    current: number;    // 流动资产
    fixed: number;      // 固定资产
    total: number;      // 资产总计
  };
  liabilities: {
    current: number;    // 流动负债
    longTerm: number;   // 长期负债
    total: number;      // 负债总计
  };
  equity: {
    capital: number;    // 实收资本
    retained: number;   // 留存收益
    total: number;      // 所有者权益总计
  };
  period: string;
}
