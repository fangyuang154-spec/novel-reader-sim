import { Card, CardContent, Typography, Box } from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { ChapterMetric } from '../../types/simulation';
import { CHART_COLORS } from '../../constants';

interface ChapterAnalysisProps {
  data: ChapterMetric[];
}

export default function ChapterAnalysis({ data }: ChapterAnalysisProps): JSX.Element {
  const commentsData = data.map((m) => ({
    chapter: `Ch${m.chapterIndex}`,
    comments: m.comments,
    paragraphComments: m.paragraphComments,
    reminders: m.reminders,
  }));

  return (
    <Card sx={{ borderColor: `${CHART_COLORS.accent}20` }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ color: '#e2e8f0' }}>
          章节互动分析
        </Typography>
        <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
          每章评论数、段评次数、催更次数
        </Typography>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={commentsData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,102,241,0.1)" />
            <XAxis
              dataKey="chapter"
              tick={{ fill: '#94a3b8', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(99,102,241,0.2)' }}
            />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={{ stroke: 'rgba(99,102,241,0.2)' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a1a2e',
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: '8px',
                color: '#e2e8f0',
              }}
            />
            <Bar dataKey="comments" name="评论数" radius={[4, 4, 0, 0]}>
              {commentsData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS.primary} />
              ))}
            </Bar>
            <Bar dataKey="paragraphComments" name="段评次数" radius={[4, 4, 0, 0]}>
              {commentsData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS.secondary} />
              ))}
            </Bar>
            <Bar dataKey="reminders" name="催更数" radius={[4, 4, 0, 0]}>
              {commentsData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS.accent} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
