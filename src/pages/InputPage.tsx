import { useNavigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import InputForm from '../components/InputForm';
import { useSimulationStore } from '../store/useSimulationStore';
import type { SimulationConfig } from '../types/simulation';
import { ROUTES } from '../constants';

export default function InputPage(): JSX.Element {
  const navigate = useNavigate();
  const { setNovelInput, setMode, setPrecision, isRunning, result } = useSimulationStore();

  const handleSubmit = async (config: SimulationConfig): Promise<void> => {
    // 保存配置到 store
    setNovelInput(config.novelInput);
    setMode(config.mode);
    setPrecision(config.precision);

    // 跳转到实时模拟直播页
    navigate(ROUTES.live);
  };

  return (
    <Box>
      {/* 进度提示 */}
      {isRunning && (
        <Box className="mb-4 text-center">
          <Typography variant="body1" sx={{ color: '#818cf8' }}>
            {useSimulationStore.getState().progress.stage}
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8' }}>
            {useSimulationStore.getState().progress.message}
          </Typography>
        </Box>
      )}

      {result && !isRunning && (
        <Box className="mb-4 text-center">
          <Typography variant="body2" sx={{ color: '#34d399' }}>
            上次模拟已完成：{result.totalReaders} 位读者，模式 {result.mode}
          </Typography>
        </Box>
      )}

      <InputForm onSubmit={handleSubmit} isRunning={isRunning} />
    </Box>
  );
}
