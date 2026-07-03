/** 作品基本信息 */
export interface NovelBasicInfo {
  /** 书名 */
  title: string;
  /** 作者 */
  author: string;
  /** 类型/标签，逗号分隔 */
  genre: string;
  /** 目标读者群体 */
  targetAudience: string;
  /** 总字数（万） */
  wordCount: number;
  /** 连载状态：连载中 | 已完结 */
  serialStatus: '连载中' | '已完结';
}

/** 大纲条目：每章一句话概要 */
export interface OutlineItem {
  /** 章节序号（从1开始） */
  chapterIndex: number;
  /** 章节标题 */
  title: string;
  /** 一句话概要 */
  summary: string;
}

/** 章节正文 */
export interface ChapterContent {
  /** 章节序号 */
  chapterIndex: number;
  /** 章节标题 */
  title: string;
  /** 章节正文全文 */
  content: string;
}

/** 作品完整输入数据 */
export interface NovelInput {
  /** 基本信息 */
  basicInfo: NovelBasicInfo;
  /** 大纲 */
  outline: OutlineItem[];
  /** 前三章正文 */
  chapters: ChapterContent[];
}

/** 解析大纲输入：支持 JSON 数组和 Markdown 列表 */
export function parseOutline(input: string): OutlineItem[] {
  // Try JSON array first
  try {
    const trimmed = input.trim();
    if (trimmed.startsWith('[')) {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item: Record<string, unknown>, idx: number) => ({
          chapterIndex:
            typeof item.chapterIndex === 'number'
              ? item.chapterIndex
              : idx + 1,
          title: String(item.title ?? `第${idx + 1}章`),
          summary: String(item.summary ?? ''),
        }));
      }
    }
  } catch {
    // Fall through to Markdown parsing
  }

  // Parse Markdown list format
  const lines = input.split('\n');
  const items: OutlineItem[] = [];
  let index = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    // Match numbered list items like "1. 章节名 - 概要" or "- 章节名：概要"
    const numberedMatch = trimmed.match(
      /^(?:\d+[\.\)、]|[-*+])\s*(.+?)(?:\s*[-–—：:]\s*(.+))?$/
    );
    if (numberedMatch) {
      index++;
      items.push({
        chapterIndex: index,
        title: numberedMatch[1].trim(),
        summary: (numberedMatch[2] ?? '').trim(),
      });
    }
  }

  return items;
}
