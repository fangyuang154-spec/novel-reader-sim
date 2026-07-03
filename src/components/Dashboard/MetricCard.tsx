import { Card, CardContent, Typography, Box } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { formatChange, formatPercent } from '../../utils';

interface MetricCardProps {
  title: string;
  value: string;
  change?: number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

export default function MetricCard({
  title,
  value,
  change,
  icon,
  color,
  subtitle,
}: MetricCardProps): JSX.Element {
  const showChange = change !== undefined && change !== null && !isNaN(change);

  return (
    <Card
      className="card-hover"
      sx={{
        border: `1px solid ${color}20`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部色条 */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, ${color}, transparent)`,
        }}
      />

      <CardContent sx={{ pt: 3 }}>
        <Box className="flex items-center justify-between mb-2">
          <Typography variant="body2" sx={{ color: '#94a3b8', fontWeight: 500 }}>
            {title}
          </Typography>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${color}15`,
              color,
            }}
          >
            {icon}
          </Box>
        </Box>

        <Typography variant="h4" sx={{ fontWeight: 700, color: '#e2e8f0', mb: 0.5 }}>
          {value}
        </Typography>

        {subtitle && (
          <Typography variant="body2" sx={{ color: '#64748b', mb: 0.5 }}>
            {subtitle}
          </Typography>
        )}

        {showChange && (
          <Box className="flex items-center gap-1">
            {change > 0 ? (
              <TrendingUpIcon sx={{ fontSize: 16, color: '#10b981' }} />
            ) : change < 0 ? (
              <TrendingDownIcon sx={{ fontSize: 16, color: '#ef4444' }} />
            ) : null}
            <Typography
              variant="caption"
              sx={{
                color: change > 0 ? '#10b981' : change < 0 ? '#ef4444' : '#94a3b8',
                fontWeight: 600,
              }}
            >
              {formatChange(change).text} 环比
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
