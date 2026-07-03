/** 平台类型 */
export type PlatformType = 'fanqie' | 'qidian' | 'qqread';

/** 平台信息 */
export interface PlatformInfo {
  type: PlatformType;
  name: string;
  fullName: string;
  description: string;
}

export const PLATFORM_INFO: Record<PlatformType, PlatformInfo> = {
  fanqie: {
    type: 'fanqie',
    name: '番茄',
    fullName: '番茄小说',
    description: '免费阅读+广告变现，推荐算法驱动，年轻用户为主',
  },
  qidian: {
    type: 'qidian',
    name: '起点',
    fullName: '起点中文网',
    description: '付费订阅模式，编辑+榜单+推荐混合，老读者群体忠诚度高',
  },
  qqread: {
    type: 'qqread',
    name: 'QQ阅读',
    fullName: 'QQ阅读',
    description: '移动端为主，算法+编辑混合推荐，全年龄段覆盖',
  },
};

/** AI 读者类型（8 种） */
export type PersonaType =
  | 'xiaobai'
  | 'laoshuchong'
  | 'zhuigeng'
  | 'yangshu'
  | 'offworker'
  | 'student'
  | 'datafreak'
  | 'editor';

/** 阅读偏好权重 */
export interface PersonaPreferences {
  /** 对爽点的敏感度 (0-1) */
  excitementSensitivity: number;
  /** 对节奏的要求 (0-1) */
  pacingRequirement: number;
  /** 对文笔的要求 (0-1) */
  writingQualityRequirement: number;
  /** 对逻辑严谨性的要求 (0-1) */
  logicRequirement: number;
  /** 弃书阈值：连续不满意章数 */
  dropThreshold: number;
  /** 留存概率基值 */
  baseRetention: number;
  /** 广告容忍度 (0-1) — 番茄免费模式关键 */
  adTolerance: number;
  /** 付费意愿 (0-1) — 起点订阅模式关键 */
  payWillingness: number;
  /** 从众/口碑影响 (0-1) — 榜单/推荐效果 */
  socialInfluence: number;
}

/** AI 读者画像定义 */
export interface PersonaDefinition {
  /** 唯一标识 */
  id: string;
  /** 类型 */
  type: PersonaType;
  /** 名称 */
  name: string;
  /** 角色描述 */
  description: string;
  /** 对应的流量来源 */
  trafficSource: string;
  /** 阅读偏好权重 */
  preferences: PersonaPreferences;
  /** 行为特征 */
  behaviorPatterns: string[];
}

/** AI 分析生成的读者画像实例 */
export interface PersonaProfile {
  /** 画像 ID */
  id: string;
  /** 基础定义 */
  definition: PersonaDefinition;
  /** AI 生成的阅读偏好总结 */
  readingPreferenceSummary: string;
  /** AI 生成的预期行为描述 */
  expectedBehavior: string;
  /** 关键关注点 */
  keyConcerns: string[];
  /** 生成时间 */
  generatedAt: string;
  /** 所属平台 */
  platform: PlatformType;
}

/** 读者画像列表（所有 8 种类型） */
export interface PersonaProfiles {
  xiaobai: PersonaProfile;
  laoshuchong: PersonaProfile;
  zhuigeng: PersonaProfile;
  yangshu: PersonaProfile;
  offworker: PersonaProfile;
  student: PersonaProfile;
  datafreak: PersonaProfile;
  editor: PersonaProfile;
}

/** 平台修正系数 — 每个平台对每类读者的偏好权重做修正 */
export interface PlatformModifier {
  /** 留存基值乘数 */
  baseRetentionMultiplier: number;
  /** 弃书阈值偏移 */
  dropThresholdOffset: number;
  /** 广告容忍度偏移 */
  adToleranceOffset: number;
  /** 付费意愿偏移 */
  payWillingnessOffset: number;
  /** 从众影响偏移 */
  socialInfluenceOffset: number;
  /** 该平台下此类读者占比 */
  trafficShare: number;
}

