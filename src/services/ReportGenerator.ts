/**
 * 报告生成器
 * 调用 DeepSeek V4 Pro 生成综合分析报告（含平台上下文）
 */

import type { AIService } from './AIService';
import type {
  AIAnalysisReport,
  HighlightAnalysis,
  RiskAnalysis,
  ReaderSegmentation,
  RetentionInflection,
  OptimizationSuggestion,
} from '../types/report';
import type { SimulationResult } from '../types/simulation';
import type { PersonaProfiles } from '../types/persona';
import type { NovelInput } from '../types/novel';
import { PLATFORM_INFO } from '../types/persona';

export class ReportGenerator {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * 生成综合分析报告
   */
  async generate(
    simulationResult: SimulationResult,
    novelInput: NovelInput
  ): Promise<AIAnalysisReport> {
    const id = `report-${Date.now()}`;

    const platformInfo = PLATFORM_INFO[simulationResult.platform];
    const dataSummary = this.buildDataSummary(simulationResult, novelInput);

    const systemPrompt = `你是一位资深的网文数据分析和内容评估专家，拥有多年的网文行业经验。
你的任务是基于模拟数据对一部网文作品在**${platformInfo.fullName}**平台的表现进行全面的综合分析。

你了解${platformInfo.fullName}的平台特点：${platformInfo.description}

请严格按照以下 JSON 格式输出（不要包含 markdown 代码块标记）：

{
  "highlights": {
    "summary": "亮点总体描述（50-100字）",
    "items": [
      {"title": "亮点1", "description": "详细描述", "score": 8.5}
    ]
  },
  "risks": {
    "summary": "风险总体描述（50-100字）",
    "items": [
      {"title": "风险1", "description": "详细描述", "severity": "high/medium/low", "mitigation": "缓解建议"}
    ]
  },
  "readerSegmentation": [
    {"readerType": "读者类型名称", "percentage": 0.5, "characteristics": "特征", "retentionRate": 0.6, "insight": "洞察"}
  ],
  "retentionInflection": {
    "chapterIndex": 5,
    "chapterTitle": "章节名",
    "description": "拐点描述",
    "beforeRetention": 0.8,
    "afterRetention": 0.5,
    "causeAnalysis": "原因分析"
  },
  "optimizationSuggestions": [
    {"priority": "P0/P1/P2", "title": "建议标题", "description": "详细描述", "expectedEffect": "预期效果", "targetChapters": "1-10"}
  ]
}`;

    const userMessage = `请对以下网文作品在**${platformInfo.fullName}**平台的表现进行综合分析：

## 目标平台
- 平台：${platformInfo.fullName}（${platformInfo.description}）
- 平台核心指标：${simulationResult.platform === 'fanqie' ? '完读率、追读率、广告收益' : simulationResult.platform === 'qidian' ? '首订、均订、追读率、月票' : '追读率、阅读时长、完读率'}

## 作品信息
- 书名：${novelInput.basicInfo.title}
- 作者：${novelInput.basicInfo.author}
- 类型：${novelInput.basicInfo.genre}
- 目标读者：${novelInput.basicInfo.targetAudience}
- 字数：${novelInput.basicInfo.wordCount}万字
- 状态：${novelInput.basicInfo.serialStatus}
- 总章数：${novelInput.outline.length}

## 模拟数据摘要
${dataSummary}

## 分析要求
1. 亮点分析：从数据中提取作品的突出表现，结合${platformInfo.fullName}平台特点
2. 风险点分析：识别留存下降、读者流失的关键问题
3. 读者分层：分析8种不同类型读者在${platformInfo.fullName}平台上的行为差异
4. 留存拐点：找出留存率发生显著变化的章节及其原因
5. 优化建议：给出针对${platformInfo.fullName}平台的具体可行改进方案，按优先级排序

请严格输出 JSON 格式结果。`;

    try {
      const result = await this.aiService.chatCompletion({
        systemPrompt,
        userMessage,
        temperature: 0.5,
        maxTokens: 3000,
      });

      const parsed = this.parseReportResult(result.content);

      return {
        id,
        novelTitle: novelInput.basicInfo.title,
        ...parsed,
        personaProfiles: simulationResult.personaProfiles,
        generatedAt: new Date().toISOString(),
        rawResponse: result.content,
      };
    } catch (error) {
      console.warn('Report generation failed, using fallback:', error);
      return this.generateFallbackReport(id, simulationResult, novelInput);
    }
  }

