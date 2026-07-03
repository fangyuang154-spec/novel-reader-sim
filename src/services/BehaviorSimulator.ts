/**
 * 行为模拟器
 * 负责基于读者画像和作品内容，模拟单个读者在阅读过程中的行为
 * 支持批量并发模拟（5并发池）
 */

import type { AIService } from './AIService';
import type { PersonaProfile } from '../types/persona';
import type { NovelInput } from '../types/novel';
import type { BehaviorRecord } from './SimulationEngine';
import { CONCURRENCY } from '../constants';

export class BehaviorSimulator {
  private aiService: AIService;
  private poolSize: number;

  constructor(
    aiService: AIService,
    poolSize: number = CONCURRENCY.behaviorPoolSize
  ) {
    this.aiService = aiService;
    this.poolSize = poolSize;
  }

  /**
   * 批量模拟读者行为
   * @param profiles 读者画像列表
   * @param novelInput 作品输入
   * @param onProgress 进度回调
   * @returns 行为记录列表
   */
  async simulateBatch(
    profiles: PersonaProfile[],
    novelInput: NovelInput,
    onProgress?: (current: number, total: number) => void
  ): Promise<BehaviorRecord[]> {
    const results: BehaviorRecord[] = [];
    const total = profiles.length;

    // 使用并发池控制并发数
    for (let i = 0; i < total; i += this.poolSize) {
      const batch = profiles.slice(i, i + this.poolSize);
      const batchResults = await Promise.allSettled(
        batch.map((profile, batchIdx) =>
          this.simulateSingle(profile, novelInput).then((record) => {
            if (onProgress) {
              onProgress(i + batchIdx + 1, total);
            }
            return record;
          })
        )
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          console.warn('Behavior simulation failed for a profile:', result.reason);
          // Generate a fallback record
          results.push(this.generateFallbackRecord(profiles[results.length], novelInput));
          if (onProgress) {
            onProgress(results.length, total);
          }
        }
      }

      // 批次间隔，避免触发频率限制
      if (i + this.poolSize < total) {
        await this.aiService.sleep(CONCURRENCY.requestInterval);
      }
    }

