/**
 * 格式化金额
 * @param amount 金额（分或元）
 * @param options 格式选项
 */
export declare function formatAmount(amount: number, options?: {
    currency?: boolean;
    decimals?: number;
}): string;
/**
 * 解析金额字符串为数字
 */
export declare function parseAmount(value: string): number;
/**
 * 计算税额
 */
export declare function calculateTax(amount: number, taxRate: number): number;
/**
 * 计算价税合计
 */
export declare function calculateTotal(amount: number, taxAmount: number): number;
/**
 * 格式化日期
 */
export declare function formatDate(date: Date | string, format?: 'YYYY-MM-DD' | 'YYYY/MM/DD' | 'YYYY年MM月DD日'): string;
/**
 * 计算账龄天数
 */
export declare function calculateAgingDays(dueDate: Date | string): number;
/**
 * 获取账龄区间
 */
export declare function getAgingBucket(days: number): string;
/**
 * 生成唯一 ID
 */
export declare function generateId(): string;
/**
 * 深拷贝对象
 */
export declare function deepClone<T>(obj: T): T;
/**
 * 防抖函数
 */
export declare function debounce<T extends (...args: unknown[]) => unknown>(func: T, wait: number): (...args: Parameters<T>) => void;
/**
 * 节流函数
 */
export declare function throttle<T extends (...args: unknown[]) => unknown>(func: T, limit: number): (...args: Parameters<T>) => void;
//# sourceMappingURL=index.d.ts.map