  /**
   * 构建数据摘要（含平台指标）
   */
  private buildDataSummary(
    result: SimulationResult,
    novelInput: NovelInput
  ): string {
    const platformInfo = PLATFORM_INFO[result.platform];
    const retention = result.chapterRetention
      .map((m) => `  第${m.chapterIndex}章《${m.title}》：${m.readers}人阅读，留存率${(m.completionRate * 100).toFixed(1)}%`)
      .join('\n');

    const traffic = Object.entries(result.trafficDistribution)
      .map(([k, v]) => `${k}: ${v}%`)
      .join(' / ');

    const lastTrend = result.trend7Days[result.trend7Days.length - 1];
    const pm = result.platformMetrics;

    return `目标平台：${platformInfo.fullName}
总阅读人数：${result.totalReaders}
整体读完率：${(result.overallCompletionRate * 100).toFixed(1)}%
加入书架率：${(result.addToBookshelfRate * 100).toFixed(1)}%
催更率：${(result.reminderRate * 100).toFixed(1)}%
评论率：${(result.commentRate * 100).toFixed(1)}%

平台特有指标：
  预估订阅转化率：${(pm.estimatedSubscriptionRate * 100).toFixed(1)}%
  预估广告收益指数：${pm.estimatedAdRevenueIndex}
  推荐触发概率：${(pm.recommendationBoostProbability * 100).toFixed(0)}%
  留存质量评分：${(pm.retentionQualityScore * 100).toFixed(0)}%

流量来源分布：${traffic}

章节留存曲线：
${retention}

最新7日趋势（最新日）：
  阅读人数：${lastTrend?.readers ?? 0}
  书架数：${lastTrend?.addToBookshelf ?? 0}
  评论数：${lastTrend?.comments ?? 0}
  催更数：${lastTrend?.reminders ?? 0}
  读完率：${lastTrend?.completionRate ?? 0}%

环比变化：
  阅读人数：${((result.periodComparison.readersChange ?? 0) * 100).toFixed(1)}%
  读完率：${((result.periodComparison.completionChange ?? 0) * 100).toFixed(1)}%`;
  }

