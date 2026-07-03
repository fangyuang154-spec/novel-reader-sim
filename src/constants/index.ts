import type { PlatformType } from '../types/persona';

/** DeepSeek API 配置 */
export const DEEPSEEK_CONFIG = {
  apiKey: import.meta.env.VITE_AI_API_KEY || '',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-v4-pro',
  /** 请求超时时间 (ms) */
  timeout: 60000,
  /** 最大重试次数 */
  maxRetries: 3,
  /** 重试间隔基数 (ms) */
  retryBaseDelay: 1000,
} as const;

/** 阿里云 DashScope（百炼）API 配置 */
export const ALIYUN_CONFIG = {
  apiKey: import.meta.env.VITE_AI_API_KEY || '',
  baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  model: 'qwen-plus',
  timeout: 60000,
  maxRetries: 3,
  retryBaseDelay: 1000,
} as const;

/** 并发控制 */
export const CONCURRENCY = {
  /** BehaviorSimulator 并发数 */
  behaviorPoolSize: 5,
  /** 请求间隔 (ms) */
  requestInterval: 200,
} as const;

/** 模拟参数默认值 */
export const SIMULATION_DEFAULTS = {
  /** 默认模式 */
  defaultMode: 'C' as const,
  /** A 模式默认精度 */
  defaultPrecision: 100,
  /** C 模式虚拟数据量 */
  virtualDataCount: 1000,
  /** B 模式画像数量 */
  personaCountModeB: 40,
  /** 趋势天数 */
  trendDays7: 7,
  trendDays14: 14,
  trendDays30: 30,
  /** 默认平台 */
  defaultPlatform: 'fanqie' as PlatformType,
} as const;

/** 路由路径 */
export const ROUTES = {
  input: '/',
  live: '/live',
  dashboard: '/dashboard',
  report: '/report',
} as const;

/** 本地存储键 */
export const STORAGE_KEYS = {
  simulationHistory: 'novel-reader-sim-history',
  lastConfig: 'novel-reader-sim-last-config',
} as const;

/** 模式描述 */
export const MODE_DESCRIPTIONS: Record<string, { label: string; desc: string; apiCalls: string }> = {
  C: {
    label: 'C 模式 — 快速估算',
    desc: 'AI分析8次 → 1000条虚拟数据 → 1次报告，约9次API调用',
    apiCalls: '约9次',
  },
  B: {
    label: 'B 模式 — 中等精度',
    desc: 'AI分析8次 → 40个画像 → 40次模拟 → 外推1000 → 1次报告，约49次调用',
    apiCalls: '约49次',
  },
  A: {
    label: 'A 模式 — 高精度',
    desc: 'AI分析8次 → N个画像 → N次模拟 → 直接汇总 → 1次报告',
    apiCalls: '约8+N次',
  },
} as const;

/** 流量来源配色 */
export const TRAFFIC_COLORS: Record<string, string> = {
  recommendation: '#ef4444',
  ranking: '#f59e0b',
  bookstore: '#6366f1',
  search: '#10b981',
  bookshelf: '#8b5cf6',
  category: '#06b6d4',
  other: '#94a3b8',
} as const;

/** 图表通用配色 */
export const CHART_COLORS = {
  primary: '#6366f1',
  secondary: '#10b981',
  accent: '#f59e0b',
  danger: '#ef4444',
  muted: '#94a3b8',
  gradient: ['#6366f1', '#818cf8', '#a5b4fc'],
} as const;
