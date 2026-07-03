/**
 * 模拟统计引擎
 * 负责基于原始行为数据计算各项统计指标
 * 不依赖 AI，纯数学/统计算法
 */

import type {
  SimulationResult,
  ChapterMetric,
  TrendDataPoint,
  TrafficDistribution,
  PeriodComparison,
  SimulationMode,
  PlatformMetrics,
} from '../types/simulation';
import type { NovelInput } from '../types/novel';
import type { PersonaProfiles, PlatformType } from '../types/persona';
import { platformEngine } from './PlatformEngine';

/** 单条行为记录 */
export interface BehaviorRecord {
  /** 读者 ID */
  readerId: string;
  /** 读者类型 */
  readerType: string;
  /** 流量来源 */
  trafficSource: string;
  /** 是否读到该章节（从1开始） */
  chapterReached: number[];
  /** 是否加入书架 */
  addedToBookshelf: boolean;
  /** 是否催更 */
  sentReminder: boolean;
  /** 评论章节列表 */
  commentsOnChapters: number[];
  /** 段评章节列表 */
  paragraphCommentsOnChapters: number[];
}

export class SimulationEngine {
  /**
   * 基于行为记录计算完整的模拟结果
   */
  calculate(
    records: BehaviorRecord[],
    novelInput: NovelInput,
    personaProfiles: PersonaProfiles,
    mode: SimulationMode,
    platform: PlatformType
  ): SimulationResult {
    const totalChapters = novelInput.outline.length;

    // 计算每章指标
    const chapterMetrics = this.calculateChapterMetrics(records, totalChapters, novelInput);

    // 计算总体指标
    const totalReaders = records.length;
    const overallCompletionRate =
      totalReaders > 0
        ? records.filter((r) => r.chapterReached.includes(totalChapters)).length / totalReaders
        : 0;

    const addedToBookshelf = records.filter((r) => r.addedToBookshelf).length;
    const sentReminder = records.filter((r) => r.sentReminder).length;
    const madeComment = records.filter((r) => r.commentsOnChapters.length > 0).length;

    const bookshelfRate = totalReaders > 0 ? addedToBookshelf / totalReaders : 0;
    const followRate = totalReaders > 0
      ? records.filter((r) => r.chapterReached.length >= 3).length / totalReaders
      : 0;

    // 流量分布
    const trafficDistribution = this.calculateTrafficDistribution(records);

    // 平台特有指标
    const platformMetrics = platformEngine.calculatePlatformMetrics(
      {
        completionRate: overallCompletionRate,
        followRate,
        bookshelfRate,
        totalReaders,
        personaProfiles: personaProfiles as unknown as Record<string, { definition: { preferences: import('../types/persona').PersonaPreferences } }>,
      },
      platform
    );

    // 趋势数据
    const trend7Days = this.generateTrendData(records, 7, totalChapters);
    const trend14Days = this.generateTrendData(records, 14, totalChapters);
    const trend30Days = this.generateTrendData(records, 30, totalChapters);

    // 环比
    const periodComparison = this.calculatePeriodComparison(trend7Days, trend14Days);

    return {
      platform,
      totalReaders,
      overallCompletionRate,
      addToBookshelfRate: bookshelfRate,
      reminderRate: totalReaders > 0 ? sentReminder / totalReaders : 0,
      commentRate: totalReaders > 0 ? madeComment / totalReaders : 0,
      trafficDistribution,
      platformMetrics,
      chapterRetention: chapterMetrics,
      trend7Days,
      trend14Days,
      trend30Days,
      periodComparison,
      personaProfiles,
      mode,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * 计算每章指标
   */
  private calculateChapterMetrics(
    records: BehaviorRecord[],
    totalChapters: number,
    novelInput: NovelInput
  ): ChapterMetric[] {
    const metrics: ChapterMetric[] = [];

    for (let i = 1; i <= totalChapters; i++) {
      const readersAtChapter = records.filter((r) =>
        r.chapterReached.includes(i)
      ).length;
      const readersAtPrevChapter =
        i === 1
          ? records.length
          : records.filter((r) => r.chapterReached.includes(i - 1)).length;

      const completionRate =
        readersAtPrevChapter > 0 ? readersAtChapter / readersAtPrevChapter : 0;

      const outlineItem = novelInput.outline[i - 1];

      metrics.push({
        chapterIndex: i,
        title: outlineItem?.title ?? `第${i}章`,
        readers: readersAtChapter,
        completionRate,
        addToBookshelf: records.filter(
          (r) => r.chapterReached.includes(i) && r.addedToBookshelf && r.chapterReached.indexOf(i) === r.chapterReached.length - 1
        ).length,
        comments: records.filter((r) =>
          r.commentsOnChapters.includes(i)
        ).length,
        paragraphComments: records.filter((r) =>
          r.paragraphCommentsOnChapters.includes(i)
        ).length,
        reminders: records.filter(
          (r) => r.chapterReached.includes(i) && r.sentReminder
        ).length,
      });
    }

    return metrics;
  }

  /**
   * 计算流量来源分布（按渠道聚合）
   */
  private calculateTrafficDistribution(
    records: BehaviorRecord[]
  ): TrafficDistribution {
    const total = records.length || 1;
    const distribution: Record<string, number> = {};

    for (const record of records) {
      distribution[record.trafficSource] = (distribution[record.trafficSource] ?? 0) + 1;
    }

    // 归一化为百分比
    for (const key of Object.keys(distribution)) {
      distribution[key] = Math.round((distribution[key] / total) * 100);
    }

    return distribution;
  }

  /**
   * 生成趋势数据
   */
  private generateTrendData(
    _records: BehaviorRecord[],
    days: number,
    totalChapters: number
  ): TrendDataPoint[] {
    const points: TrendDataPoint[] = [];
    const now = new Date();
    const baseReaders = _records.length;

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);

      const dayIndex = days - 1 - i;
      const growthFactor = 0.3 + 0.7 * (dayIndex / Math.max(days - 1, 1));
      const readers = Math.round(baseReaders * growthFactor);

      const completionFactor = 0.6 + 0.4 * (dayIndex / Math.max(days - 1, 1));
      const completionRate = Math.round(completionFactor * 100);

      points.push({
        date: date.toISOString().slice(0, 10),
        readers,
        addToBookshelf: Math.round(readers * 0.35),
        comments: Math.round(readers * 0.05),
        reminders: Math.round(readers * 0.08),
        completionRate: Math.min(completionRate, 100),
      });
    }

    return points;
  }

