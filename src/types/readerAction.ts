/** 读者行为事件类型 */
export interface ReaderAction {
  id: string;
  timestamp: number;
  readerType: string;
  readerName: string;
  readerIndex: number;
  emoji: string;
  action: 'start' | 'reading' | 'reaction' | 'drop' | 'bookshelf' | 'reminder' | 'comment' | 'finish' | 'analysis';
  chapter?: number;
  message: string;
  /** 弹幕颜色 */
  color: string;
}

/** 读者角色定义 */
export interface ReaderCharacter {
  id: string;
  name: string;
  type: string;
  emoji: string;
  traits: string[];
  status: 'waiting' | 'reading' | 'dropped' | 'finished' | 'bookshelf';
  currentChapter: number;
  totalChapters: number;
}

/** 弹幕颜色映射 */
export const BULLET_COLORS: Record<string, string> = {
  // 平台氛围色
  '贴吧': '#f59e0b',
  '起点': '#60a5fa',
  'NGA': '#34d399',
  '抖音': '#f472b6',
  '小红书': '#ef4444',
  '编辑': '#fbbf24',
  '豆瓣': '#10b981',
  // 兼容旧版
  小白读者: '#a78bfa',
  老书虫: '#34d399',
  编辑视角: '#fbbf24',
  drop: '#6b7280',
  bookshelf: '#a78bfa',
  reminder: '#f59e0b',
  comment: '#60a5fa',
  reaction: '#f472b6',
  finish: '#34d399',
  analysis: '#fbbf24',
};

/** 读者 emoji 池 */
export const READER_EMOJIS: Record<string, string[]> = {
  小白读者: ['🐣', '🐥', '🐰', '🐱', '🐶', '🦊', '🐼', '🐨', '🐸', '🦄'],
  老书虫: ['🦉', '🐲', '🦅', '🐺', '🦇', '🐉', '🦖', '🦕', '🐙', '🦀'],
  编辑视角: ['🔥', '💎', '🎯', '⚡', '🌟', '💡', '🔍', '🎭', '🗡️', '🏆'],
};

/** 随机人名池 */
export const READER_NAMES: Record<string, string[]> = {
  小白读者: [
    '追更小白', '书荒少女', '熬夜党', '摸鱼怪', '上头选手',
    '三章定生死', '甜宠爱好者', '爽文迷', '轻读用户', '路人甲',
  ],
  老书虫: [
    '毒舌书虫', '套路鉴定师', '十年老读者', '逻辑警察', '设定党',
    '伏笔猎人', '节奏大师', '文笔控', '考据狂', '资深挑剔者',
  ],
  编辑视角: [
    '黄金三章判官', '留存分析师', '题材雷达', '爽点探测器',
    '弃文预测师', '数据之眼', '编辑阿冷', '审稿狂魔', '趋势猎手', '流量预言家',
  ],
};
