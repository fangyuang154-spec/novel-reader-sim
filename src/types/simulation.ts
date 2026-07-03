import type { NovelInput } from './novel';
import type { PersonaProfiles, PlatformType } from './persona';

/** 模拟模式 */
export type SimulationMode = 'C' | 'B' | 'A';

/** 模拟配置 */
export interface SimulationConfig {
  /** 模拟模式 */
  mode: SimulationMode;
  /** A 模式精度：画像数量 */
  precision: number;
  /** 作品输入数据 */
  novelInput: NovelInput;
  /** 目标平台（默认番茄） */
  platform: PlatformType;
}

/** 模拟状态 */
export type SimulationStatus =
  | 'idle'
  | 'analyzing'
  | 'simulating'
  | 'generating_report'
  | 'completed'
  | 'error';

/** 模拟进度 */
export interface SimulationProgress {
  /** 当前状态 */
  status: SimulationStatus;
  /** 当前阶段描述 */
  stage: string;
  /** 进度百分比 (0-100) */
  percentage: number;
  /** 详细消息 */
  message: string;
}

/** 流量来源分布（动态渠道名） */
export interface TrafficDistribution {
  [channel: string]: number;
}

/** 单章指标 */
export interface ChapterMetric {
  /** 章节序号 */
  chapterIndex: number;
  /** 章节标题 */
  title: string;
  /** 阅读人数 */
  readers: number;
  /** 读完率 (0-1) */
  completionRate: number;
  /** 加入书架数 */
  addToBookshelf: number;
  /** 评论数 */
  comments: number;
  /** 段评次数 */
  paragraphComments: number;
  /** 催更数 */
  reminders: number;
}

/** 趋势数据点 */
export interface TrendDataPoint {
  /** 日期 */
  date: string;
  /** 阅读人数 */
  readers: number;
  /** 加入书架数 */
  addToBookshelf: number;
  /** 评论数 */
  comments: number;
  /** 催更数 */
  reminders: number;
  /** 读完率 (%) */
  completionRate: number;
}

/** 平台特有指标 */
export interface PlatformMetrics {
  /** 预估订阅转化率 (0-1) — 起点核心 */
  estimatedSubscriptionRate: number;
  /** 预估广告收益指数 — 番茄核心 */
  estimatedAdRevenueIndex: number;
  /** 推荐触发概率 — 模拟平台推流 */
  recommendationBoostProbability: number;
  /** 留存质量评分 */
  retentionQualityScore: number;
}

/** 模拟结果 */
export interface SimulationResult {
  /** 目标平台 */
  platform: PlatformType;
  /** 总阅读人数（独立读者） */
  totalReaders: number;
  /** 总体读完率 (0-1) */
  overallCompletionRate: number;
  /** 加入书架率 (0-1) */
  addToBookshelfRate: number;
  /** 催更率 (0-1) */
  reminderRate: number;
  /** 评论率 (0-1) */
  commentRate: number;
  /** 流量来源分布 */
  trafficDistribution: TrafficDistribution;
  /** 平台特有指标 */
  platformMetrics: PlatformMetrics;
  /** 章节留存曲线 */
  chapterRetention: ChapterMetric[];
  /** 7日趋势 */
  trend7Days: TrendDataPoint[];
  /** 14日趋势 */
  trend14Days: TrendDataPoint[];
  /** 30日趋势 */
  trend30Days: TrendDataPoint[];
  /** 环比变化 */
  periodComparison: PeriodComparison;
  /** 使用的读者画像 */
  personaProfiles: PersonaProfiles;
  /** 模拟模式 */
  mode: SimulationMode;
  /** 生成时间 */
  generatedAt: string;
}

/** 环比变化 */
export interface PeriodComparison {
  /** 阅读人数变化率 */
  readersChange: number;
  /** 读完率变化 */
  completionChange: number;
  /** 书架率变化 */
  bookshelfChange: number;
  /** 催更率变化 */
  reminderChange: number;
  /** 评论率变化 */
  commentChange: number;
}

/** 模拟结果历史记录 */
export interface SimulationHistory {
  /** 历史记录 ID */
  id: string;
  /** 作品名称 */
  novelTitle: string;
  /** 模拟模式 */
  mode: SimulationMode;
  /** 目标平台 */
  platform: PlatformType;
  /** 结果 */
  result: SimulationResult;
  /** 创建时间 */
  createdAt: string;
}

/** A 模式精度选项 */
export const A_MODE_PRECISION_OPTIONS = [30, 100, 300, 1000] as const;