/** 预定义的 8 种读者画像基础定义 */
export const PERSONA_DEFINITIONS: Record<PersonaType, Omit<PersonaDefinition, 'id'>> = {
  xiaobai: {
    type: 'xiaobai',
    name: '小白读者',
    description: '轻度网文读者，偏好爽文、快节奏、直白叙事，对套路耐受度高，易被开头吸引',
    trafficSource: '书城+分类',
    preferences: {
      excitementSensitivity: 0.9,
      pacingRequirement: 0.8,
      writingQualityRequirement: 0.3,
      logicRequirement: 0.2,
      dropThreshold: 5,
      baseRetention: 0.65,
      adTolerance: 0.8,
      payWillingness: 0.05,
      socialInfluence: 0.6,
    },
    behaviorPatterns: [
      '开篇3章决定是否追读',
      '遇到爽点会主动加书架',
      '连续平淡5章以上容易弃书',
      '倾向给好评但不常写评论',
      '偏好点击书城推荐位进入',
    ],
  },
  laoshuchong: {
    type: 'laoshuchong',
    name: '老书虫',
    description: '重度网文读者，阅读量巨大，口味挑剔，关注文笔、逻辑和世界观设定',
    trafficSource: '搜索+书架',
    preferences: {
      excitementSensitivity: 0.5,
      pacingRequirement: 0.7,
      writingQualityRequirement: 0.85,
      logicRequirement: 0.9,
      dropThreshold: 3,
      baseRetention: 0.4,
      adTolerance: 0.1,
      payWillingness: 0.7,
      socialInfluence: 0.2,
    },
    behaviorPatterns: [
      '先看简介和标签判断是否感兴趣',
      '对前3章文笔和设定非常敏感',
      '遇到逻辑漏洞会立刻弃书',
      '习惯通过搜索或书架进入',
      '会写详细评论指出优缺点',
    ],
  },
  zhuigeng: {
    type: 'zhuigeng',
    name: '追更党',
    description: '每日追更型读者，追读粘性极高，但对断更零容忍，是追读率和催更数据的主要贡献者',
    trafficSource: '书架+推送',
    preferences: {
      excitementSensitivity: 0.75,
      pacingRequirement: 0.85,
      writingQualityRequirement: 0.45,
      logicRequirement: 0.35,
      dropThreshold: 2,
      baseRetention: 0.75,
      adTolerance: 0.4,
      payWillingness: 0.3,
      socialInfluence: 0.3,
    },
    behaviorPatterns: [
      '每日固定时间追更',
      '断更超过2天大概率弃书',
      '高频催更，评论区活跃',
      '通过书架或更新推送进入',
      '爽点密度足够则追到完结',
    ],
  },
  yangshu: {
    type: 'yangshu',
    name: '养书党',
    description: '囤积型读者，攒够几十章一次性消费，追读率低但完读率高，是完读率指标的关键群体',
    trafficSource: '书架+搜索',
    preferences: {
      excitementSensitivity: 0.55,
      pacingRequirement: 0.4,
      writingQualityRequirement: 0.5,
      logicRequirement: 0.45,
      dropThreshold: 8,
      baseRetention: 0.7,
      adTolerance: 0.6,
      payWillingness: 0.15,
      socialInfluence: 0.25,
    },
    behaviorPatterns: [
      '加入书架后攒30-50章再看',
      '一次性连续阅读数小时',
      '不常评论，但完读率高',
      '弃书阈值较高，给作品较长耐心',
      '通过书架或分类浏览进入',
    ],
  },
  offworker: {
    type: 'offworker',
    name: '社畜读者',
    description: '上班族读者，通勤/午休/睡前碎片化阅读，对快节奏要求极高，有一定付费能力',
    trafficSource: '推荐+搜索',
    preferences: {
      excitementSensitivity: 0.7,
      pacingRequirement: 0.9,
      writingQualityRequirement: 0.5,
      logicRequirement: 0.4,
      dropThreshold: 3,
      baseRetention: 0.5,
      adTolerance: 0.3,
      payWillingness: 0.45,
      socialInfluence: 0.4,
    },
    behaviorPatterns: [
      '通勤/午休碎片时间阅读',
      '节奏慢立刻弃书换下一本',
      '愿意为省时间付费去广告',
      '通过排行榜/推荐位进入',
      '评论以短评为主',
    ],
  },
  student: {
    type: 'student',
    name: '学生党',
    description: '学生群体读者，时间充裕但付费能力有限，偏好免费模式，受社交圈影响大',
    trafficSource: '推荐流+社交分享',
    preferences: {
      excitementSensitivity: 0.85,
      pacingRequirement: 0.6,
      writingQualityRequirement: 0.35,
      logicRequirement: 0.25,
      dropThreshold: 4,
      baseRetention: 0.6,
      adTolerance: 0.85,
      payWillingness: 0.05,
      socialInfluence: 0.8,
    },
    behaviorPatterns: [
      '通过同学推荐或社交媒体入坑',
      '广告容忍度极高，看广告换免费',
      '热门作品跟风阅读',
      '评论区活跃，喜欢玩梗',
      '考试期间阅读量骤降',
    ],
  },
  datafreak: {
    type: 'datafreak',
    name: '数据控',
    description: '看数据选书的理性读者，受排行榜、评分、推荐票等量化指标影响，跟风属性强',
    trafficSource: '榜单+推荐',
    preferences: {
      excitementSensitivity: 0.55,
      pacingRequirement: 0.5,
      writingQualityRequirement: 0.5,
      logicRequirement: 0.5,
      dropThreshold: 5,
      baseRetention: 0.5,
      adTolerance: 0.4,
      payWillingness: 0.25,
      socialInfluence: 0.9,
    },
    behaviorPatterns: [
      '通过榜单/排名/评分选书',
      '数据差的冷门书直接跳过',
      '追读热门作品，跟风属性强',
      '评论以数据对比为主',
      '对字数/完读率等指标敏感',
    ],
  },
  editor: {
    type: 'editor',
    name: '编辑视角',
    description: '以平台编辑视角分析，关注留存率、商业价值、内容质量，对标平台数据标准',
    trafficSource: '推荐+综合',
    preferences: {
      excitementSensitivity: 0.7,
      pacingRequirement: 0.75,
      writingQualityRequirement: 0.7,
      logicRequirement: 0.7,
      dropThreshold: 4,
      baseRetention: 0.5,
      adTolerance: 0.3,
      payWillingness: 0.5,
      socialInfluence: 0.15,
    },
    behaviorPatterns: [
      '关注开篇黄金三章的留存数据',
      '评估爽点密度和节奏安排',
      '评估作品商业潜力',
      '对标同类作品数据',
      '关注违规风险和安全审核',
    ],
  },
};