    return results;
  }

  /**
   * 模拟单个读者的行为
   */
  async simulateSingle(
    profile: PersonaProfile,
    novelInput: NovelInput
  ): Promise<BehaviorRecord> {
    const totalChapters = novelInput.outline.length;
    const chaptersSummary = novelInput.outline
      .map((o) => `第${o.chapterIndex}章：${o.summary}`)
      .join('\n');

    const systemPrompt = `你是一位网文读者行为模拟专家。请基于读者画像和作品大纲，模拟该读者的逐章阅读行为。

输出 JSON 格式（不要包含 markdown 标记）：
{
  "chaptersRead": [1,2,3,...],     // 阅读到的章节编号列表
  "addedToBookshelf": true/false,  // 是否加入书架
  "sentReminder": true/false,      // 是否催更
  "commentsOnChapters": [3, 8],    // 在哪些章节发了评论
  "paragraphCommentsOnChapters": [1, 2, 5], // 在哪些章有段评
  "dropReason": "原因（如果弃书）"   // 如果读完全书则为空
}

读者画像特征：
- 基线留存率：${profile.definition.preferences.baseRetention}
- 弃书阈值（连续不满意章数）：${profile.definition.preferences.dropThreshold}
- 爽点敏感度：${profile.definition.preferences.excitementSensitivity}
- 节奏要求：${profile.definition.preferences.pacingRequirement}
- 文笔要求：${profile.definition.preferences.writingQualityRequirement}
- 逻辑要求：${profile.definition.preferences.logicRequirement}`;

    const userMessage = `请模拟一位"${profile.definition.name}"（${profile.definition.description}）的阅读行为。

【作品】
书名：${novelInput.basicInfo.title}
类型：${novelInput.basicInfo.genre}
总章数：${totalChapters}

【大纲】
${chaptersSummary}

【AI 对该读者的分析】
阅读偏好：${profile.readingPreferenceSummary}
预期行为：${profile.expectedBehavior}
关注点：${profile.keyConcerns.join('、')}

请严格按照读者画像特征模拟其逐章阅读行为，输出 JSON。`;

    try {
      const result = await this.aiService.chatCompletion({
        systemPrompt,
        userMessage,
        temperature: 0.5,
        maxTokens: 500,
      });

      return this.parseBehaviorResult(result.content, profile, novelInput);
    } catch (error) {
      console.warn(`Failed to simulate behavior for ${profile.definition.name}:`, error);
      return this.generateFallbackRecord(profile, novelInput);
    }
  }

  /**
   * 解析行为模拟结果
   */
  private parseBehaviorResult(
    content: string,
    profile: PersonaProfile,
    novelInput: NovelInput
  ): BehaviorRecord {
    const totalChapters = novelInput.outline.length;

    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed: Record<string, unknown> = JSON.parse(jsonMatch[0]);

        const chaptersRead: number[] = Array.isArray(parsed.chaptersRead)
          ? (parsed.chaptersRead as number[]).filter(
              (n: number) => typeof n === 'number' && n > 0 && n <= totalChapters
            )
          : Array.from({ length: totalChapters }, (_, i) => i + 1);

        return {
          readerId: profile.id,
          readerType: profile.definition.type,
          trafficSource: profile.definition.trafficSource,
          chapterReached: chaptersRead,
          addedToBookshelf: Boolean(parsed.addedToBookshelf),
          sentReminder: Boolean(parsed.sentReminder),
          commentsOnChapters: Array.isArray(parsed.commentsOnChapters)
            ? (parsed.commentsOnChapters as number[]).filter(
                (n: number) => typeof n === 'number'
              )
            : [],
          paragraphCommentsOnChapters: Array.isArray(
            parsed.paragraphCommentsOnChapters
          )
            ? (parsed.paragraphCommentsOnChapters as number[]).filter(
                (n: number) => typeof n === 'number'
              )
            : [],
        };
      }
    } catch {
      // fallback
    }

    return this.generateFallbackRecord(profile, novelInput);
  }

  /**
   * 生成 Fallback 行为记录（基于统计概率的模拟）
   */
  private generateFallbackRecord(
    profile: PersonaProfile,
    novelInput: NovelInput
  ): BehaviorRecord {
    const totalChapters = novelInput.outline.length;
    const prefs = profile.definition.preferences;
    const chaptersReached: number[] = [];

    // 基于留存率模拟逐章阅读
    let currentRetention = prefs.baseRetention;
    const dropDecay = 0.02 + (1 - prefs.baseRetention) * 0.05;

    for (let ch = 1; ch <= totalChapters; ch++) {
      chaptersReached.push(ch);

      // 每章有一定概率弃书
      currentRetention -= dropDecay;
      const dropProbability = 1 - currentRetention;

      if (Math.random() < dropProbability) {
        break;
      }

      // 每章后留存率小幅波动
      currentRetention += (Math.random() - 0.5) * 0.03;
      currentRetention = Math.max(0.05, Math.min(1, currentRetention));
    }

    // 加入书架：达到一定阅读深度的读者更可能加入书架
    const progress = chaptersReached.length / totalChapters;
    const bookshelfProb = prefs.baseRetention * 0.5 * progress;

    // 催更：读到最新章节的读者
    const reminderProb =
      chaptersReached.length >= totalChapters ? prefs.baseRetention * 0.3 : 0;

    // 评论：老书虫更倾向评论
    const commentProb = prefs.writeQualityRequirement * 0.15;

    // 随机生成评论章节
    const commentsOnChapters: number[] = [];
    if (Math.random() < commentProb) {
      const commentCount = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < commentCount; i++) {
        const ch = Math.floor(Math.random() * chaptersReached.length) + 1;
        if (!commentsOnChapters.includes(ch)) {
          commentsOnChapters.push(ch);
        }
      }
    }

    // 段评（比评论更常见）
    const paraCommentProb = prefs.excitementSensitivity * 0.3;
    const paragraphCommentsOnChapters: number[] = [];
    if (Math.random() < paraCommentProb) {
      const count = Math.floor(Math.random() * 5) + 1;
      for (let i = 0; i < count; i++) {
        const ch = Math.floor(Math.random() * chaptersReached.length) + 1;
        if (!paragraphCommentsOnChapters.includes(ch)) {
          paragraphCommentsOnChapters.push(ch);
        }
      }
    }

    return {
      readerId: profile.id,
      readerType: profile.definition.type,
      trafficSource: profile.definition.trafficSource,
      chapterReached: chaptersReached,
      addedToBookshelf: Math.random() < bookshelfProb,
      sentReminder: Math.random() < reminderProb,
      commentsOnChapters,
      paragraphCommentsOnChapters,
    };
  }
}
