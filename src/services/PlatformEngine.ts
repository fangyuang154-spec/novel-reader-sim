/**
 * 平台推流引擎
 * 负责平台特定的流量分配、人格占比、偏好修正和推荐触发逻辑
 */

import type {
  PlatformType,
  PersonaType,
  PersonaPreferences,
  PlatformModifier,
  PlatformTrafficConfig,
} from '../types/persona';
import {
  PLATFORM_MODIFIERS,
  PLATFORM_TRAFFIC_CONFIGS,
  PERSONA_DEFINITIONS,
  applyPlatformModifier,
} from '../types/persona';
import type { TrafficDistribution } from '../types/simulation';

/** 留存衰减参数 */
export interface RetentionDecayParams {
  /** 基础衰减系数（每章） */
  baseDecayRate: number;
  /** 前 3 章额外加速衰减 */
  earlyBoostDecay: number;
  /** 中段稳定系数 */
  midStabilityFactor: number;
  /** 后段疲劳系数 */
  lateFatigueFactor: number;
}

/** 推荐触发条件 */
export interface RecommendationConditions {
  /** 完读率阈值 */
  completionRateThreshold: number;
  /** 追读率阈值 */
  followRateThreshold: number;
  /** 书架转化率阈值 */
  bookshelfRateThreshold: number;
  /** 触发后的流量加成系数 */
  boostMultiplier: number;
}

export class PlatformEngine {
  /**
   * 获取平台流量来源分布
   */
  getTrafficDistribution(platform: PlatformType): TrafficDistribution {
    return { ...PLATFORM_TRAFFIC_CONFIGS[platform].distribution };
  }

  /**
   * 获取平台流量渠道标签
   */
  getChannelLabels(platform: PlatformType): Record<string, string> {
    return { ...PLATFORM_TRAFFIC_CONFIGS[platform].channelLabels };
  }

  /**
   * 获取平台配置
   */
  getPlatformConfig(platform: PlatformType): PlatformTrafficConfig {
    return PLATFORM_TRAFFIC_CONFIGS[platform];
  }

  /**
   * 获取平台下各人格类型的流量占比
   */
  getPersonaDistribution(platform: PlatformType): Record<PersonaType, number> {
    const modifiers = PLATFORM_MODIFIERS[platform];
    const dist: Record<string, number> = {};
    for (const [type, mod] of Object.entries(modifiers)) {
      dist[type] = mod.trafficShare;
    }
    return dist as Record<PersonaType, number>;
  }

  /**
   * 获取平台下某人格的修正后偏好权重
   */
  getModifiedPreferences(
    personaType: PersonaType,
    platform: PlatformType
  ): PersonaPreferences {
    const base = PERSONA_DEFINITIONS[personaType].preferences;
    const modifier = PLATFORM_MODIFIERS[platform][personaType];
    return applyPlatformModifier(base, modifier);
  }

  /**
   * 获取平台修正器
   */
  getModifier(platform: PlatformType, personaType: PersonaType): PlatformModifier {
    return PLATFORM_MODIFIERS[platform][personaType];
  }

  /**
   * 获取平台留存衰减参数
   */
  getRetentionDecayParams(platform: PlatformType): RetentionDecayParams {
    switch (platform) {
      case 'fanqie':
        return {
          baseDecayRate: 0.018,
          earlyBoostDecay: 0.06, // 前3章流失极快
          midStabilityFactor: 0.85,
          lateFatigueFactor: 0.012,
        };
      case 'qidian':
        return {
          baseDecayRate: 0.012,
          earlyBoostDecay: 0.04, // 前3章筛选严格但之后稳定
          midStabilityFactor: 0.92,
          lateFatigueFactor: 0.01,
        };
      case 'qqread':
        return {
          baseDecayRate: 0.015,
          earlyBoostDecay: 0.05,
          midStabilityFactor: 0.88,
          lateFatigueFactor: 0.011,
        };
    }
  }

  /**
   * 获取平台推荐触发条件
   */
  getRecommendationConditions(platform: PlatformType): RecommendationConditions {
    switch (platform) {
      case 'fanqie':
        return {
          completionRateThreshold: 0.35,
          followRateThreshold: 0.25,
          bookshelfRateThreshold: 0.08,
          boostMultiplier: 1.5,
        };
      case 'qidian':
        return {
          completionRateThreshold: 0.3,
          followRateThreshold: 0.3,
          bookshelfRateThreshold: 0.1,
          boostMultiplier: 1.3,
        };
      case 'qqread':
        return {
          completionRateThreshold: 0.32,
          followRateThreshold: 0.28,
          bookshelfRateThreshold: 0.09,
          boostMultiplier: 1.4,
        };
    }
  }

