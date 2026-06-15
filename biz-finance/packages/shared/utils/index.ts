/**
 * 格式化金额
 * @param amount 金额（分或元）
 * @param options 格式选项
 */
export function formatAmount(
  amount: number,
  options: {
    currency?: boolean;
    decimals?: number;
  } = {}
): string {
  const { currency = true, decimals = 2 } = options;
  const formatted = amount.toFixed(decimals);
  return currency ? `¥${formatted}` : formatted;
}

/**
 * 解析金额字符串为数字
 */
export function parseAmount(value: string): number {
  const cleaned = value.replace(/[¥,\s]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * 计算税额
 */
export function calculateTax(amount: number, taxRate: number): number {
  return Math.round(amount * taxRate * 100) / 100;
}

/**
 * 计算价税合计
 */
export function calculateTotal(amount: number, taxAmount: number): number {
  return Math.round((amount + taxAmount) * 100) / 100;
}

/**
 * 格式化日期
 */
export function formatDate(date: Date | string, format: 'YYYY-MM-DD' | 'YYYY/MM/DD' | 'YYYY年MM月DD日' = 'YYYY-MM-DD'): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`;
    case 'YYYY/MM/DD':
      return `${year}/${month}/${day}`;
    case 'YYYY年MM月DD日':
      return `${year}年${month}月${day}日`;
    default:
      return `${year}-${month}-${day}`;
  }
}

/**
 * 计算账龄天数
 */
export function calculateAgingDays(dueDate: Date | string): number {
  const due = new Date(dueDate);
  const now = new Date();
  const diffTime = now.getTime() - due.getTime();
  return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
}

/**
 * 获取账龄区间
 */
export function getAgingBucket(days: number): string {
  if (days <= 30) return 'current';
  if (days <= 60) return 'days30';
  if (days <= 90) return 'days60';
  return 'days90Plus';
}

/**
 * 生成唯一 ID
 */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * 深拷贝对象
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * 防抖函数
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * 节流函数
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}
