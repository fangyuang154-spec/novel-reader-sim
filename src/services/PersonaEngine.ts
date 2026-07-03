/**
 * 画像引擎
 * 负责生成 8 种 AI 读者画像（含平台参数）
 */

import type { AIService } from './AIService';
import type {
  PersonaType,
  PersonaProfile,
  PersonaProfiles,
  PersonaDefinition,
  PlatformType,
  PersonaPreferences,
} from '../types/persona';
import { PERSONA_DEFINITIONS, PLATFORM_MODIFIERS, applyPlatformModifier } from '../types/persona';
import type { NovelInput } from '../types/novel';

/** 所有 8 种人格类型 */
const ALL_PERSONA_TYPES: PersonaType[] = [
  'xiaobai',
  'laoshuchong',
  'zhuigeng',
  'yangshu',
  'offworker',
  'student',
  'datafreak',
  'editor',
] as const;

/** 画像分析结果（AI 返回的原始数据） */
interface PersonaAnalysisResult {
  readingPreferenceSummary: string;
  expectedBehavior: string;
  keyConcerns: string[];
}

export class PersonaEngine {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * 生成 8 种 AI 读者画像分析（含平台修正）
   * 8 次 AI 并发调用
   */
  async generatePersonaProfiles(
    novelInput: NovelInput,
    platform: PlatformType
  ): Promise<PersonaProfiles> {
    const results = await Promise.all(
      ALL_PERSONA_TYPES.map((type) =>
        this.generateSingleProfile(type, novelInput, platform)
      )
    );

    return {
      xiaobai: results[0],
      laoshuchong: results[1],
      zhuigeng: results[2],
      yangshu: results[3],
      offworker: results[4],
      student: results[5],
      datafreak: results[6],
      editor: results[7],
    };
  }

  /**
   * 生成单个读者画像（含平台修正权重）
   */
  private async generateSingleProfile(
    type: PersonaType,
    novelInput: NovelInput,
    platform: PlatformType
  ): Promise<PersonaProfile> {
    const def = PERSONA_DEFINITIONS[type];
    const id = `persona-${type}-${Date.now()}`;

    // 应用平台修正
    const modifier = PLATFORM_MODIFIERS[platform][type];
    const modifiedPrefs = applyPlatformModifier(def.preferences, modifier);

    const definition: PersonaDefinition = {
      ...def,
      id,
      preferences: modifiedPrefs,
    };

    // 构建提示词
    const chaptersSummary = novelInput.chapters
      .map((ch) => `第${ch.chapterIndex}章《${ch.title}》：${ch.content.slice(0, 200)}...`)
      .join('\n');

    const outlineSummary = novelInput.outline
      .map((o) => `第${o.chapterIndex}章《${o.title}》：${o.summary}`)
      .join('\n');

    const systemPrompt = `你是一位专业的网文读者行为分析专家。请基于提供的作品信息，以"${def.name}"的视角进行分析。

你的角色是：${def.description}
你的行为模式包括：${def.behaviorPatterns.join('；')}

请输出 JSON 格式（不要包含 markdown 代码块标记）：
{
  "readingPreferenceSummary": "对该作品的阅读偏好总结（100-200字）",
  "expectedBehavior": "预期阅读行为描述（100-200字）",
  "keyConcerns": ["关注点1", "关注点2", "关注点3", "关注点4", "关注点5"]
}`;

    const userMessage = `请以"${def.name}"的视角分析以下网文作品：

【基本信息】
书名：${novelInput.basicInfo.title}
作者：${novelInput.basicInfo.author}
类型：${novelInput.basicInfo.genre}
目标读者：${novelInput.basicInfo.targetAudience}
字数：${novelInput.basicInfo.wordCount}万字
状态：${novelInput.basicInfo.serialStatus}

【章节大纲】
${outlineSummary}

【前三章正文摘要】
${chaptersSummary}

请基于以上信息，从"${def.name}"（${def.description}）的视角，分析预期的阅读行为和关注点。`;

    try {
      const result = await this.aiService.chatCompletion({
        systemPrompt,
        userMessage,
        temperature: 0.7,
        maxTokens: 1000,
      });

      const analysis = this.parsePersonaResult(result.content);

      return {
        id,
        definition,
        ...analysis,
        generatedAt: new Date().toISOString(),
        platform,
      };
    } catch (error) {
      console.warn(`Failed to generate persona for ${type}, using fallback:`, error);
      return this.createFallbackProfile(id, definition, platform);
    }
  }

  private parsePersonaResult(content: string): PersonaAnalysisResult {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed: Record<string, unknown> = JSON.parse(jsonMatch[0]);
        return {
          readingPreferenceSummary: String(
            parsed.readingPreferenceSummary ?? '根据作品内容分析，该读者群体表现出预期的阅读偏好。'
          ),
          expectedBehavior: String(
            parsed.expectedBehavior ?? '基于读者画像特征，预期行为符合该类型读者的典型模式。'
          ),
          keyConcerns: Array.isArray(parsed.keyConcerns)
            ? parsed.keyConcerns.map(String)
            : ['开篇吸引力', '剧情节奏', '人物塑造', '文笔质量', '爽点密度'],
        };
      }
    } catch {
      // Parse failure, use fallback
    }
    return this.fallbackAnalysis();
  }

  private fallbackAnalysis(): PersonaAnalysisResult {
    return {
      readingPreferenceSummary:
        '基于作品标签和内容特征，该读者群体的阅读偏好与作品定位基本匹配。',
      expectedBehavior:
        '预期读者会按照典型的阅读路径进行浏览，行为模式符合该读者类型的统计规律。',
      keyConcerns: ['开篇吸引力', '剧情节奏', '人物塑造', '文笔质量', '爽点密度'],
    };
  }

  private createFallbackProfile(
    id: string,
    definition: PersonaDefinition,
    platform: PlatformType
  ): PersonaProfile {
    return {
      id,
      definition,
      ...this.fallbackAnalysis(),
      generatedAt: new Date().toISOString(),
      platform,
    };
  }

  /**
   * 批量生成多个同类型画像变体（用于 B 模式和 A 模式）
   * 基于平台修正后的基础画像进行微调
   */
  generateVariantProfiles(
    baseProfile: PersonaProfile,
    count: number
  ): PersonaProfile[] {
    const variants: PersonaProfile[] = [];

    for (let i = 0; i < count; i++) {
      const variance = (Math.random() - 0.5) * 0.2;
      const variantDef: PersonaDefinition = {
        ...baseProfile.definition,
        id: `${baseProfile.definition.id}-v${i}`,
        preferences: {
          ...baseProfile.definition.preferences,
          excitementSensitivity: this.clamp(
            baseProfile.definition.preferences.excitementSensitivity + variance,
            0,
            1
          ),
          pacingRequirement: this.clamp(
            baseProfile.definition.preferences.pacingRequirement + variance,
            0,
            1
          ),
          baseRetention: this.clamp(
            baseProfile.definition.preferences.baseRetention + variance * 0.5,
            0,
            1
          ),
        },
      };

      variants.push({
        ...baseProfile,
        id: variantDef.id,
        definition: variantDef,
        generatedAt: new Date().toISOString(),
      });
    }

    return variants;
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
}
