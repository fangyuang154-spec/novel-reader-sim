import { Grid, Box, Typography, Card, CardContent } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import CommentIcon from '@mui/icons-material/Comment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import AdsClickIcon from '@mui/icons-material/AdsClick';
import AssessmentIcon from '@mui/icons-material/Assessment';
import MetricCard from './MetricCard';
import RetentionChart from './RetentionChart';
import TrafficDistribution from './TrafficDistribution';
import TrendChart from './TrendChart';
import ChapterAnalysis from './ChapterAnalysis';
import type { SimulationResult } from '../../types/simulation';
import { PLATFORM_INFO } from '../../types/persona';
import { formatNumber, formatPercent } from '../../utils';
import { CHART_COLORS } from '../../constants';

interface DashboardProps {
  result: SimulationResult;
}

export default function Dashboard({ result }: DashboardProps): JSX.Element {
  const pc = result.periodComparison;
  const pm = result.platformMetrics;
  const platformInfo = PLATFORM_INFO[result.platform];

  return (
    <Box className="slide-up">
      {/* 标题 */}
      <Box className="mb-4">
        <Typography variant="h5" sx={{ color: '#e2e8f0', fontWeight: 700 }}>
          {result.mode} 模式 · {platformInfo.fullName}数据看板
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          生成时间：{new Date(result.generatedAt).toLocaleString('zh-CN')}
        </Typography>
      </Box>

      {/* 核心指标卡片 */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard
            title="阅读人数"
            value={formatNumber(result.totalReaders)}
            change={pc.readersChange}
            icon={<PeopleIcon />}
            color={CHART_COLORS.primary}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard
            title="整体读完率"
            value={formatPercent(result.overallCompletionRate)}
            change={pc.completionChange}
            icon={<MenuBookIcon />}
            color={CHART_COLORS.secondary}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard
            title="加入书架率"
            value={formatPercent(result.addToBookshelfRate)}
            change={pc.bookshelfChange}
            icon={<BookmarkAddedIcon />}
            color={CHART_COLORS.accent}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard
            title="催更率"
            value={formatPercent(result.reminderRate)}
            change={pc.reminderChange}
            icon={<NotificationsActiveIcon />}
            color={CHART_COLORS.danger}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4} lg={2.4}>
          <MetricCard
            title="评论率"
            value={formatPercent(result.commentRate)}
            change={pc.commentChange}
            icon={<CommentIcon />}
            color="#a855f7"
          />
        </Grid>
      </Grid>

      {/* 平台特有指标卡片 */}
      <Typography variant="subtitle1" sx={{ color: '#818cf8', mb: 1.5, fontWeight: 600 }}>
        {platformInfo.fullName}平台特有指标
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {/* 根据平台类型显示不同的首要指标 */}
        {result.platform === 'fanqie' ? (
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard
              title="广告收益指数"
              value={pm.estimatedAdRevenueIndex.toFixed(1)}
              change={null}
              icon={<AdsClickIcon />}
              color="#f59e0b"
            />
          </Grid>
        ) : (
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard
              title="订阅转化预估"
              value={formatPercent(pm.estimatedSubscriptionRate)}
              change={null}
              icon={<MonetizationOnIcon />}
              color="#f59e0b"
            />
          </Grid>
        )}
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="推荐触发概率"
            value={formatPercent(pm.recommendationBoostProbability)}
            change={null}
            icon={<TrendingUpIcon />}
            color="#10b981"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard
            title="留存质量评分"
            value={formatPercent(pm.retentionQualityScore)}
            change={null}
            icon={<AssessmentIcon />}
            color="#6366f1"
          />
        </Grid>
        {/* 次要平台指标 */}
        {result.platform === 'fanqie' ? (
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard
              title="订阅转化预估"
              value={formatPercent(pm.estimatedSubscriptionRate)}
              change={null}
              icon={<MonetizationOnIcon />}
              color="#ef4444"
            />
          </Grid>
        ) : (
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard
              title="广告收益指数"
              value={pm.estimatedAdRevenueIndex.toFixed(1)}
              change={null}
              icon={<AdsClickIcon />}
              color="#ef4444"
            />
          </Grid>
        )}
      </Grid>

      {/* 图表区域 */}
      <Grid container spacing={2}>
        {/* 留存曲线 */}
        <Grid item xs={12} lg={8}>
          <RetentionChart data={result.chapterRetention} />
        </Grid>

        {/* 流量分布 */}
        <Grid item xs={12} lg={4}>
          <TrafficDistribution data={result.trafficDistribution} platform={result.platform} />
        </Grid>

        {/* 趋势图 */}
        <Grid item xs={12}>
          <TrendChart
            data7Days={result.trend7Days}
            data14Days={result.trend14Days}
            data30Days={result.trend30Days}
          />
        </Grid>

        {/* 章节互动 */}
        <Grid item xs={12}>
          <ChapterAnalysis data={result.chapterRetention} />
        </Grid>
      </Grid>
    </Box>
  );
}
