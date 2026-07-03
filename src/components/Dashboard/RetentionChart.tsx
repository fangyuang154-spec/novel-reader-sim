import { Card, CardContent, Typography, Box } from '@mui/material';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { ChapterMetric } from '../../types/simulation';
import { CHART_COLORS } from '../../constants';

interface RetentionChartProps {
  data: ChapterMetric[];
}

export default function RetentionChart({ data }: RetentionChartProps): JSX.Element {
  const chartData = data.map((m) => ({
    chapter: `第${m.chapterIndex}章`,
    readers: m.readers,
    retention: Math.round(m.completionRate * 100),
    bookshelf: m.addToBookshelf,
  }));

  return (
    <Card sx={{ borderColor: `${CHART_COLORS.primary}20` }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ color: '#e2e8f0' }}>
          章节留存曲线
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
          逐章阅读人数变化，展示读者的流失趋势
        </Typography>

        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorRetention" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" />
            <XAxis
              dataKey="chapter"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(99,102,241,0.2)' }}
            />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(99,102,241,0.2)' }}
              tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1a2e',
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: '8px',
                color: '#e2e8f0',
              }}
            />
            <Area
              type="monotone"
              dataKey="readers"
              stroke={CHART_COLORS.primary}
              fillOpacity={1}
              fill="url(#colorRetention)"
              name="阅读人数"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>

        <Box className="flex gap-4 justify-center mt-2">
          <Box className="flex items-center gap-1">
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: CHART_COLORS.primary }} />
            <Typography variant="caption" sx={{ color: '#94a3b8' }}>
              阅读人数
            </Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
