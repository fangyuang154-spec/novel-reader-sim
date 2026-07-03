/**
 * DeepSeek API 服务实现
 * 实现 AIService 抽象类，通过 DeepSeek API 进行 AI 调用
 */

import { AIService, type AICallOptions, type AICallResult } from './AIService';
import { DEEPSEEK_CONFIG } from '../constants';

interface DeepSeekResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class DeepSeekService extends AIService {
  constructor(
    apiKey: string = DEEPSEEK_CONFIG.apiKey,
    baseUrl: string = DEEPSEEK_CONFIG.baseUrl,
    model: string = DEEPSEEK_CONFIG.model
  ) {
    super(apiKey, baseUrl, model, DEEPSEEK_CONFIG.timeout, DEEPSEEK_CONFIG.maxRetries);
  }

  /**
   * 发送聊天补全请求到 DeepSeek
   */
  async chatCompletion(options: AICallOptions): Promise<AICallResult> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.defaultTimeout;
    const retries = options.retries ?? this.defaultRetries;

    const result = await this.withRetry(
      () =>
        this.withTimeout(
          () => this.makeRequest(options),
          timeout
        ),
      retries
    );

    return {
      ...result,
      duration: Date.now() - startTime,
    };
  }

  /**
   * 流式聊天补全
   */
  async streamChatCompletion(
    options: AICallOptions,
    onChunk: (chunk: string) => void
  ): Promise<AICallResult> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.defaultTimeout;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: options.systemPrompt },
            { role: 'user', content: options.userMessage },
          ],
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 4096,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }

      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter((line) => line.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;

          try {
            const parsed: {
              choices?: Array<{ delta?: { content?: string } }>;
            } = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullContent += content;
              onChunk(content);
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }

      return {
        content: fullContent,
        duration: Date.now() - startTime,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * 发送单次请求（内部方法）
   */
  private async makeRequest(options: AICallOptions): Promise<Omit<AICallResult, 'duration'>> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userMessage },
        ],
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 4096,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(
        `DeepSeek API error (${response.status}): ${errorText}`
      );
    }

    const data: DeepSeekResponse = await response.json();

    if (!data.choices || data.choices.length === 0) {
      throw new Error('DeepSeek API returned no choices');
    }

    return {
      content: data.choices[0].message.content,
      tokensUsed: data.usage?.total_tokens,
    };
  }

  /**
   * 健康检查：发送一个简单请求验证 API 可用性
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.chatCompletion({
        systemPrompt: 'You are a helpful assistant.',
        userMessage: 'Reply with just "OK".',
        temperature: 0,
        maxTokens: 10,
        timeout: 10000,
        retries: 1,
      });
      return true;
    } catch {
      return false;
    }
  }
}
