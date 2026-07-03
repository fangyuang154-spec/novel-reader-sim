/**
 * AI 服务抽象基类
 * 定义了所有 AI 服务必须实现的接口，支持策略模式替换不同的 AI 提供商
 */

export interface AICallOptions {
  /** 系统提示词 */
  systemPrompt: string;
  /** 用户消息 */
  userMessage: string;
  /** 温度参数 (0-2) */
  temperature?: number;
  /** 最大 token 数 */
  maxTokens?: number;
  /** 超时时间 (ms) */
  timeout?: number;
  /** 重试次数 */
  retries?: number;
}

export interface AICallResult {
  /** 响应内容 */
  content: string;
  /** 使用的 token 数 */
  tokensUsed?: number;
  /** 响应耗时 (ms) */
  duration: number;
}

export abstract class AIService {
  protected apiKey: string;
  protected baseUrl: string;
  protected model: string;
  protected defaultTimeout: number;
  protected defaultRetries: number;

  constructor(
    apiKey: string,
    baseUrl: string,
    model: string,
    defaultTimeout: number = 60000,
    defaultRetries: number = 3
  ) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.model = model;
    this.defaultTimeout = defaultTimeout;
    this.defaultRetries = defaultRetries;
  }

  /**
   * 发送聊天补全请求
   * @param options 调用选项
   * @returns AI 响应结果
   */
  abstract chatCompletion(options: AICallOptions): Promise<AICallResult>;

  /**
   * 流式聊天补全（可选实现）
   * @param options 调用选项
   * @param onChunk 每个 token 的回调
   */
  abstract streamChatCompletion(
    options: AICallOptions,
    onChunk: (chunk: string) => void
  ): Promise<AICallResult>;

  /**
   * 带重试的请求封装
   */
  protected async withRetry<T>(
    fn: () => Promise<T>,
    retries: number,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt < retries) {
          // 指数退避
          const delay = baseDelay * Math.pow(2, attempt - 1);
          await this.sleep(delay);
        }
      }
    }

    throw lastError ?? new Error('Max retries exceeded');
  }

  /**
   * 带超时的请求封装
   */
  protected async withTimeout<T>(
    fn: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Request timeout after ${timeoutMs}ms`)), timeoutMs);
    });

    return Promise.race([fn(), timeoutPromise]);
  }

  /**
   * 工具方法：sleep
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 健康检查
   */
  abstract healthCheck(): Promise<boolean>;
}
