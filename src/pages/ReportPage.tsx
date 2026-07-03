import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, Card, CardContent } from '@mui/material';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReportView from '../components/Report';
import { useSimulationStore } from '../store/useSimulationStore';
import { ROUTES } from '../constants';

export default function ReportPage(): JSX.Element {
  const navigate = useNavigate();
  const { report, result, isRunning } = useSimulationStore();

  // 模拟运行中
  if (isRunning) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center', p: 4 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom sx={{ color: '#818cf8' }}>
            报告生成中...
          </Typography>
          <Typography variant="body1" sx={{ color: '#94a3b8' }}>
            模拟完成后将自动生成深度分析报告
          </Typography>
        </CardContent>
      </Card>
    );
  }

  // 无数据
  if (!result || !report) {
    return (
      <Card sx={{ maxWidth: 600, mx: 'auto', textAlign: 'center', p: 6 }}>
        <CardContent>
          <AssessmentIcon sx={{ fontSize: 64, color: '#475569', mb: 2 }} />
          <Typography variant="h5" gutterBottom sx={{ color: '#94a3b8' }}>
            暂无分析报告
          </Typography>
          <Typography variant="body1" sx={{ color: '#64748b', mb: 3 }}>
            请先在数据输入页面运行模拟，系统将自动生成深度分析报告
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

  return (
    <Box>
      <Box className="flex items-center justify-between mb-4">
        <Box />
        <Box className="flex gap-2">
          <Button
            variant="outlined"
            startIcon={<QueryStatsIcon />}
            onClick={() => navigate(ROUTES.dashboard)}
          >
            数据看板
          </Button>
        </Box>
      </Box>
      <ReportView report={report} result={result} />
    </Box>
  );
}
