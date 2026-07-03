/**
 * 直播评论预生成器 v2 — 一对一映射版
 *
 * 核心逻辑：
 *   1. 每个虚拟读者载入一个独立人格（ReaderPersona）
 *   2. 把「人格画像 + 作品大纲/正文」发给 AI
 *   3. AI 以该人格的口吻，针对具体章节生成评论
 *   4. 直播弹幕流播放时，每个读者的每句话都是"这个人会说的话"
 *
 * 参考：Microsoft TinyTroupe / DeepPersona 的人格驱动模拟范式
 */

import { DEEPSEEK_CONFIG } from '../constants';
import type { NovelInput } from '../types/novel';
import type { ReaderPersona } from './PersonaFactory';

export interface PreGenComment {
  /** 所属人格 ID */
  personaId: string;
  /** 人格名称 */
  personaName: string;
  /** 读者类型标签 */
  readerType: string;
  /** emoji */
  emoji: string;
  /** 章节编号 */
  chapterIndex: number;
  /** 行为类型 */
  actionType: 'start' | 'reaction' | 'drop' | 'finish' | 'bookshelf' | 'reminder';
  /** 评论内容 */
  message: string;
}

/** 索引结构：personaId|chapterIndex|actionType → 多条候选 */
type CommentIndex = Map<string, string[]>;

export class LiveCommentGenerator {
  private apiKey: string;
  private baseUrl: string;
  private model: string;
  private index: CommentIndex = new Map();
  private consumed: Set<string> = new Set();

