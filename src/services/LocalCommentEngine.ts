/**
 * 本地方案评论引擎 — 0 API 依赖
 *
 * 当外部 AI API 不可用时，基于人格画像的 catchphrases/speechStyle/softSpots/petPeeves
 * 与作品大纲信息本地拼装个性化评论。
 *
 * 每条评论仍然具备"这个人会说的话"的人设一致性。
 */

import type { ReaderPersona } from './PersonaFactory';

/** 章节大纲摘要 */
interface ChapterInfo {
  index: number;
  title: string;
  summary: string;
}

/** 从大纲摘要中提取关键词和情感信号 */
function analyzeChapter(chapter: ChapterInfo): {
  hasConflict: boolean;
  hasTwist: boolean;
  hasSetup: boolean;
  hasClimax: boolean;
  hasRomance: boolean;
  keywords: string[];
} {
  const text = chapter.title + chapter.summary;
  return {
    hasConflict: /冲突|大战|对决|危机|威胁|袭击|追杀/.test(text),
    hasTwist: /反转|震惊|发现|真相|揭露|竟然是/.test(text),
    hasSetup: /修炼|升级|突破|领悟|觉醒|开启/.test(text),
    hasClimax: /高潮|决战|巅峰|最终|胜负/.test(text),
    hasRomance: /表白|爱上|心动|甜|吻|拥抱|告白/.test(text),
    keywords: (chapter.summary.match(/[\u4e00-\u9fa5]{2,4}/g) || []).slice(0, 6),
  };
}

/** 起始评论模板 */
function startMessage(persona: ReaderPersona, chapter: ChapterInfo): string {
  const analysis = analyzeChapter(chapter);
  const r = () => Math.random();

  // 按人格类型选择不同开场白
  if (persona.dropThreshold === 'easily' && persona.ratingTendency === 'critical') {
    return `${persona.catchphrases[0] || '啧'}，${chapter.title}？${r() > 0.5 ? '先看看再说' : '别让我失望'}`;
  }
  if (persona.platformVibe === '抖音' || persona.platformVibe === '小红书') {
    return analysis.hasRomance
      ? `${chapter.title}！！${persona.catchphrases[0] || '期待'}！！`
      : `${chapter.title}～${persona.catchphrases[Math.floor(r() * persona.catchphrases.length)] || '冲'}`;
  }
  if (persona.platformVibe === '编辑') {
    return `开始读《${chapter.title}》，${r() > 0.5 ? '先看数据表现' : '关注留存节点'}`;
  }
  if (persona.commentStyle === 'long') {
    return `${chapter.title}——${persona.catchphrases[Math.floor(r() * persona.catchphrases.length)] || '有意思'}，且读且分析`;
  }
  return `${chapter.title}，${persona.catchphrases[Math.floor(r() * persona.catchphrases.length)] || '开始看'}`;
}

/** 反应评论 */
function reactionMessage(persona: ReaderPersona, chapter: ChapterInfo): string {
  const analysis = analyzeChapter(chapter);
  const r = () => Math.random();
  const pick = (arr: string[]) => arr[Math.floor(r() * arr.length)];

  // 根据章节内容匹配人格的爽点/毒点
  const hitSpot = persona.softSpots.some((s) =>
    chapter.summary.includes(s.slice(0, 2))
  );
  const hitPeeve = persona.petPeeves.some((p) =>
    chapter.summary.includes(p.slice(0, 2))
  );

  if (persona.commentStyle === 'short') {
    // 短评风格
    if (hitSpot) {
      return `${pick(persona.catchphrases)}！${analysis.keywords[0] || '这章'}太${r() > 0.5 ? '爽' : '顶'}了`;
    }
    if (hitPeeve) {
      return `${pick(persona.catchphrases)}，${r() > 0.5 ? '又来了' : '能不能别'}${pick(persona.petPeeves)}`;
    }
    if (analysis.hasTwist && persona.favoriteGenres.some((g) => g.includes('悬疑') || g.includes('无限'))) {
      return `${pick(persona.catchphrases)}！这反转${r() > 0.5 ? '没想到' : '绝了'}`;
    }
    if (analysis.hasClimax && persona.platformVibe === '起点') {
      return `${pick(persona.catchphrases)}！${r() > 0.5 ? '燃起来了' : '这波可以的'}`;
    }
    if (analysis.hasRomance && (persona.platformVibe === '抖音' || persona.platformVibe === '小红书')) {
      return `${pick(persona.catchphrases)}我磕到了！！`;
    }
    return `${pick(persona.catchphrases)}，${analysis.keywords[0] || '这章'}有点意思`;
  }

  if (persona.commentStyle === 'medium') {
    if (hitSpot && persona.ratingTendency === 'generous') {
      return `${pick(persona.catchphrases)}！${analysis.keywords.slice(0, 2).join('和')}这段处理得很到位，${pick(persona.softSpots)}感出来了`;
    }
    if (hitPeeve && persona.ratingTendency === 'critical') {
      return `${pick(persona.catchphrases)}。${pick(persona.petPeeves)}这点真的忍不了，${r() > 0.5 ? '作者能不能注意下' : '再这样真弃了'}`;
    }
    if (analysis.hasConflict) {
      return `${pick(persona.catchphrases)}！${analysis.keywords[0] || '冲突'}这段可以，${persona.ratingTendency === 'critical' ? '但还能更好' : '节奏在线'}`;
    }
    return `${chapter.title}还行，${pick(persona.catchphrases)}，${analysis.keywords[0] || '继续'}观望`;
  }

  // long 风格
  if (hitSpot) {
    return `${pick(persona.catchphrases)}。${analysis.keywords.slice(0, 2).join('和')}的设计思路值得展开说说——${pick(persona.softSpots)}做到了，${pick(persona.bonuses)}也有体现`;
  }
  if (hitPeeve) {
    return `${pick(persona.catchphrases)}。${pick(persona.petPeeves)}这个老问题又出现了，${persona.readingAge > 8 ? '以我' + persona.readingAge + '年书龄来看' : '说实话'}，这对整体质量拖后腿`;
  }
  return `${pick(persona.catchphrases)}，${analysis.keywords.slice(0, 2).join('和')}这条线${r() > 0.5 ? '可以继续跟' : '有待观察'}`;
}