/** 平台修正表 — 每个平台对每类读者的行为参数修正 */
export const PLATFORM_MODIFIERS: Record<PlatformType, Record<PersonaType, PlatformModifier>> = {
  fanqie: {
    xiaobai: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.15,
      payWillingnessOffset: -0.02,
      socialInfluenceOffset: 0.1,
      trafficShare: 0.28,
    },
    laoshuchong: {
      baseRetentionMultiplier: 0.85,
      dropThresholdOffset: -1,
      adToleranceOffset: -0.05,
      payWillingnessOffset: -0.2,
      socialInfluenceOffset: -0.05,
      trafficShare: 0.06,
    },
    zhuigeng: {
      baseRetentionMultiplier: 1.05,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.1,
      payWillingnessOffset: -0.05,
      socialInfluenceOffset: 0.05,
      trafficShare: 0.12,
    },
    yangshu: {
      baseRetentionMultiplier: 0.95,
      dropThresholdOffset: 1,
      adToleranceOffset: 0.15,
      payWillingnessOffset: -0.05,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.1,
    },
    offworker: {
      baseRetentionMultiplier: 0.9,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.05,
      payWillingnessOffset: -0.1,
      socialInfluenceOffset: 0.1,
      trafficShare: 0.12,
    },
    student: {
      baseRetentionMultiplier: 1.05,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.1,
      payWillingnessOffset: -0.03,
      socialInfluenceOffset: 0.15,
      trafficShare: 0.2,
    },
    datafreak: {
      baseRetentionMultiplier: 0.95,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.05,
      payWillingnessOffset: -0.05,
      socialInfluenceOffset: 0.2,
      trafficShare: 0.05,
    },
    editor: {
      baseRetentionMultiplier: 0.9,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.0,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.07,
    },
  },
  qidian: {
    xiaobai: {
      baseRetentionMultiplier: 0.85,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.1,
      payWillingnessOffset: 0.1,
      socialInfluenceOffset: -0.1,
      trafficShare: 0.15,
    },
    laoshuchong: {
      baseRetentionMultiplier: 1.1,
      dropThresholdOffset: 1,
      adToleranceOffset: -0.05,
      payWillingnessOffset: 0.2,
      socialInfluenceOffset: -0.05,
      trafficShare: 0.22,
    },
    zhuigeng: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.1,
      payWillingnessOffset: 0.15,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.15,
    },
    yangshu: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 2,
      adToleranceOffset: -0.1,
      payWillingnessOffset: 0.05,
      socialInfluenceOffset: -0.05,
      trafficShare: 0.08,
    },
    offworker: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.1,
      payWillingnessOffset: 0.2,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.18,
    },
    student: {
      baseRetentionMultiplier: 0.9,
      dropThresholdOffset: -1,
      adToleranceOffset: -0.15,
      payWillingnessOffset: 0.05,
      socialInfluenceOffset: 0.05,
      trafficShare: 0.08,
    },
    datafreak: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 1,
      adToleranceOffset: -0.1,
      payWillingnessOffset: 0.1,
      socialInfluenceOffset: 0.3,
      trafficShare: 0.08,
    },
    editor: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.15,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.06,
    },
  },
  qqread: {
    xiaobai: {
      baseRetentionMultiplier: 0.92,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.05,
      payWillingnessOffset: 0.03,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.22,
    },
    laoshuchong: {
      baseRetentionMultiplier: 0.95,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.05,
      payWillingnessOffset: 0.1,
      socialInfluenceOffset: -0.05,
      trafficShare: 0.12,
    },
    zhuigeng: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.08,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.14,
    },
    yangshu: {
      baseRetentionMultiplier: 0.98,
      dropThresholdOffset: 1,
      adToleranceOffset: 0.05,
      payWillingnessOffset: 0.02,
      socialInfluenceOffset: -0.05,
      trafficShare: 0.12,
    },
    offworker: {
      baseRetentionMultiplier: 0.95,
      dropThresholdOffset: 0,
      adToleranceOffset: -0.05,
      payWillingnessOffset: 0.1,
      socialInfluenceOffset: 0.05,
      trafficShare: 0.15,
    },
    student: {
      baseRetentionMultiplier: 1.0,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.02,
      socialInfluenceOffset: 0.1,
      trafficShare: 0.14,
    },
    datafreak: {
      baseRetentionMultiplier: 0.98,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.05,
      socialInfluenceOffset: 0.15,
      trafficShare: 0.06,
    },
    editor: {
      baseRetentionMultiplier: 0.95,
      dropThresholdOffset: 0,
      adToleranceOffset: 0.0,
      payWillingnessOffset: 0.05,
      socialInfluenceOffset: 0.0,
      trafficShare: 0.05,
    },
  },
};

