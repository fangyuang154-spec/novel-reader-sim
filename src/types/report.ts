import type { PersonaProfiles } from './persona';

/** DeepSeek V4 Pro 综合分析报告 */
export interface AIAnalysisReport {
  /** 报告 ID */
  id: string;
  /** 作品名称 */
  novelTitle: string;
  /** 亮点分析 */
  highlights: HighlightAnalysis;
  /** 风险点分析 */
  risks: RiskAnalysis;
  /** 读者分层分析 */
  readerSegmentation: ReaderSegmentation[];
  /** 留存拐点分析 */
  retentionInflection: RetentionInflection;
  /** 优化建议 */
  optimizationSuggestions: OptimizationSuggestion[];
  /** 读者画像 */
  personaProfiles: PersonaProfiles;
  /** 生成时间 */
  generatedAt: string;
  /** 原始 AI 响应 */
  rawResponse: string;
}

/** 亮点分析 */
export interface HighlightAnalysis {
  /** 概述 */
  summary: string;
  /** 亮点列表 */
  items: HighlightItem[];
}

export interface HighlightItem {
  /** 亮点标题 */
  title: string;
  /** 详细描述 */
  description: string;
  /** 评分 (0-10) */
  score: number;
}

/** 风险点分析 */
export interface RiskAnalysis {
  /** 概述 */
  summary: string;
  /** 风险列表 */
  items: RiskItem[];
}

export interface RiskItem {
  /** 风险标题 */
  title: string;
  /** 详细描述 */
  description: string;
  /** 严重程度 */
  severity: 'low' | 'medium' | 'high';
  /** 建议缓解措施 */
  mitigation: string;
}

/** 读者分层 */
export interface ReaderSegmentation {
  /** 读者类型名称 */
  readerType: string;
  /** 占比 (0-1) */
  percentage: number;
  /** 行为特征 */
  characteristics: string;
  /** 留存率 (0-1) */
  retentionRate: number;
  /** 关键洞察 */
  insight: string;
}

/** 留存拐点 */
export interface RetentionInflection {
  /** 拐点章节序号 */
  chapterIndex: number;
  /** 拐点章节标题 */
  chapterTitle: string;
  /** 拐点描述 */
  description: string;
  /** 拐点前留存率 */
  beforeRetention: number;
  /** 拐点后留存率 */
  afterRetention: number;
  /** 原因分析 */
  causeAnalysis: string;
}

/** 优化建议 */
export interface OptimizationSuggestion {
  /** 优先级 */
  priority: 'P0' | 'P1' | 'P2';
  /** 建议标题 */
  title: string;
  /** 详细描述 */
  description: string;
  /** 预期效果 */
  expectedEffect: string;
  /** 适用章节范围 */
  targetChapters: string;
}
