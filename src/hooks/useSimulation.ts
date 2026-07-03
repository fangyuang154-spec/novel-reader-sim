/**
 * useSimulation Hook
 * 封装模拟执行的完整流程
 */

import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSimulationStore } from '../store/useSimulationStore';
import { simulationPipeline } from '../services/SimulationPipeline';
import type { SimulationConfig } from '../types/simulation';
import { ROUTES } from '../constants';

export function useSimulation() {
  const navigate = useNavigate();
  const {
    setNovelInput,
    setMode,
    setPrecision,
    setProgress,
    setResult,
    setReport,
    setIsRunning,
    resetSimulation,
    isRunning,
  } = useSimulationStore();

  /** 执行模拟 */
  const runSimulation = useCallback(
    async (config: SimulationConfig): Promise<void> => {
      setNovelInput(config.novelInput);
      setMode(config.mode);
      setPrecision(config.precision);
      setIsRunning(true);

      setProgress({
        status: 'analyzing',
        stage: '初始化中...',
        percentage: 0,
        message: '正在连接 AI 服务...',
      });

      try {
        const output = await simulationPipeline.execute(config, (progress) => {
          setProgress(progress);
        });

        setResult(output.result);
        setReport(output.report);
        setIsRunning(false);
        navigate(ROUTES.dashboard);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : '模拟失败';
        setProgress({
          status: 'error',
          stage: '错误',
          percentage: 0,
          message: errorMessage,
        });
        setIsRunning(false);
      }
    },
    [navigate, setNovelInput, setMode, setPrecision, setProgress, setResult, setReport, setIsRunning]
  );

  /** 重新运行模拟 */
  const rerunSimulation = useCallback(
    async (config: SimulationConfig): Promise<void> => {
      resetSimulation();
      await runSimulation(config);
    },
    [resetSimulation, runSimulation]
  );

  return {
    isRunning,
    runSimulation,
    rerunSimulation,
    resetSimulation,
  };
}
