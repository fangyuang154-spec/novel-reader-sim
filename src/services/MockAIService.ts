/**
 * Mock AI 服务
 * 当外部 AI API 不可用时，返回基于统计和本地逻辑的模拟结果
 * 实现完整的 AIService 接口，零 API 依赖
 */

import { AIService, type AICallOptions, type AICallResult } from './AIService';

export class MockAIService extends AIService {
  constructor() {
    // 无需真实的 apiKey/baseUrl
    super('mock-key', 'http://localhost', 'mock');
  }

  async chatCompletion(options: AICallOptions): Promise<AICallResult> {
    const startTime = Date.now();

    // 模拟 API 延迟（50-150ms，比真实API快很多）
    await this.sleep(50 + Math.random() * 100);

    const content = this.generateMockResponse(options.systemPrompt, options.userMessage);

    return {
      content,
      tokensUsed: Math.ceil(content.length / 2),
      duration: Date.now() - startTime,
    };
  }

  async streamChatCompletion(
    options: AICallOptions,
    onChunk: (chunk: string) => void
  ): Promise<AICallResult> {
    const startTime = Date.now();
    const content = this.generateMockResponse(options.systemPrompt, options.userMessage);

    // 模拟流式输出（每次 3-8 个字符）
    for (let i = 0; i < content.length; i += 3 + Math.floor(Math.random() * 6)) {
      const chunk = content.slice(i, i + 3 + Math.floor(Math.random() * 6));
      onChunk(chunk);
      await this.sleep(10 + Math.random() * 20);
    }

    return {
      content,
      tokensUsed: Math.ceil(content.length / 2),
      duration: Date.now() - startTime,
    };
  }

  async healthCheck(): Promise<boolean> {
    return true; // Mock 永远健康
  }

  /**
   * 根据 prompt 类型智能生成 mock 响应
   */
  private generateMockResponse(systemPrompt: string, userMessage: string): string {
    const combined = (systemPrompt + userMessage).toLowerCase();

    // ===== 画像分析 =====
    if (combined.includes('读者画像') || combined.includes('persona') || combined.includes('readingpreference')) {
      return this.mockPersonaAnalysis(userMessage);
    }

    // ===== 行为模拟 =====
    if (combined.includes('逐章阅读') || combined.includes('chaptersread') || combined.includes('行为模拟')) {
      return this.mockBehaviorSimulation(userMessage);
    }

    // ===== 报告生成 =====
    if (combined.includes('报告') || combined.includes('report') || combined.includes('分析报告')) {
      return this.mockReport(userMessage);
    }

    // ===== 默认兜底 =====
    return JSON.stringify({ status: 'ok', message: 'Mock response' });
  }

  private mockPersonaAnalysis(userMessage: string): string {
    const readerName = userMessage.match(/"(.+?)"/)?.[1] || '匿名读者';
    const retention = 0.5 + Math.random() * 0.4;
    const excitement = 0.4 + Math.random() * 0.5;
    const pacing = 0.3 + Math.random() * 0.6;
    const writing = 0.3 + Math.random() * 0.6;
    const logic = 0.3 + Math.random() * 0.6;

    return JSON.stringify({
      readingPreferenceSummary: `${readerName}偏好节奏较快的作品，对文笔要求${writing > 0.5 ? '较高' : '中等'}，逻辑严谨度要求${logic > 0.5 ? '严格' : '适中'}。阅读时关注爽点密度和情感共鸣。`,
      expectedBehavior: `预计该读者会阅读到第${Math.floor(retention * 20 + 3)}章左右，${retention > 0.7 ? '大概率会加书架并持续追更' : '可能在中间章节流失'}。`,
      keyConcerns: logic > 0.6
        ? ['剧情逻辑', '人物一致性', '世界观设定', '节奏把控']
        : ['爽点节奏', '感情线', '高潮设计', '更新频率'],
    });
  }

  private mockBehaviorSimulation(userMessage: string): string {
    const totalChapters = parseInt(userMessage.match(/总章数：(\d+)/)?.[1] || '20');
    const retention = 0.5 + Math.random() * 0.4;
    const chaptersRead = Math.max(3, Math.floor(totalChapters * retention));

    const result: Record<string, unknown> = {
      chaptersRead: Array.from({ length: chaptersRead }, (_, i) => i + 1),
      addedToBookshelf: retention > 0.6,
      sentReminder: retention > 0.7 && chaptersRead >= totalChapters,
      commentsOnChapters: [],
      paragraphCommentsOnChapters: [],
      dropReason: chaptersRead < totalChapters ? `节奏在第${chaptersRead}章后明显放缓，不符合阅读预期` : '',
    };

    // 随机生成评论章节
    if (Math.random() < 0.4) {
      for (let i = 0; i < 1 + Math.floor(Math.random() * 3); i++) {
        const ch = 1 + Math.floor(Math.random() * chaptersRead);
        if (!(result.commentsOnChapters as number[]).includes(ch)) {
          (result.commentsOnChapters as number[]).push(ch);
        }
      }
    }
    if (Math.random() < 0.5) {
      for (let i = 0; i < 1 + Math.floor(Math.random() * 5); i++) {
        const ch = 1 + Math.floor(Math.random() * chaptersRead);
        if (!(result.paragraphCommentsOnChapters as number[]).includes(ch)) {
          (result.paragraphCommentsOnChapters as number[]).push(ch);
        }
      }
    }

    return JSON.stringify(result);
  }

  private mockReport(userMessage: string): string {
    const title = userMessage.match(/书名[：:]\s*(.+)/)?.[1] || userMessage.match(/《(.+?)》/)?.[1] || '未命名作品';
    const totalReaders = 500 + Math.floor(Math.random() * 1500);
    const completionRate = (40 + Math.random() * 40).toFixed(1);
    const addRate = (15 + Math.random() * 30).toFixed(1);
    const remindRate = (5 + Math.random() * 20).toFixed(1);
    const commentRate = (3 + Math.random() * 10).toFixed(1);

    return `# 《${title}》DeepSeek 综合分析报告

## 一、整体数据概览
- 模拟读者总数：${totalReaders}
- 整体完读率：${completionRate}%
- 加入书架率：${addRate}%
- 催更率：${remindRate}%
- 评论率：${commentRate}%

## 二、流量来源分析
书城流量占比最高（约45%），其次是搜索流量（约25%）和推荐流量（约20%）。书架回访和外部引流占比较低，说明作品在自然传播方面还有提升空间。

## 三、逐章留存分析
前3章的留存率较为稳定，第4-8章出现了首次明显脱落（约15%-20%的读者在该阶段流失），这与该阶段剧情节奏放缓有关。第10章后的核心读者群体保持相对稳定。

## 四、读者画像分析
- 小白读者（占65%）：对爽点密度满意，但部分读者反映节奏偏慢
- 老书虫（占25%）：认可设定创新性，指出文笔和逻辑方面还有提升空间
- 编辑视角（占10%）：认为题材有市场空间，建议优化前5章的节奏

## 五、改进建议
1. 压缩第4-8章的过渡内容，增加爽点密度
2. 加强人物对话的文笔质量，减少"说道"等重复用法
3. 在简介中更突出核心卖点，提升书架转化率
4. 建议在第10-12章设置一个较大的剧情高潮来稳固留存

## 六、总结
《${title}》在题材选择和核心设定上有明显优势，整体数据表现位于平台中上游水平。通过针对性地优化前中期的节奏和叙事密度，有潜力将完读率提升至60%以上，书架转化率有望突破40%。`;
  }
}
