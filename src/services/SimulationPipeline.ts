/**
 * 模拟管线（Pipeline + 策略模式）
 * 统一入口：SimulationPipeline.execute()
 * 根据 SimulationConfig.mode 分发到 executeModeC/B/A
 * 集成 PlatformEngine 实现平台特定的推流逻辑
 */

import { DeepSeekService } from './DeepSeekService';
import { PersonaEngine } from './PersonaEngine';
import { BehaviorSimulator } from './BehaviorSimulator';
import { SimulationEngine, type BehaviorRecord } from './SimulationEngine';
import { ReportGenerator } from './ReportGenerator';
import { platformEngine } from './PlatformEngine';
import type {
  SimulationConfig,
  SimulationResult,
  SimulationProgress,
  SimulationStatus,
} from '../types/simulation';
import type { AIAnalysisReport } from '../types/report';
import type { PersonaProfiles, PersonaType, PlatformType } from '../types/persona';
import type { NovelInput } from '../types/novel';
import { SIMULATION_DEFAULTS } from '../constants';

/** 所有 8 种人格类型 */
const ALL_PERSONA_TYPES: PersonaType[] = [
  'xiaobai', 'laoshuchong', 'zhuigeng', 'yangshu',
  'offworker', 'student', 'datafreak', 'editor',
] as const;

/** 模拟管线输出 */
export interface SimulationOutput {
  /** 模拟结果 */
  result: SimulationResult;
  /** AI 分析报告 */
  report: AIAnalysisReport;
}

export class SimulationPipeline {
  private aiService: DeepSeekService;
  private personaEngine: PersonaEngine;
  private behaviorSimulator: BehaviorSimulator;
  private simulationEngine: SimulationEngine;
  private reportGenerator: ReportGenerator;

  constructor() {
    this.aiService = new DeepSeekService();
    this.personaEngine = new PersonaEngine(this.aiService);
    this.behaviorSimulator = new BehaviorSimulator(this.aiService);
    this.simulationEngine = new SimulationEngine();
    this.reportGenerator = new ReportGenerator(this.aiService);
  }

  /**
   * 统一入口：执行模拟
   */
  async execute(
    config: SimulationConfig,
    onProgress?: (progress: SimulationProgress) => void
  ): Promise<SimulationOutput> {
    switch (config.mode) {
      case 'C':
        return this.executeModeC(config, onProgress);
      case 'B':
        return this.executeModeB(config, onProgress);
      case 'A':
        return this.executeModeA(config, onProgress);
      default:
        throw new Error(`Unknown simulation mode: ${config.mode}`);
    }
  }

  /**
   * C 模式：快速估算
   * 8次 AI 分析 → 1000条虚拟数据 → 1次 DeepSeek 报告
   */
  private async executeModeC(
    config: SimulationConfig,
    onProgress?: (progress: SimulationProgress) => void
  ): Promise<SimulationOutput> {
    const updateProgress = (
      status: SimulationStatus,
      stage: string,
      percentage: number,
      message: string
    ): void => {
      onProgress?.({ status, stage, percentage, message });
    };

    const platform = config.platform ?? SIMULATION_DEFAULTS.defaultPlatform;

    // 阶段 1：AI 模式分析（8次并发）
    updateProgress('analyzing', '正在生成AI读者画像...', 5, '调用 DeepSeek 分析8种读者模式...');
    const personaProfiles = await this.personaEngine.generatePersonaProfiles(config.novelInput, platform);

    // 阶段 2：参数化生成虚拟数据（使用平台引擎）
    updateProgress('simulating', '正在生成虚拟行为数据...', 40, '基于平台推流模型生成1000条模拟数据...');

    const records = this.generateVirtualRecords(personaProfiles, config.novelInput, SIMULATION_DEFAULTS.virtualDataCount, platform);

    updateProgress('simulating', '虚拟数据生成完成', 70, '正在计算统计指标...');

    // 阶段 3：统计计算
    const result = this.simulationEngine.calculate(records, config.novelInput, personaProfiles, 'C', platform);

    // 阶段 4：生成报告
    updateProgress('generating_report', '正在生成分析报告...', 85, '调用 DeepSeek V4 Pro 综合分析...');
    const report = await this.reportGenerator.generate(result, config.novelInput);

    updateProgress('completed', '模拟完成', 100, `C模式模拟完成：${result.totalReaders}位读者`);

    return { result, report };
  }