/** 平台流量来源分布 */
export interface PlatformTrafficConfig {
  /** 平台 */
  platform: PlatformType;
  /** 各流量来源占比（总和为 1） */
  distribution: Record<string, number>;
  /** 各流量渠道名称映射 */
  channelLabels: Record<string, string>;
}

export const PLATFORM_TRAFFIC_CONFIGS: Record<PlatformType, PlatformTrafficConfig> = {
  fanqie: {
    platform: 'fanqie',
    distribution: {
      recommendation: 0.55,
      bookstore: 0.18,
      search: 0.12,
      bookshelf: 0.08,
      other: 0.07,
    },
    channelLabels: {
      recommendation: '推荐流',
      bookstore: '书城',
      search: '搜索',
      bookshelf: '书架',
      other: '其他',
    },
  },
  qidian: {
    platform: 'qidian',
    distribution: {
      recommendation: 0.28,
      ranking: 0.22,
      search: 0.18,
      category: 0.15,
      bookshelf: 0.10,
      other: 0.07,
    },
    channelLabels: {
      recommendation: '推荐位',
      ranking: '榜单',
      search: '搜索',
      category: '分类',
      bookshelf: '书架',
      other: '其他',
    },
  },
  qqread: {
    platform: 'qqread',
    distribution: {
      recommendation: 0.40,
      bookstore: 0.25,
      search: 0.15,
      bookshelf: 0.12,
      other: 0.08,
    },
    channelLabels: {
      recommendation: '推荐流',
      bookstore: '书城',
      search: '搜索',
      bookshelf: '书架',
      other: '其他',
    },
  },
};

/** 获取平台修正后的偏好权重 */
export function applyPlatformModifier(
  base: PersonaPreferences,
  modifier: PlatformModifier
): PersonaPreferences {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return {
    excitementSensitivity: base.excitementSensitivity,
    pacingRequirement: base.pacingRequirement,
    writingQualityRequirement: base.writingQualityRequirement,
    logicRequirement: base.logicRequirement,
    dropThreshold: Math.max(1, Math.round(base.dropThreshold + modifier.dropThresholdOffset)),
    baseRetention: clamp(base.baseRetention * modifier.baseRetentionMultiplier),
    adTolerance: clamp(base.adTolerance + modifier.adToleranceOffset),
    payWillingness: clamp(base.payWillingness + modifier.payWillingnessOffset),
    socialInfluence: clamp(base.socialInfluence + modifier.socialInfluenceOffset),
  };
}
