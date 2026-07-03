import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  LinearProgress,
  Button,
  Card,
  CardContent,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import RefreshIcon from '@mui/icons-material/Refresh';
import Dashboard from '../components/Dashboard';
import { useSimulationStore } from '../store/useSimulationStore';
import { ROUTES } from '../constants';

export default function DashboardPage(): JSX.Element {
  const navigate = useNavigate();
  const { result, progress, isRunning, resetSimulation } = useSimulationStore();

  // 模拟运行中
  if (isRunning) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center', p: 4 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom sx={{ color: '#818cf8' }}>
            {progress.stage}
          </Typography>
          <LinearProgress
            variant="determinate"
            value={progress.percentage}
            sx={{
              my: 3,
              height: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(99,102,241,0.1)',
              '& .MuiLinearProgress-bar': {
                background: 'linear-gradient(90deg, #6366f1, #818cf8)',
                borderRadius: 4,
              },
            }}
          />
          <Typography variant="body1" sx={{ color: '#e2e8f0', mb: 1 }}>
            {progress.message}
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            {progress.percentage}% 完成
          </Typography>
        </CardContent>
      </Card>
    );
  }

  // 模拟出错
  if (progress.status === 'error') {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center', p: 4 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom sx={{ color: '#ef4444' }}>
            模拟失败
          </Typography>
          <Typography variant="body1" sx={{ color: '#94a3b8', mb: 3 }}>
            {progress.message}
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => {
              resetSimulation();
              navigate(ROUTES.input);
            }}
          >
            返回重新配置
          </Button>
        </CardContent>
      </Card>
    );
  }

  // 无数据
  if (!result) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center', p: 6 }}>
        <CardContent>
          <AssessmentIcon sx={{ fontSize: 64, color: '#475569', mb: 2 }} />
          <Typography variant="h5" gutterBottom sx={{ color: '#94a3b8' }}>
            暂无模拟数据
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b', mb: 3 }}>
            请先在数据输入页面配置作品信息并运行模拟
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate(ROUTES.input)}
            sx={{
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            }}
          >
            前往配置
          </Button>
        </CardContent>
      </Card>
    );
  }

  // 正常展示
  return (
    <Box>
      <Box className="flex items-center justify-between mb-4">
        <Box />
        <Box className="flex gap-2">
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => navigate(ROUTES.input)}
          >
            重新模拟
          </Button>
          <Button
            variant="contained"
            startIcon={<AssessmentIcon />}
            onClick={() => navigate(ROUTES.report)}
            sx={{
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            }}
          >
            查看深度报告
          </Button>
        </Box>
      </Box>
      <Dashboard result={result} />
    </Box>
  );
}