  /**
   * 计算环比变化
   */
  private calculatePeriodComparison(
    recentData: TrendDataPoint[],
    previousData: TrendDataPoint[]
  ): PeriodComparison {
    const avg = (data: TrendDataPoint[], field: keyof TrendDataPoint): number => {
      if (data.length === 0) return 0;
      const sum = data.reduce((acc, d) => {
        const val = d[field];
        return acc + (typeof val === 'number' ? val : 0);
      }, 0);
      return sum / data.length;
    };

    const recentAvg = (field: keyof TrendDataPoint): number => avg(recentData, field);
    const prevAvg = (field: keyof TrendDataPoint): number => avg(previousData, field);

    const calcChange = (recent: number, prev: number): number => {
      if (prev === 0) return recent > 0 ? 1 : 0;
      return (recent - prev) / prev;
    };

    return {
      readersChange: calcChange(recentAvg('readers'), prevAvg('readers')),
      completionChange: calcChange(recentAvg('completionRate'), prevAvg('completionRate')),
      bookshelfChange: calcChange(recentAvg('addToBookshelf'), prevAvg('addToBookshelf')),
      reminderChange: calcChange(recentAvg('reminders'), prevAvg('reminders')),
      commentChange: calcChange(recentAvg('comments'), prevAvg('comments')),
    };
  }
}