  /**
   * B 模式：中等精度
   */
  private async executeModeB(
    config: SimulationConfig,
    onProgress?: (progress: SimulationProgress) => void
  ): Promise<SimulationOutput> {
    const updateProgress = (
      status: SimulationStatus,
      stage: string,
      percentage: number,
      message: string
    ): void => {
      onProgress?.({ status, stage, percentage, message });
    };

    const platform = config.platform ?? SIMULATION_DEFAULTS.defaultPlatform;

    // 阶段 1：AI 分析（8次）
    updateProgress('analyzing', '正在生成AI读者画像...', 5, '调用 DeepSeek 分析8种读者模式...');
    const personaProfiles = await this.personaEngine.generatePersonaProfiles(config.novelInput, platform);

    // 阶段 2：按平台权重分配生成画像变体
    updateProgress('analyzing', '正在生成画像变体...', 10, '基于平台人格分布生成40个微调变体...');

    const personaDist = platformEngine.getPersonaDistribution(platform);
    const variantProfiles = this.distributeVariants(personaProfiles, personaDist, 40);

    // 阶段 3：40次 AI 行为模拟
    updateProgress('simulating', '正在执行AI行为模拟...', 15, '对40个画像进行AI行为模拟（5并发）...');

    const simulatedRecords = await this.behaviorSimulator.simulateBatch(
      variantProfiles,
      config.novelInput,
      (current, total) => {
        const pct = 15 + Math.round((current / total) * 50);
        updateProgress('simulating', 'AI行为模拟中...', pct, `${current}/${total} 个画像已完成`);
      }
    );

    // 阶段 4：外推到 1000
    updateProgress('simulating', '正在外推数据...', 70, '将40条数据外推到1000条...');
    const extrapolatedRecords = this.extrapolateRecords(simulatedRecords, SIMULATION_DEFAULTS.virtualDataCount);

    // 阶段 5：统计计算
    const result = this.simulationEngine.calculate(extrapolatedRecords, config.novelInput, personaProfiles, 'B', platform);

    // 阶段 6：报告
    updateProgress('generating_report', '正在生成分析报告...', 85, '调用 DeepSeek V4 Pro 综合分析...');
    const report = await this.reportGenerator.generate(result, config.novelInput);

    updateProgress('completed', '模拟完成', 100, `B模式模拟完成：${result.totalReaders}位读者`);

    return { result, report };
  }

