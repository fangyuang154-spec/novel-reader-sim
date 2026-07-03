import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Chip,
} from '@mui/material';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import ArticleIcon from '@mui/icons-material/Article';
import { ROUTES } from '../constants';
import { useSimulationStore } from '../store/useSimulationStore';

interface LayoutProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { path: ROUTES.input, label: '数据输入', icon: <AutoStoriesIcon /> },
  { path: ROUTES.live, label: '模拟直播', icon: <LiveTvIcon /> },
  { path: ROUTES.dashboard, label: '数据看板', icon: <QueryStatsIcon /> },
  { path: ROUTES.report, label: '分析报告', icon: <ArticleIcon /> },
];

export default function Layout({ children }: LayoutProps): JSX.Element {
  const navigate = useNavigate();
  const location = useLocation();
  const { mode, result } = useSimulationStore();

  const isActive = (path: string): boolean => location.pathname === path;

  return (
    <Box className="min-h-screen flex flex-col bg-[#0f0f23]">
      {/* 顶部导航 */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: 'rgba(15, 15, 35, 0.85)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(99, 102, 241, 0.15)',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          {/* Logo */}
          <Box
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => navigate(ROUTES.input)}
          >
            <AutoStoriesIcon sx={{ color: '#6366f1', fontSize: 28 }} />
            <Typography
              variant="h6"
              className="gradient-text"
              sx={{ fontWeight: 700, fontSize: '1.2rem' }}
            >
              网文读者行为模拟
            </Typography>
          </Box>

          {/* 导航按钮 */}
          <Box className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Button
                key={item.path}
                startIcon={item.icon}
                onClick={() => navigate(item.path)}
                sx={{
                  color: isActive(item.path) ? '#e2e8f0' : '#94a3b8',
                  backgroundColor: isActive(item.path)
                    ? 'rgba(99, 102, 241, 0.15)'
                    : 'transparent',
                  '&:hover': {
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                  },
                  borderRadius: '8px',
                  px: 2,
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>

          {/* 模式标签 */}
          <Box className="flex items-center gap-3">
            {result && (
              <Chip
                label={`${result.totalReaders} 读者`}
                size="small"
                sx={{
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  color: '#34d399',
                  borderColor: 'rgba(16, 185, 129, 0.3)',
                  variant: 'outlined',
                }}
              />
            )}
            <Chip
              label={`${mode} 模式`}
              size="small"
              sx={{
                backgroundColor: 'rgba(99, 102, 241, 0.15)',
                color: '#818cf8',
                borderColor: 'rgba(99, 102, 241, 0.3)',
                variant: 'outlined',
                fontWeight: 600,
              }}
            />
          </Box>
        </Toolbar>
      </AppBar>

      {/* 主内容区 */}
      <Container maxWidth="xl" sx={{ flex: 1, py: 3 }}>
        <Box className="fade-in">{children}</Box>
      </Container>

      {/* 底部 */}
      <Box
        component="footer"
        sx={{
          py: 2,
          textAlign: 'center',
          borderTop: '1px solid rgba(99, 102, 241, 0.1)',
          backgroundColor: 'rgba(15, 15, 35, 0.6)',
        }}
      >
        <Typography variant="body2" sx={{ color: '#475569' }}>
          网文读者行为模拟系统 · Novel Reader Simulator · Powered by DeepSeek
          V4 Pro
        </Typography>
      </Box>
    </Box>
  );
}