/** 弃文评论 */
function dropMessage(persona: ReaderPersona, chapter: ChapterInfo): string {
  const analysis = analyzeChapter(chapter);
  const r = () => Math.random();
  const pick = (arr: string[]) => arr[Math.floor(r() * arr.length)];

  if (persona.dropThreshold === 'easily' || persona.ratingTendency === 'critical') {
    return `${pick(persona.catchphrases)}！${pick(persona.petPeeves) || '太磨叽了'}，${chapter.title}看到这里实在撑不住了，${r() > 0.5 ? '弃了弃了' : '告辞'}`;
  }
  if (persona.commentStyle === 'long') {
    return `${pick(persona.catchphrases)}。${chapter.title}这章暴露了${pick(persona.petPeeves) || '几个问题'}：节奏拖沓、${analysis.keywords[0] || '设定'}处理草率。${persona.readingAge > 5 ? `对比同类作品，差距在于${pick(persona.softSpots)}的缺失` : '不适合我'}`;
  }
  return `${pick(persona.catchphrases)}，${pick(persona.petPeeves) || '不太对我胃口'}，${chapter.title}先放放`;
}

/** 读完评论 */
function finishMessage(persona: ReaderPersona, _chapter: ChapterInfo): string {
  const r = () => Math.random();
  const pick = (arr: string[]) => arr[Math.floor(r() * arr.length)];

  if (persona.platformVibe === '编辑') {
    return r() > 0.5 ? '数据汇总：追读率、留存曲线待分析...' : '读完，准备出数据报告';
  }
  if (persona.commentStyle === 'long') {
    return `${pick(persona.catchphrases)}。全本读完，${r() > 0.5 ? pick(persona.softSpots) + '方面可圈可点' : '整体质量' + (persona.ratingTendency === 'critical' ? '中规中矩' : '不错')}`;
  }
  if (persona.platformVibe === '抖音' || persona.platformVibe === '小红书') {
    return `${pick(persona.catchphrases)}追完了！！${r() > 0.5 ? '已经安利给姐妹' : '太上头了'}`;
  }
  return `${pick(persona.catchphrases)}！${r() > 0.5 ? '追完了' : '好看'}`;
}

/** 加书架 */
function bookshelfMessage(persona: ReaderPersona, _chapter: ChapterInfo): string {
  const r = () => Math.random();
  const pick = (arr: string[]) => arr[Math.floor(r() * arr.length)];

  if (persona.platformVibe === '编辑') {
    return '标记追读，数据跟踪中';
  }
  if (persona.ratingTendency === 'critical') {
    return `${r() > 0.5 ? '还行' : '可以'}，${pick(persona.catchphrases)}，先收着`;
  }
  return `${pick(persona.catchphrases)}！${r() > 0.5 ? '加入书架' : '收了'}`;
}

/** 催更 */
function reminderMessage(persona: ReaderPersona, _chapter: ChapterInfo): string {
  const r = () => Math.random();

  if (persona.platformVibe === '抖音' || persona.platformVibe === '小红书') {
    return `${r() > 0.5 ? '快更快更' : '作者人呢'}！！催更催更！！`;
  }
  if (persona.commentStyle === 'short') {
    return `${persona.catchphrases[0] || '催更'}！${r() > 0.5 ? '快写' : '别断'}`;
  }
  return `催更！${r() > 0.5 ? '稳定更新是最大的诚意' : '别学隔壁断更'}`;
}

/**
 * 根据人格 + 章节信息生成本地评论（0 API 调用）
 */
export function generateLocalComment(
  persona: ReaderPersona,
  chapter: ChapterInfo,
  actionType: 'start' | 'reaction' | 'drop' | 'finish' | 'bookshelf' | 'reminder'
): string {
  switch (actionType) {
    case 'start':
      return startMessage(persona, chapter);
    case 'reaction':
      return reactionMessage(persona, chapter);
    case 'drop':
      return dropMessage(persona, chapter);
    case 'finish':
      return finishMessage(persona, chapter);
    case 'bookshelf':
      return bookshelfMessage(persona, chapter);
    case 'reminder':
      return reminderMessage(persona, chapter);
  }
}
