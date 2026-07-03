import type { ReactNode } from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface ReportSectionProps {
  title: string;
  icon?: ReactNode;
  color?: string;
  children: ReactNode;
}

export default function ReportSection({
  title,
  icon,
  color = '#6366f1',
  children,
}: ReportSectionProps): JSX.Element {
  return (
    <Card
      sx={{
        border: `1px solid ${color}20`,
        position: 'relative',
        overflow: 'hidden',
        mb: 2,
      }}
    >
      {/* 左侧色条 */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: color,
        }}
      />

      <CardContent sx={{ pl: 4 }}>
        <Box className="flex items-center gap-2 mb-2">
          {icon && (
            <Box sx={{ color }}>{icon}</Box>
          )}
          <Typography variant="h6" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
            {title}
          </Typography>
        </Box>
        {children}
      </CardContent>
    </Card>
  );
}
