/**
 * 通用工具函数
 */

/**
 * 格式化百分比（保留1位小数）
 */
export function formatPercent(value: number, decimals: number = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * 格式化大数字（如 1000 → 1k, 10000 → 1w）
 */
export function formatNumber(num: number): string {
  if (num >= 10000) {
    return `${(num / 10000).toFixed(1)}w`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}k`;
  }
  return String(num);
}

/**
 * 格式化环比变化值
 */
export function formatChange(value: number): { text: string; isPositive: boolean; isNegative: boolean } {
  const isPositive = value > 0;
  const isNegative = value < 0;
  const sign = isPositive ? '+' : '';
  return {
    text: `${sign}${(value * 100).toFixed(1)}%`,
    isPositive,
    isNegative,
  };
}

/**
 * 格式化日期
 */
export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

/**
 * 格式化完整日期
 */
export function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * 严重程度对应的颜色
 */
export function severityColor(severity: 'low' | 'medium' | 'high'): string {
  switch (severity) {
    case 'high':
      return '#ef4444';
    case 'medium':
      return '#f59e0b';
    case 'low':
      return '#10b981';
  }
}

/**
 * 优先级对应的颜色
 */
export function priorityColor(priority: 'P0' | 'P1' | 'P2'): string {
  switch (priority) {
    case 'P0':
      return '#ef4444';
    case 'P1':
      return '#f59e0b';
    case 'P2':
      return '#6366f1';
  }
}

/**
 * 延迟工具函数
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 深拷贝
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

/**
 * 截断文本
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}