  /**
   * A 模式：高精度
   */
  private async executeModeA(
    config: SimulationConfig,
    onProgress?: (progress: SimulationProgress) => void
  ): Promise<SimulationOutput> {
    const updateProgress = (
      status: SimulationStatus,
      stage: string,
      percentage: number,
      message: string
    ): void => {
      onProgress?.({ status, stage, percentage, message });
    };

    const precision = config.precision;
    const platform = config.platform ?? SIMULATION_DEFAULTS.defaultPlatform;

    // 阶段 1：AI 分析（8次）
    updateProgress('analyzing', '正在生成AI读者画像...', 5, '调用 DeepSeek 分析8种读者模式...');
    const personaProfiles = await this.personaEngine.generatePersonaProfiles(config.novelInput, platform);

    // 阶段 2：按平台权重分配生成 N 个画像变体
    updateProgress('analyzing', '正在生成画像变体...', 8, `基于平台人格分布生成${precision}个微调变体...`);

    const personaDist = platformEngine.getPersonaDistribution(platform);
    const variantProfiles = this.distributeVariants(personaProfiles, personaDist, precision);

    // 阶段 3：N次 AI 行为模拟
    updateProgress('simulating', '正在执行AI行为模拟...', 10, `对${precision}个画像进行AI行为模拟（5并发）...`);

    const records = await this.behaviorSimulator.simulateBatch(
      variantProfiles,
      config.novelInput,
      (current, total) => {
        const pct = 10 + Math.round((current / total) * 70);
        updateProgress('simulating', 'AI行为模拟中...', pct, `${current}/${total} 个画像已完成`);
      }
    );

    // 阶段 4：直接统计
    updateProgress('simulating', '正在计算统计结果...', 82, '直接汇总行为数据...');
    const result = this.simulationEngine.calculate(records, config.novelInput, personaProfiles, 'A', platform);

    // 阶段 5：报告
    updateProgress('generating_report', '正在生成分析报告...', 88, '调用 DeepSeek V4 Pro 综合分析...');
    const report = await this.reportGenerator.generate(result, config.novelInput);

    updateProgress('completed', '模拟完成', 100, `A模式模拟完成：${result.totalReaders}位读者（精度${precision}）`);

    return { result, report };
  }

  /**
   * 按平台人格分布分配变体数量
   */
  private distributeVariants(
    profiles: PersonaProfiles,
    dist: Record<PersonaType, number>,
    totalCount: number
  ): import('../types/persona').PersonaProfile[] {
    const variants: import('../types/persona').PersonaProfile[] = [];
    let remaining = totalCount;

    const types = ALL_PERSONA_TYPES.slice();
    // 按流量占比从高到低排序
    types.sort((a, b) => (dist[b] ?? 0) - (dist[a] ?? 0));

    for (let i = 0; i < types.length; i++) {
      const type = types[i];
      const share = dist[type] ?? 0;
      const isLast = i === types.length - 1;
      const count = isLast ? remaining : Math.max(1, Math.round(totalCount * share));

      const baseProfile = profiles[type];
      variants.push(...this.personaEngine.generateVariantProfiles(baseProfile, Math.min(count, remaining)));
      remaining -= Math.min(count, remaining);
      if (remaining <= 0) break;
    }

    return variants;
  }

