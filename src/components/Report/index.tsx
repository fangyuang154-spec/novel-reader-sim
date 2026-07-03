import { useRef } from 'react';
import {
  Box,
  Typography,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Card,
  CardContent,
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import WarningIcon from '@mui/icons-material/Warning';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import PeopleIcon from '@mui/icons-material/People';
import ReportSection from './ReportSection';
import PDFExportButton from './PDFExportButton';
import type { AIAnalysisReport } from '../../types/report';
import type { SimulationResult } from '../../types/simulation';
import { formatPercent, severityColor, priorityColor, formatFullDate } from '../../utils';
import { CHART_COLORS } from '../../constants';

interface ReportViewProps {
  report: AIAnalysisReport;
  result: SimulationResult;
}

export default function ReportView({ report, result }: ReportViewProps): JSX.Element {
  const reportRef = useRef<HTMLDivElement>(null);

  return (
    <Box className="slide-up">
      {/* 报告头部 */}
      <Box className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <Box>
          <Typography variant="h4" sx={{ color: '#e2e8f0', fontWeight: 700 }}>
            DeepSeek V4 Pro 综合分析报告
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
            {report.novelTitle} · {formatFullDate(report.generatedAt)}
          </Typography>
        </Box>
        <Box className="flex gap-2">
          <Chip
            label={`${result.mode} 模式`}
            size="small"
            sx={{
              bgcolor: 'rgba(99,102,241,0.15)',
              color: '#818cf8',
            }}
          />
          <PDFExportButton
            targetRef={reportRef}
            fileName={`${report.novelTitle}-分析报告`}
            label="导出 PDF"
          />
        </Box>
      </Box>

      <Divider sx={{ mb: 3, borderColor: 'rgba(99,102,241,0.15)' }} />

      {/* 报告内容（PDF 导出目标） */}
      <Box ref={reportRef} id="report-content" sx={{ pb: 4 }}>
        {/* 数据概览 */}
        <ReportSection
          title="核心数据概览"
          color={CHART_COLORS.primary}
          icon={<StarIcon />}
        >
          <Grid container spacing={2}>
            {[
              { label: '阅读人数', value: result.totalReaders.toLocaleString() },
              { label: '整体读完率', value: formatPercent(result.overallCompletionRate) },
              { label: '加入书架率', value: formatPercent(result.addToBookshelfRate) },
              { label: '催更率', value: formatPercent(result.reminderRate) },
              { label: '评论率', value: formatPercent(result.commentRate) },
              { label: '模拟模式', value: `${result.mode} 模式` },
            ].map((item) => (
              <Grid item xs={6} sm={4} md={2} key={item.label}>
                <Card
                  sx={{ backgroundColor: 'rgba(99,102,241,0.05)', border: 'none', textAlign: 'center' }}
                >
                  <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>
                      {item.label}
                    </Typography>
                    <Typography variant="h6" sx={{ color: '#e2e8f0', fontWeight: 700 }}>
                      {item.value}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </ReportSection>

        {/* 亮点分析 */}
        <ReportSection
          title="亮点分析"
          color="#10b981"
          icon={<StarIcon />}
        >
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
            {report.highlights.summary}
          </Typography>
          {report.highlights.items.map((item, idx) => (
            <Box key={idx} sx={{ mb: 2 }}>
              <Box className="flex items-center gap-2 mb-1">
                <Typography variant="subtitle1" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                  {item.title}
                </Typography>
                <Chip
                  label={`${item.score}/10`}
                  size="small"
                  sx={{
                    backgroundColor: 'rgba(16,185,129,0.15)',
                    color: '#34d399',
                    fontWeight: 700,
                  }}
                />
                <Box sx={{ flex: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={item.score * 10}
                    sx={{
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: 'rgba(16,185,129,0.1)',
                      '& .MuiLinearProgress-bar': {
                        backgroundColor: '#10b981',
                      },
                    }}
                  />
                </Box>
              </Box>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                {item.description}
              </Typography>
            </Box>
          ))}
        </ReportSection>

        {/* 风险分析 */}
        <ReportSection
          title="风险点分析"
          color="#ef4444"
          icon={<WarningIcon />}
        >
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
            {report.risks.summary}
          </Typography>
          {report.risks.items.map((item, idx) => (
            <Alert
              key={idx}
              severity={
                item.severity === 'high'
                  ? 'error'
                  : item.severity === 'medium'
                    ? 'warning'
                    : 'info'
              }
              sx={{
                mb: 1,
                backgroundColor:
                  item.severity === 'high'
                    ? 'rgba(239,68,68,0.1)'
                    : item.severity === 'medium'
                      ? 'rgba(245,158,11,0.1)'
                      : 'rgba(99,102,241,0.1)',
                border: `1px solid ${severityColor(item.severity)}30`,
                '& .MuiAlert-icon': { color: severityColor(item.severity) },
              }}
            >
              <Typography variant="subtitle2" sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                {item.title}
              </Typography>
              <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                {item.description}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
                建议：{item.mitigation}
              </Typography>
            </Alert>
          ))}
        </ReportSection>

        {/* 读者分层 */}
        <ReportSection
          title="读者分层分析"
          color="#f59e0b"
          icon={<PeopleIcon />}
        >
          <Grid container spacing={2}>
            {report.readerSegmentation.map((seg, idx) => (
              <Grid item xs={12} md={4} key={idx}>
                <Card
                  sx={{
                    backgroundColor: 'rgba(245,158,11,0.05)',
                    border: '1px solid rgba(245,158,11,0.15)',
                    height: '100%',
                  }}
                >
                  <CardContent>
                    <Box className="flex items-center justify-between mb-2">
                      <Typography
                        variant="subtitle1"
                        sx={{ color: '#e2e8f0', fontWeight: 600 }}
                      >
                        {seg.readerType}
                      </Typography>
                      <Chip
                        label={formatPercent(seg.percentage, 0)}
                        size="small"
                        sx={{
                          backgroundColor: 'rgba(245,158,11,0.2)',
                          color: '#fbbf24',
                          fontWeight: 600,
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{ color: '#94a3b8', mb: 1 }}
                    >
                      {seg.characteristics}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: '#64748b', display: 'block' }}
                    >
                      留存率：{formatPercent(seg.retentionRate)}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: '#f59e0b', fontStyle: 'italic' }}
                    >
                      💡 {seg.insight}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </ReportSection>

        {/* 留存拐点 */}
        <ReportSection
          title="留存拐点分析"
          color="#a855f7"
          icon={<TrendingDownIcon />}
        >
          <Card
            sx={{
              backgroundColor: 'rgba(168,85,247,0.05)',
              border: '1px solid rgba(168,85,247,0.15)',
            }}
          >
            <CardContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" sx={{ color: '#94a3b8' }}>
                    拐点位置
                  </Typography>
                  <Typography variant="h5" sx={{ color: '#e2e8f0', fontWeight: 700 }}>
                    第 {report.retentionInflection.chapterIndex} 章
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#94a3b8', mt: 1 }}>
                    {report.retentionInflection.description}
                  </Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Box className="flex gap-4 mb-3">
                    <Box className="text-center">
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        拐点前
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{ color: '#10b981', fontWeight: 700 }}
                      >
                        {formatPercent(report.retentionInflection.beforeRetention)}
                      </Typography>
                    </Box>
                    <Box className="flex items-center">
                      <TrendingDownIcon sx={{ color: '#ef4444' }} />
                    </Box>
                    <Box className="text-center">
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        拐点后
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{ color: '#ef4444', fontWeight: 700 }}
                      >
                        {formatPercent(report.retentionInflection.afterRetention)}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography variant="body2" sx={{ color: '#94a3b8' }}>
                    原因：{report.retentionInflection.causeAnalysis}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </ReportSection>

        {/* 优化建议 */}
        <ReportSection
          title="优化建议"
          color="#10b981"
          icon={<LightbulbIcon />}
        >
          <List>
            {report.optimizationSuggestions.map((suggestion, idx) => (
              <ListItem
                key={idx}
                sx={{
                  mb: 1,
                  backgroundColor: 'rgba(16,185,129,0.03)',
                  borderRadius: 2,
                  border: '1px solid rgba(16,185,129,0.1)',
                }}
              >
                <ListItemIcon>
                  <Chip
                    label={suggestion.priority}
                    size="small"
                    sx={{
                      backgroundColor: `${priorityColor(suggestion.priority)}20`,
                      color: priorityColor(suggestion.priority),
                      fontWeight: 700,
                      minWidth: 40,
                    }}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography sx={{ color: '#e2e8f0', fontWeight: 600 }}>
                      {suggestion.title}
                    </Typography>
                  }
                  secondary={
                    <Box component="span">
                      <Typography
                        variant="body2"
                        sx={{ color: '#94a3b8', display: 'block' }}
                      >
                        {suggestion.description}
                      </Typography>
                      <Box className="flex gap-3 mt-1">
                        <Typography variant="caption" sx={{ color: '#10b981' }}>
                          预期效果：{suggestion.expectedEffect}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b' }}>
                          适用范围：{suggestion.targetChapters}
                        </Typography>
                      </Box>
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        </ReportSection>
      </Box>
    </Box>
  );
}
