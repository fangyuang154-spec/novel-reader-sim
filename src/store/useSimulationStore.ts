/**
 * Zustand 全局状态管理
 */

import { create } from 'zustand';
import type {
  SimulationConfig,
  SimulationResult,
  SimulationProgress,
  SimulationMode,
  SimulationHistory,
} from '../types/simulation';
import type { AIAnalysisReport } from '../types/report';
import type { NovelInput } from '../types/novel';
import type { PlatformType } from '../types/persona';
import { SIMULATION_DEFAULTS, STORAGE_KEYS } from '../constants';

interface SimulationState {
  // === 配置 ===
  mode: SimulationMode;
  precision: number;
  platform: PlatformType;
  novelInput: NovelInput | null;
  isConfigReady: boolean;

  // === 模拟状态 ===
  progress: SimulationProgress;
  result: SimulationResult | null;
  report: AIAnalysisReport | null;
  isRunning: boolean;

  // === 历史 ===
  history: SimulationHistory[];

  // === 操作 ===
  setMode: (mode: SimulationMode) => void;
  setPrecision: (precision: number) => void;
  setPlatform: (platform: PlatformType) => void;
  setNovelInput: (input: NovelInput) => void;
  setProgress: (progress: SimulationProgress) => void;
  setResult: (result: SimulationResult) => void;
  setReport: (report: AIAnalysisReport) => void;
  setIsRunning: (running: boolean) => void;
  resetSimulation: () => void;
  resetAll: () => void;
  saveToHistory: () => void;
  loadFromHistory: (id: string) => boolean;
  clearHistory: () => void;
}

const initialProgress: SimulationProgress = {
  status: 'idle',
  stage: '',
  percentage: 0,
  message: '准备就绪',
};

function loadHistoryFromStorage(): SimulationHistory[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.simulationHistory);
    if (stored) {
      return JSON.parse(stored) as SimulationHistory[];
    }
  } catch {
    // Ignore
  }
  return [];
}

function saveHistoryToStorage(history: SimulationHistory[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.simulationHistory, JSON.stringify(history));
  } catch {
    // Ignore
  }
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  // === 默认值 ===
  mode: SIMULATION_DEFAULTS.defaultMode,
  precision: SIMULATION_DEFAULTS.defaultPrecision,
  platform: SIMULATION_DEFAULTS.defaultPlatform,
  novelInput: null,
  isConfigReady: false,
  progress: initialProgress,
  result: null,
  report: null,
  isRunning: false,
  history: loadHistoryFromStorage(),

  // === 操作 ===
  setMode: (mode) => set({ mode }),
  setPrecision: (precision) => set({ precision }),
  setPlatform: (platform) => set({ platform }),

  setNovelInput: (input) => {
    const isReady =
      input.basicInfo.title.trim().length > 0 &&
      input.outline.length > 0 &&
      input.chapters.length >= 1;
    set({ novelInput: input, isConfigReady: isReady });
  },

  setProgress: (progress) => set({ progress }),
  setResult: (result) => set({ result }),
  setReport: (report) => set({ report }),
  setIsRunning: (running) => set({ isRunning: running }),

  resetSimulation: () => {
    set({ progress: initialProgress, result: null, report: null, isRunning: false });
  },

  resetAll: () => {
    set({
      mode: SIMULATION_DEFAULTS.defaultMode,
      precision: SIMULATION_DEFAULTS.defaultPrecision,
      platform: SIMULATION_DEFAULTS.defaultPlatform,
      novelInput: null,
      isConfigReady: false,
      progress: initialProgress,
      result: null,
      report: null,
      isRunning: false,
    });
  },

  saveToHistory: () => {
    const { result, novelInput } = get();
    if (!result || !novelInput) return;

    const entry: SimulationHistory = {
      id: `hist-${Date.now()}`,
      novelTitle: novelInput.basicInfo.title,
      mode: result.mode,
      platform: result.platform,
      result,
      createdAt: new Date().toISOString(),
    };

    const history = [entry, ...get().history].slice(0, 50);
    set({ history });
    saveHistoryToStorage(history);
  },

  loadFromHistory: (id) => {
    const entry = get().history.find((h) => h.id === id);
    if (!entry) return false;
    set({
      result: entry.result,
      report: null,
      progress: {
        status: 'completed',
        stage: '从历史加载',
        percentage: 100,
        message: `已加载：${entry.novelTitle} (${entry.mode}模式)`,
      },
    });
    return true;
  },

  clearHistory: () => {
    set({ history: [] });
    localStorage.removeItem(STORAGE_KEYS.simulationHistory);
  },
}));