  private parseReportResult(content: string): Omit<
    AIAnalysisReport,
    'id' | 'novelTitle' | 'personaProfiles' | 'generatedAt' | 'rawResponse'
  > {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed: Record<string, unknown> = JSON.parse(jsonMatch[0]);
        return {
          highlights: this.parseHighlights(parsed.highlights as Record<string, unknown> | undefined),
          risks: this.parseRisks(parsed.risks as Record<string, unknown> | undefined),
          readerSegmentation: this.parseSegmentation(
            parsed.readerSegmentation as Array<Record<string, unknown>> | undefined
          ),
          retentionInflection: this.parseInflection(
            parsed.retentionInflection as Record<string, unknown> | undefined
          ),
          optimizationSuggestions: this.parseSuggestions(
            parsed.optimizationSuggestions as Array<Record<string, unknown>> | undefined
          ),
        };
      }
    } catch {
      // Use fallback
    }
    return this.fallbackReportData();
  }

  private parseHighlights(raw?: Record<string, unknown>): HighlightAnalysis {
    if (!raw) return this.fallbackReportData().highlights;
    return {
      summary: String(raw.summary ?? '作品在多个维度表现良好'),
      items: Array.isArray(raw.items)
        ? raw.items.map((item: Record<string, unknown>) => ({
            title: String(item.title ?? ''),
            description: String(item.description ?? ''),
            score: Number(item.score ?? 7),
          }))
        : [],
    };
  }

  private parseRisks(raw?: Record<string, unknown>): RiskAnalysis {
    if (!raw) return this.fallbackReportData().risks;
    return {
      summary: String(raw.summary ?? '存在一些需要关注的风险点'),
      items: Array.isArray(raw.items)
        ? raw.items.map((item: Record<string, unknown>) => ({
            title: String(item.title ?? ''),
            description: String(item.description ?? ''),
            severity: (item.severity as 'low' | 'medium' | 'high') ?? 'medium',
            mitigation: String(item.mitigation ?? '建议进一步观察和优化'),
          }))
        : [],
    };
  }

  private parseSegmentation(raw?: Array<Record<string, unknown>>): ReaderSegmentation[] {
    if (!raw || !Array.isArray(raw)) return this.fallbackReportData().readerSegmentation;
    return raw.map((item: Record<string, unknown>) => ({
      readerType: String(item.readerType ?? ''),
      percentage: Number(item.percentage ?? 0),
      characteristics: String(item.characteristics ?? ''),
      retentionRate: Number(item.retentionRate ?? 0),
      insight: String(item.insight ?? ''),
    }));
  }

  private parseInflection(raw?: Record<string, unknown>): RetentionInflection {
    if (!raw) return this.fallbackReportData().retentionInflection;
    return {
      chapterIndex: Number(raw.chapterIndex ?? 5),
      chapterTitle: String(raw.chapterTitle ?? ''),
      description: String(raw.description ?? ''),
      beforeRetention: Number(raw.beforeRetention ?? 0.7),
      afterRetention: Number(raw.afterRetention ?? 0.5),
      causeAnalysis: String(raw.causeAnalysis ?? ''),
    };
  }

  private parseSuggestions(
    raw?: Array<Record<string, unknown>>
  ): OptimizationSuggestion[] {
    if (!raw || !Array.isArray(raw)) return this.fallbackReportData().optimizationSuggestions;
    return raw.map((item: Record<string, unknown>) => ({
      priority: (item.priority as 'P0' | 'P1' | 'P2') ?? 'P1',
      title: String(item.title ?? ''),
      description: String(item.description ?? ''),
      expectedEffect: String(item.expectedEffect ?? ''),
      targetChapters: String(item.targetChapters ?? ''),
    }));
  }

  private fallbackReportData(): Omit<
    AIAnalysisReport,
    'id' | 'novelTitle' | 'personaProfiles' | 'generatedAt' | 'rawResponse'
  > {
    return {
      highlights: {
        summary: '作品整体表现良好，在多个维度上展现出潜力。',
        items: [
          {
            title: '开篇吸引力强',
            description: '前3章留存率较高，说明开篇能够有效吸引读者。',
            score: 7.5,
          },
        ],
      },
      risks: {
        summary: '需要关注中后期留存下降的风险。',
        items: [
          {
            title: '中后期留存下降',
            description: '部分章节出现读者流失，需要关注内容节奏。',
            severity: 'medium',
            mitigation: '建议在关键章节增加爽点或悬念设置。',
          },
        ],
      },
      readerSegmentation: [
        {
          readerType: '小白读者',
          percentage: 0.28,
          characteristics: '偏好爽文节奏，广告容忍度高',
          retentionRate: 0.6,
          insight: '小白读者是主要流量来源，开篇质量对其留存影响最大',
        },
        {
          readerType: '老书虫',
          percentage: 0.06,
          characteristics: '关注文笔和逻辑，筛选严格，付费意愿高',
          retentionRate: 0.35,
          insight: '老书虫虽然占比不高，但反映作品深度水准',
        },
        {
          readerType: '追更党',
          percentage: 0.12,
          characteristics: '每日追更，粘性极高，催更活跃',
          retentionRate: 0.7,
          insight: '追更党是追读率核心贡献者，需保持更新节奏',
        },
        {
          readerType: '学生党',
          percentage: 0.2,
          characteristics: '受社交圈影响大，广告容忍度极高',
          retentionRate: 0.55,
          insight: '学生群体传播效应强，适合做免费推广',
        },
      ],
      retentionInflection: {
        chapterIndex: 5,
        chapterTitle: '',
        description: '第5章附近出现留存率明显下降',
        beforeRetention: 0.75,
        afterRetention: 0.5,
        causeAnalysis: '可能与剧情过渡、节奏放缓有关',
      },
      optimizationSuggestions: [
        {
          priority: 'P0',
          title: '强化开篇黄金三章',
          description: '确保前三章每章都有明确的爽点或悬念，提升初始留存。',
          expectedEffect: '预计可提升初始留存率10-15%',
          targetChapters: '1-3',
        },
        {
          priority: 'P1',
          title: '优化中段节奏',
          description: '在留存拐点附近增加情节起伏，避免连续平淡章节。',
          expectedEffect: '预计可减少中段流失20%',
          targetChapters: '5-10',
        },
      ],
    };
  }

  private generateFallbackReport(
    id: string,
    result: SimulationResult,
    novelInput: NovelInput
  ): AIAnalysisReport {
    return {
      id,
      novelTitle: novelInput.basicInfo.title,
      ...this.fallbackReportData(),
      personaProfiles: result.personaProfiles,
      generatedAt: new Date().toISOString(),
      rawResponse: 'Fallback report due to generation error.',
    };
  }
}
