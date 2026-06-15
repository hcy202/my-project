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
export type InvoiceType = 'INPUT' | 'OUTPUT';
export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'RECEIVED' | 'CANCELLED';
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
    createdAt: Date;
    updatedAt: Date;
    items?: InvoiceItem[];
}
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
export type ReceivableStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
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
export interface ReceivablePayment {
    id: string;
    amount: number;
    date: Date;
    method: PaymentMethod;
    remark?: string;
    receivableId: string;
    createdAt: Date;
}
export type PayableStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';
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
export interface PayablePayment {
    id: string;
    amount: number;
    date: Date;
    method: PaymentMethod;
    remark?: string;
    payableId: string;
    createdAt: Date;
}
export type PaymentMethod = 'BANK' | 'CASH' | 'WECHAT' | 'ALIPAY';
export type UserRole = 'ADMIN' | 'USER' | 'VIEWER';
export interface User {
    id: string;
    username: string;
    name: string;
    role: UserRole;
    companyId: string;
    createdAt: Date;
}
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}
export interface PaginationParams {
    page: number;
    pageSize: number;
}
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}
export interface AgingReport {
    current: number;
    days30: number;
    days60: number;
    days90Plus: number;
    total: number;
}
export interface ProfitLossReport {
    revenue: number;
    cost: number;
    grossProfit: number;
    expenses: number;
    operatingProfit: number;
    otherIncome: number;
    otherExpense: number;
    netProfit: number;
    period: string;
}
export interface BalanceSheetReport {
    assets: {
        current: number;
        fixed: number;
        total: number;
    };
    liabilities: {
        current: number;
        longTerm: number;
        total: number;
    };
    equity: {
        capital: number;
        retained: number;
        total: number;
    };
    period: string;
}
//# sourceMappingURL=index.d.ts.map