  /**
   * C 模式：参数化生成虚拟数据（使用平台引擎）
   */
  private generateVirtualRecords(
    personaProfiles: PersonaProfiles,
    novelInput: NovelInput,
    count: number,
    platform: PlatformType
  ): BehaviorRecord[] {
    const records: BehaviorRecord[] = [];
    const totalChapters = novelInput.outline.length;

    // 从平台引擎获取人格流量分布
    const personaDist = platformEngine.getPersonaDistribution(platform);
    const decayParams = platformEngine.getRetentionDecayParams(platform);

    let remaining = count;
    const types = ALL_PERSONA_TYPES.slice();

    for (let i = 0; i < types.length; i++) {
      const type = types[i];
      const share = personaDist[type] ?? 0;
      const isLast = i === types.length - 1;
      const typeCount = isLast ? remaining : Math.max(1, Math.round(count * share));
      const actualCount = Math.min(typeCount, remaining);

      const profile = personaProfiles[type];
      const trafficSource = this.getTrafficSourceByPersona(type, platform);

      for (let j = 0; j < actualCount; j++) {
        const prefs = profile.definition.preferences;
        const chaptersReached: number[] = [];
        let currentRetention = prefs.baseRetention;

        for (let ch = 1; ch <= totalChapters; ch++) {
          chaptersReached.push(ch);

          // 使用平台特定的衰减曲线
          let decay: number;
          if (ch <= 3) {
            decay = decayParams.baseDecayRate + decayParams.earlyBoostDecay * (4 - ch) / 3;
          } else if (ch > totalChapters * 0.7) {
            decay = decayParams.baseDecayRate * (1 + decayParams.lateFatigueFactor);
          } else {
            decay = decayParams.baseDecayRate * (2 - decayParams.midStabilityFactor);
          }

          currentRetention -= decay;
          currentRetention += (Math.random() - 0.45) * 0.04;
          currentRetention = Math.max(0.03, Math.min(1, currentRetention));

          if (Math.random() > currentRetention) break;
        }

        const progress = chaptersReached.length / totalChapters;
        const bookshelfProb = prefs.baseRetention * 0.5 * progress + 0.05;
        const reminderProb =
          chaptersReached.length >= totalChapters ? prefs.baseRetention * 0.3 : 0;
        const commentProb = prefs.writingQualityRequirement * 0.12 + 0.02;

        const commentsOnChapters: number[] = [];
        if (Math.random() < commentProb) {
          const commentCount = Math.floor(Math.random() * 3) + 1;
          for (let k = 0; k < commentCount; k++) {
            const ch = Math.ceil(Math.random() * chaptersReached.length);
            if (!commentsOnChapters.includes(ch)) commentsOnChapters.push(ch);
          }
        }

        const paraCommentProb = prefs.excitementSensitivity * 0.25 + 0.05;
        const paragraphCommentsOnChapters: number[] = [];
        if (Math.random() < paraCommentProb) {
          const paraCount = Math.floor(Math.random() * 4) + 1;
          for (let k = 0; k < paraCount; k++) {
            const ch = Math.ceil(Math.random() * chaptersReached.length);
            if (!paragraphCommentsOnChapters.includes(ch))
              paragraphCommentsOnChapters.push(ch);
          }
        }

        records.push({
          readerId: `${profile.definition.id}-v-${j}`,
          readerType: profile.definition.type,
          trafficSource,
          chapterReached: chaptersReached,
          addedToBookshelf: Math.random() < bookshelfProb,
          sentReminder: Math.random() < reminderProb,
          commentsOnChapters,
          paragraphCommentsOnChapters,
        });
      }

      remaining -= actualCount;
      if (remaining <= 0) break;
    }

    return records;
  }

  /**
   * 根据人格类型和平台返回流量来源标签
   */
  private getTrafficSourceByPersona(type: PersonaType, _platform: PlatformType): string {
    // 各类人格的典型流量来源
    const sourceMap: Record<PersonaType, string> = {
      xiaobai: '推荐流',
      laoshuchong: '搜索',
      zhuigeng: '书架',
      yangshu: '书架',
      offworker: '推荐流',
      student: '推荐流',
      datafreak: '榜单',
      editor: '编辑推荐',
    };
    return sourceMap[type] ?? '推荐流';
  }

  /**
   * B 模式：外推数据
   */
  private extrapolateRecords(records: BehaviorRecord[], targetCount: number): BehaviorRecord[] {
    if (records.length === 0) return [];
    if (records.length >= targetCount) return records.slice(0, targetCount);

    const extrapolated: BehaviorRecord[] = [...records];

    while (extrapolated.length < targetCount) {
      const sourceIdx = Math.floor(Math.random() * records.length);
      const source = records[sourceIdx];

      const lastChapter =
        source.chapterReached.length > 0
          ? source.chapterReached[source.chapterReached.length - 1]
          : 0;

      const offset = Math.floor(Math.random() * 5) - 2;
      const newLastChapter = Math.max(1, lastChapter + offset);

      const chaptersReached = Array.from({ length: newLastChapter }, (_, i) => i + 1);

      extrapolated.push({
        ...source,
        readerId: `${source.readerId}-ext-${extrapolated.length}`,
        chapterReached: chaptersReached,
        addedToBookshelf: source.addedToBookshelf && Math.random() > 0.1,
        sentReminder: source.sentReminder && Math.random() > 0.2,
      });
    }

    return extrapolated;
  }
}

/** 单例 */
export const simulationPipeline = new SimulationPipeline();