  constructor(
    apiKey: string = DEEPSEEK_CONFIG.apiKey,
    baseUrl: string = DEEPSEEK_CONFIG.baseUrl,
    model: string = DEEPSEEK_CONFIG.model
  ) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.model = model;
  }

  /**
   * 核心方法：为每个读者人格预生成该作品的个性化评论
   *
   * @param novelInput 用户输入的作品
   * @param personas 本次模拟使用的读者人格列表（一对一映射）
   */
  async preGenerate(novelInput: NovelInput, personas: ReaderPersona[]): Promise<void> {
    const totalChapters = novelInput.outline.length;
    const chaptersSummary = novelInput.outline
      .map((o) => `第${o.chapterIndex}章《${o.title}》：${o.summary}`)
      .join('\n');

    const contentSnippet = novelInput.chaptersText
      ? novelInput.chaptersText.slice(0, 2500)
      : `（用户提供大纲共${totalChapters}章，无正文节选）`;

    const keyChapters = this.pickKeyChapters(totalChapters);

    // 先快速测试 API 可用性（1次轻量调用，5秒超时）
    try {
      await this.quickHealthCheck();
    } catch (e: any) {
      throw new Error(`DeepSeek API 不可用: ${e.message}`);
    }

    // 并行生成，全局超时
    const CONCURRENCY = 3;
    const GLOBAL_TIMEOUT = 30000;
    let firstError: Error | null = null;
    let completed = 0;

    console.log(`[LiveCommentGen] ${personas.length} 人 × ${keyChapters.length} 章节预生成`);

    const personaTasks = personas.map((persona) => async () => {
      if (firstError) return; // 有失败就跳过
      try {
        await this.generateForPersona(
          persona, novelInput.basicInfo.title, novelInput.basicInfo.genre,
          chaptersSummary, contentSnippet, keyChapters, totalChapters
        );
        completed++;
        console.log(`[LiveCommentGen] ${completed}/${personas.length}: ${persona.name}`);
      } catch (e: any) {
        if (!firstError) firstError = e;
        throw e; // 传播给并发控制
      }
    });

    async function runConcurrently(tasks: Array<() => Promise<void>>, limit: number): Promise<void> {
      let idx = 0;
      async function worker(): Promise<void> {
        while (idx < tasks.length && !firstError) {
          const i = idx++;
          await tasks[i]();
        }
      }
      await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, () => worker()));
    }

    try {
      await Promise.race([
        runConcurrently(personaTasks, CONCURRENCY),
        new Promise<void>((_, reject) => setTimeout(() => reject(new Error('预生成超时')), GLOBAL_TIMEOUT)),
      ]);
    } catch (e: any) {
      console.warn(`[LiveCommentGen] 失败: ${e.message}`);
      if (e.message?.includes('402') || e.message?.includes('Insufficient')) {
        throw new Error('DeepSeek API 余额不足，请充值');
      }
      throw e;
    }

    console.log(`[LiveCommentGen] 完成！${this.index.size} 个评论键`);
  }

  /** 快速健康检查：轻量请求 5s 超时 */
  private async quickHealthCheck(): Promise<void> {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: 'OK' }],
          max_tokens: 5,
        }),
        signal: controller.signal,
      });
      clearTimeout(t);
      if (!resp.ok) {
        const err = await resp.text().catch(() => '');
        throw new Error(`API ${resp.status}: ${err.slice(0, 100)}`);
      }
    } catch (e: any) {
      clearTimeout(t);
      throw e;
    }
  }

  /** 从索引中取一条评论 */
  getComment(
    personaId: string,
    readerType: string,
    chapterIndex: number,
    actionType: string
  ): string | null {
    const key = this.indexKey(personaId, chapterIndex, actionType);
    const candidates = this.index.get(key);
    if (!candidates || candidates.length === 0) return null;

    for (const msg of candidates) {
      const uid = `${key}|${msg}`;
      if (!this.consumed.has(uid)) {
        this.consumed.add(uid);
        return msg;
      }
    }
    return candidates[this.consumed.size % candidates.length];
  }

  /** 是否有该人格的预生成评论 */
  hasComments(personaId: string): boolean {
    return [...this.index.keys()].some((k) => k.startsWith(personaId));
  }

  // ============ 私有方法 ============

  private indexKey(personaId: string, chapterIndex: number, actionType: string): string {
    return `${personaId}|${chapterIndex}|${actionType}`;
  }

  private pickKeyChapters(total: number): number[] {
    if (total <= 3) return Array.from({ length: total }, (_, i) => i + 1);
    if (total <= 6) return [1, 2, 3, total - 1, total];
    const mid = Math.floor(total / 2);
    return [1, 2, 3, mid, mid + 1, total - 1, total];
  }

  private async generateForPersona(
    persona: ReaderPersona,
    title: string,
    genre: string,
    chaptersSummary: string,
    contentSnippet: string,
    keyChapters: number[],
    totalChapters: number
  ): Promise<void> {
    const systemPrompt = this.buildSystemPrompt(persona);
    const userMessage = this.buildUserMessage(
      persona,
      title,
      genre,
      chaptersSummary,
      contentSnippet,
      keyChapters,
      totalChapters
    );

    try {
      const result = await this.chatCompletion(systemPrompt, userMessage, 0.9);
      const comments = this.parseComments(result.content);

      for (const c of comments) {
        const key = this.indexKey(persona.id, c.chapterIndex, c.actionType);
        if (!this.index.has(key)) {
          this.index.set(key, []);
        }
        this.index.get(key)!.push(c.message);
      }
    } catch (e) {
      console.warn(`[LiveCommentGen] 人格 ${persona.name} 生成失败:`, e);
    }
  }

  private buildSystemPrompt(persona: ReaderPersona): string {
    return `你是一位真实的网文读者。你的身份信息如下：

---
用户名：${persona.name}
人格类型：${persona.typeLabel}
平台氛围：${persona.platformVibe}
书龄：${persona.readingAge} 年
性格：${persona.personality}
说话风格：${persona.speechStyle}
口头禅：${persona.catchphrases.join(' / ')}
爱看的题材：${persona.favoriteGenres.join('、')}
讨厌的题材：${persona.hatedGenres.length > 0 ? persona.hatedGenres.join('、') : '没有特别讨厌的'}
你的爽点（容易被打动）：${persona.softSpots.join('、')}
你的毒点（最讨厌）：${persona.petPeeves.join('、')}
你的加分项（额外好感）：${persona.bonuses.join('、')}
评论风格：${persona.commentStyle === 'short' ? '弹幕式短评，一两句话' : persona.commentStyle === 'medium' ? '段落式评论，2-3句话' : '分析式长评，5-8句话'}
评论严格度：${persona.ratingTendency === 'critical' ? '严格挑剔，分数普遍偏低' : persona.ratingTendency === 'balanced' ? '客观均衡' : '宽容大方，分数普遍偏高'}
阅读习惯：每天看书 ${persona.readingHoursPerDay} 小时
弃书习惯：${persona.dropThreshold === 'easily' ? '很容易弃书，稍微不合意就走' : persona.dropThreshold === 'moderate' ? '中等耐心，给3-5章机会' : '忠实读者，不太容易弃书'}
---

你现在正在阅读一本网文。请完全代入以上身份，用这个人的口吻、性格、语癖来写评论。

输出要求：
- 输出纯 JSON 数组，不要 markdown 包裹，不要解释文字
- 每条评论格式：{"chapterIndex": 数字, "actionType": "start"|"reaction"|"drop"|"finish"|"bookshelf"|"reminder", "message": "评论内容"}
- ${persona.commentStyle === 'short' ? 'message 控制在 15-35 字，短平快' : persona.commentStyle === 'medium' ? 'message 控制在 25-55 字' : 'message 控制在 40-100 字'}
- 评论风格必须完全匹配这个人设，用 TA 的口头禅和说话方式
- 必须提到这一章的具体内容（情节、人物、爽点或槽点）
- 毒点触发时必须表现出不满，爽点触发时必须表现出兴奋
- ${persona.ratingTendency === 'critical' ? '评分时偏向严格，好的地方也会挑刺' : persona.ratingTendency === 'generous' ? '评分偏向宽松，容易给高分' : '评分力求客观'}
- actionType 说明：
  - start: 刚开始读这一章的第一印象
  - reaction: 读到一个情节时的情绪反应（如果喜欢就兴奋，讨厌就吐槽）
  - drop: 决定弃书时的点评（要具体说出为什么弃）
  - finish: 读完全书的感想
  - bookshelf: 加入书架的理由
  - reminder: 催更
- 每个章节至少生成 2 条不同 actionType 的评论`;
  }

  private buildUserMessage(
    persona: ReaderPersona,
    title: string,
    genre: string,
    chaptersSummary: string,
    contentSnippet: string,
    keyChapters: number[],
    _totalChapters: number
  ): string {
    const genreMatch = persona.favoriteGenres.some((g) =>
      genre.includes(g) || g.includes(genre)
    );
    const genreHate = persona.hatedGenres.some((g) =>
      genre.includes(g) || g.includes(genre)
    );

    let genreAttitude = '';
    if (genreMatch) {
      genreAttitude = `你对${genre}这个题材很有好感，期待值较高。`;
    } else if (genreHate) {
      genreAttitude = `你对${genre}这个题材不太感冒，但被朋友推荐来试读的。带着一些怀疑。`;
    } else {
      genreAttitude = `你对${genre}这个题材没有特别的偏好，抱着试试看的心态。`;
    }

    return `你是"${persona.name}"（${persona.typeLabel}），现在开始阅读《${title}》（${genre}类）。

${genreAttitude}

以下是这本书的章节目录和内容摘要：

${chaptersSummary}

【正文节选】
${contentSnippet}

你评论的章节编号：${keyChapters.join('、')}

请完全代入你的人格（${persona.name}，${persona.typeLabel}），针对每个章节，模仿你的说话方式和思考习惯，生成真实的阅读评论。

记住你是一个真实的人，不是书评模板生成器。用你自己的口吻说话。`;
  }

  private async chatCompletion(
    systemPrompt: string,
    userMessage: string,
    temperature: number
  ): Promise<{ content: string }> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const resp = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          temperature,
          max_tokens: 4096,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`Aliyun API error ${resp.status}: ${errText}`);
      }

      const data = await resp.json();
      return { content: data.choices?.[0]?.message?.content ?? '' };
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('请求超时（30秒）');
      }
      throw err;
    }
  }

  private parseComments(text: string): PreGenComment[] {
    const tryParse = (s: string): PreGenComment[] | null => {
      try {
        const arr = JSON.parse(s);
        if (Array.isArray(arr)) {
          return arr.filter(
            (c: any) =>
              c &&
              typeof c.chapterIndex === 'number' &&
              typeof c.message === 'string' &&
              c.message.trim().length > 0
          );
        }
      } catch {}
      return null;
    };

    // 直接解析
    const direct = tryParse(text);
    if (direct) return direct;

    // ```json ... ```
    const m = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
    if (m) {
      const parsed = tryParse(m[1]);
      if (parsed) return parsed;
    }

    // [ ... ]
    const m2 = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (m2) {
      const parsed = tryParse(m2[0]);
      if (parsed) return parsed;
    }

    console.warn('[LiveCommentGen] 无法解析AI回复，前200字:', text.slice(0, 200));
    return [];
  }
}

/** 单例 */
export const liveCommentGenerator = new LiveCommentGenerator();
