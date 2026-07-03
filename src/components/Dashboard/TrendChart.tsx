import { useState } from 'react';
import { Card, CardContent, Typography, Box, ToggleButtonGroup, ToggleButton } from '@mui/material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { TrendDataPoint } from '../../types/simulation';
import { CHART_COLORS } from '../../constants';

interface TrendChartProps {
  data7Days: TrendDataPoint[];
  data14Days: TrendDataPoint[];
  data30Days: TrendDataPoint[];
}

type Period = '7' | '14' | '30';

export default function TrendChart({
  data7Days,
  data14Days,
  data30Days,
}: TrendChartProps): JSX.Element {
  const [period, setPeriod] = useState<Period>('7');

  const getData = (): TrendDataPoint[] => {
    switch (period) {
      case '14':
        return data14Days;
      case '30':
        return data30Days;
      default:
        return data7Days;
    }
  };

  const chartData = getData().map((d) => ({
    date: d.date.slice(5), // MM-DD
    readers: d.readers,
    bookshelf: d.addToBookshelf,
    comments: d.comments,
    reminders: d.reminders,
  }));

  return (
    <Card sx={{ borderColor: `${CHART_COLORS.primary}20` }}>
      <CardContent>
        <Box className="flex items-center justify-between flex-wrap gap-2 mb-2">
          <Box>
            <Typography variant="h6" sx={{ color: '#e2e8f0' }}>
              趋势分析
            </Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>
              阅读行为随时间的趋势变化
            </Typography>
          </Box>
          <ToggleButtonGroup
            value={period}
            exclusive
            onChange={(_, val) => val && setPeriod(val as Period)}
            size="small"
            sx={{
              '& .MuiToggleButton-root': {
                color: '#94a3b8',
                borderColor: 'rgba(99,102,241,0.2)',
                '&.Mui-selected': {
                  color: '#e2e8f0',
                  backgroundColor: 'rgba(99,102,241,0.2)',
                },
              },
            }}
          >
            <ToggleButton value="7">7日</ToggleButton>
            <ToggleButton value="14">14日</ToggleButton>
            <ToggleButton value="30">30日</ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" />
            <XAxis
              dataKey="date"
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
            <Legend
              formatter={(value: string) => (
                <span style={{ color: '#94a3b8' }}>{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="readers"
              stroke={CHART_COLORS.primary}
              name="阅读人数"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="bookshelf"
              stroke={CHART_COLORS.secondary}
              name="加入书架"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="comments"
              stroke={CHART_COLORS.accent}
              name="评论数"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="reminders"
              stroke={CHART_COLORS.danger}
              name="催更数"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
