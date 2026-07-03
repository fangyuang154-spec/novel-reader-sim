import { Card, CardContent, Typography, Box } from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { TrafficDistribution as TrafficDistributionType } from '../../types/simulation';
import type { PlatformType } from '../../types/persona';
import { PLATFORM_INFO, PLATFORM_TRAFFIC_CONFIGS } from '../../types/persona';
import { TRAFFIC_COLORS } from '../../constants';

interface TrafficDistributionProps {
  data: TrafficDistributionType;
  platform: PlatformType;
}

export default function TrafficDistribution({
  data,
  platform,
}: TrafficDistributionProps): JSX.Element {
  const platformInfo = PLATFORM_INFO[platform];
  // 使用平台特定的渠道标签
  const channelLabels = PLATFORM_TRAFFIC_CONFIGS[platform]?.channelLabels ?? {};

  const chartData = Object.entries(data)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({
      name: channelLabels[key] || key,
      value,
      color: TRAFFIC_COLORS[key] || '#94a3b8',
    }));

  return (
    <Card sx={{ borderColor: `${TRAFFIC_COLORS.bookstore}20` }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ color: '#e2e8f0' }}>
          流量来源分布
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
          对标{platformInfo.fullName}后台流量分布
        </Typography>

        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1a2e',
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: '8px',
                color: '#e2e8f0',
              }}
              formatter={(value: number) => `${value}%`}
            />
            <Legend
              formatter={(value: string) => (
                <span style={{ color: '#94a3b8' }}>{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