  /**
   * 判断是否触发平台推荐（模拟推流逻辑）
   */
  shouldBoostRecommendation(
    metrics: {
      completionRate: number;
      followRate: number;
      bookshelfRate: number;
    },
    platform: PlatformType
  ): { boosted: boolean; multiplier: number; reason: string } {
    const conditions = this.getRecommendationConditions(platform);

    const checks = [
      {
        pass: metrics.completionRate >= conditions.completionRateThreshold,
        label: `完读率 ${(metrics.completionRate * 100).toFixed(1)}% ≥ ${(conditions.completionRateThreshold * 100).toFixed(0)}%`,
      },
      {
        pass: metrics.followRate >= conditions.followRateThreshold,
        label: `追读率 ${(metrics.followRate * 100).toFixed(1)}% ≥ ${(conditions.followRateThreshold * 100).toFixed(0)}%`,
      },
      {
        pass: metrics.bookshelfRate >= conditions.bookshelfRateThreshold,
        label: `书架率 ${(metrics.bookshelfRate * 100).toFixed(1)}% ≥ ${(conditions.bookshelfRateThreshold * 100).toFixed(0)}%`,
      },
    ];

    const passedChecks = checks.filter((c) => c.pass);

    if (passedChecks.length >= 2) {
      return {
        boosted: true,
        multiplier: conditions.boostMultiplier,
        reason: `满足${passedChecks.length}项条件：[${passedChecks.map((c) => c.label).join('；')}]`,
      };
    }

    return {
      boosted: false,
      multiplier: 1.0,
      reason: `仅满足${passedChecks.length}项条件（需≥2项），未触发推流`,
    };
  }

  /**
   * 计算平台特有指标
   */
  calculatePlatformMetrics(
    stats: {
      completionRate: number;
      followRate: number;
      bookshelfRate: number;
      totalReaders: number;
      personaProfiles: Record<string, { definition: { preferences: PersonaPreferences } }>;
    },
    platform: PlatformType
  ): {
    estimatedSubscriptionRate: number;
    estimatedAdRevenueIndex: number;
    recommendationBoostProbability: number;
    retentionQualityScore: number;
  } {
    // 计算付费意愿加权平均
    let totalPayWillingness = 0;
    let totalAdTolerance = 0;
    let totalSocialInfluence = 0;
    let personaCount = 0;

    for (const profile of Object.values(stats.personaProfiles)) {
      const prefs = profile.definition.preferences;
      totalPayWillingness += prefs.payWillingness;
      totalAdTolerance += prefs.adTolerance;
      totalSocialInfluence += prefs.socialInfluence;
      personaCount++;
    }

    const avgPayWillingness = personaCount > 0 ? totalPayWillingness / personaCount : 0;
    const avgAdTolerance = personaCount > 0 ? totalAdTolerance / personaCount : 0;
    const avgSocialInfluence = personaCount > 0 ? totalSocialInfluence / personaCount : 0;

    // 订阅转化率 = 追读率 × 付费意愿 × 平台系数
    const platformPayCoeff = platform === 'qidian' ? 1.2 : platform === 'qqread' ? 0.8 : 0.3;
    const estimatedSubscriptionRate =
      stats.followRate * avgPayWillingness * platformPayCoeff;

    // 广告收益指数 = 完读率 × 广告容忍度 × 总读者 × 平台系数
    const platformAdCoeff = platform === 'fanqie' ? 1.2 : platform === 'qqread' ? 0.8 : 0.3;
    const estimatedAdRevenueIndex =
      stats.completionRate * avgAdTolerance * Math.log10(stats.totalReaders + 1) * platformAdCoeff;

    // 推荐触发概率
    const boost = this.shouldBoostRecommendation(
      {
        completionRate: stats.completionRate,
        followRate: stats.followRate,
        bookshelfRate: stats.bookshelfRate,
      },
      platform
    );
    const recommendationBoostProbability = boost.boosted ? 0.7 + avgSocialInfluence * 0.3 : 0.2;

    // 留存质量评分
    const retentionQualityScore =
      stats.completionRate * 0.4 +
      stats.followRate * 0.35 +
      stats.bookshelfRate * 0.25;

    return {
      estimatedSubscriptionRate: Math.round(estimatedSubscriptionRate * 10000) / 10000,
      estimatedAdRevenueIndex: Math.round(estimatedAdRevenueIndex * 100) / 100,
      recommendationBoostProbability: Math.round(recommendationBoostProbability * 100) / 100,
      retentionQualityScore: Math.round(retentionQualityScore * 100) / 100,
    };
  }
}

/** 单例 */
export const platformEngine = new PlatformEngine();
