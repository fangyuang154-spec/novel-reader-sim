import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  Divider,
  IconButton,
  Tooltip,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import FileDropZone, { type ParsedNovelData } from './FileDropZone';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import type { NovelInput, NovelBasicInfo, OutlineItem, ChapterContent } from '../types/novel';
import { parseOutline } from '../types/novel';
import type { SimulationMode, SimulationConfig } from '../types/simulation';
import { A_MODE_PRECISION_OPTIONS } from '../types/simulation';
import type { PlatformType } from '../types/persona';
import { PLATFORM_INFO } from '../types/persona';
import { MODE_DESCRIPTIONS, SIMULATION_DEFAULTS } from '../constants';

interface InputFormProps {
  onSubmit: (config: SimulationConfig) => void;
  isRunning: boolean;
}

export default function InputForm({ onSubmit, isRunning }: InputFormProps): JSX.Element {
  // 基本信息
  const [basicInfo, setBasicInfo] = useState<NovelBasicInfo>({
    title: '',
    author: '',
    genre: '',
    targetAudience: '',
    wordCount: 100,
    serialStatus: '连载中',
  });

  // 大纲输入模式：json / markdown
  const [outlineMode, setOutlineMode] = useState<'json' | 'markdown' | 'manual'>('manual');
  const [outlineText, setOutlineText] = useState('');
  const [manualOutlines, setManualOutlines] = useState<OutlineItem[]>([
    { chapterIndex: 1, title: '', summary: '' },
  ]);

  // 前三章正文
  const [chapters, setChapters] = useState<ChapterContent[]>([
    { chapterIndex: 1, title: '第一章', content: '' },
    { chapterIndex: 2, title: '第二章', content: '' },
    { chapterIndex: 3, title: '第三章', content: '' },
  ]);

  // 模拟配置
  const [mode, setMode] = useState<SimulationMode>(SIMULATION_DEFAULTS.defaultMode);
  const [precision, setPrecision] = useState(SIMULATION_DEFAULTS.defaultPrecision);
  const [platform, setPlatform] = useState<PlatformType>(SIMULATION_DEFAULTS.defaultPlatform);

  // 验证错误
  const [errors, setErrors] = useState<string[]>([]);

  /** 校验表单 */
  const validate = (): boolean => {
    const errs: string[] = [];
    if (!basicInfo.title.trim()) errs.push('请输入书名');
    if (!basicInfo.author.trim()) errs.push('请输入作者');
    if (!basicInfo.genre.trim()) errs.push('请输入类型/标签');

    if (outlineMode === 'manual') {
      const validOutlines = manualOutlines.filter((o) => o.title.trim());
      if (validOutlines.length === 0) errs.push('请至少添加一条章节大纲');
    } else {
      const parsed = parseOutline(outlineText);
      if (parsed.length === 0) errs.push('大纲格式不正确或为空');
    }

    const filledChapters = chapters.filter((c) => c.content.trim());
    if (filledChapters.length === 0) errs.push('请至少填写第一章正文');

    setErrors(errs);
    return errs.length === 0;
  };

  /** 提交 */
  const handleSubmit = (): void => {
    if (!validate()) return;

    let outline: OutlineItem[];
    if (outlineMode === 'manual') {
      outline = manualOutlines
        .filter((o) => o.title.trim())
        .map((o, i) => ({ ...o, chapterIndex: i + 1 }));
    } else {
      outline = parseOutline(outlineText);
    }

    const novelInput: NovelInput = {
      basicInfo,
      outline,
      chapters: chapters
        .filter((c) => c.content.trim())
        .map((c, i) => ({ ...c, chapterIndex: i + 1 })),
    };

    onSubmit({ mode, precision, novelInput, platform });
  };

  /** 处理文件拖拽解析结果，自动填表 */
  const handleFileParsed = (data: ParsedNovelData): void => {
    setBasicInfo({
      title: data.title,
      author: data.author,
      genre: data.genre,
      targetAudience: data.targetAudience,
      wordCount: data.wordCount,
      serialStatus: data.serialStatus === '已完结' ? '已完结' : '连载中',
    });

    // 自动填充大纲
    if (data.outline.length > 0) {
      setOutlineMode('manual');
      setManualOutlines(
        data.outline.map((o) => ({
          chapterIndex: o.chapterIndex,
          title: o.title,
          summary: o.summary,
        }))
      );
    }

    // 自动填充前三章
    if (data.chapters.length > 0) {
      setChapters(
        data.chapters.map((c, i) => ({
          chapterIndex: i + 1,
          title: c.title || `第${i + 1}章`,
          content: c.content,
        }))
      );
    }

    setErrors([]);
  };

  /** 添加手动大纲 */
  const addManualOutline = (): void => {
    setManualOutlines([
      ...manualOutlines,
      { chapterIndex: manualOutlines.length + 1, title: '', summary: '' },
    ]);
  };

  /** 修改手动大纲 */
  const updateManualOutline = (
    index: number,
    field: keyof OutlineItem,
    value: string
  ): void => {
    const updated = [...manualOutlines];
    updated[index] = { ...updated[index], [field]: value };
    setManualOutlines(updated);
  };

  /** 删除手动大纲 */
  const removeManualOutline = (index: number): void => {
    setManualOutlines(manualOutlines.filter((_, i) => i !== index));
  };

  return (
    <Card sx={{ maxWidth: 900, mx: 'auto', p: 2 }}>
      <CardContent>
        {/* 标题 */}
        <Box className="text-center mb-6">
          <Typography variant="h4" className="gradient-text" gutterBottom>
            网文读者行为模拟
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8' }}>
            输入作品信息，AI 将模拟不同类型读者的行为并生成数据看板与分析报告
          </Typography>
        </Box>

        {/* 文件拖拽上传 */}
        <FileDropZone onParsed={handleFileParsed} />

        {/* 分隔 */}
        <Divider sx={{ my: 3, borderColor: 'rgba(99,102,241,0.15)' }}>

          <Chip label="或手动填写" size="small" variant="outlined" sx={{ color: '#64748b', borderColor: '#374151' }} />
        </Divider>        {/* 验证错误 */}
        {errors.length > 0 && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrors([])}>
            {errors.map((e, i) => (
              <div key={i}>{e}</div>
            ))}
          </Alert>
        )}

        {/* 模拟模式选择 */}
        <Typography variant="h6" gutterBottom sx={{ color: '#818cf8' }}>
          模拟配置
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth>
              <InputLabel>目标平台</InputLabel>
              <Select
                value={platform}
                label="目标平台"
                onChange={(e) => setPlatform(e.target.value as PlatformType)}
              >
                {Object.entries(PLATFORM_INFO).map(([key, info]) => (
                  <MenuItem key={key} value={key}>
                    <Box>
                      <Typography variant="body1" fontWeight={600}>
                        {info.fullName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {info.description}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={5}>
            <FormControl fullWidth>
              <InputLabel>模拟模式</InputLabel>
              <Select
                value={mode}
                label="模拟模式"
                onChange={(e) => setMode(e.target.value as SimulationMode)}
              >
                {Object.entries(MODE_DESCRIPTIONS).map(([key, val]) => (
                  <MenuItem key={key} value={key}>
                    <Box>
                      <Typography variant="body1" fontWeight={600}>
                        {val.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {val.desc}（{val.apiCalls}）
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}>
            {mode === 'A' ? (
              <FormControl fullWidth>
                <InputLabel>精度（画像数）</InputLabel>
                <Select
                  value={precision}
                  label="精度（画像数）"
                  onChange={(e) => setPrecision(Number(e.target.value))}
                >
                  {A_MODE_PRECISION_OPTIONS.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt} 个画像
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ) : (
              <TextField
                fullWidth
                label="精度"
                value={mode === 'C' ? '1000条虚拟数据' : '40画像+外推1000'}
                disabled
              />
            )}
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, borderColor: 'rgba(99,102,241,0.15)' }} />

        {/* 基本信息 */}
        <Typography variant="h6" gutterBottom sx={{ color: '#818cf8' }}>
          作品基本信息
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="书名"
              value={basicInfo.title}
              onChange={(e) => setBasicInfo({ ...basicInfo, title: e.target.value })}
              required
              placeholder="如：《仙逆》"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="作者"
              value={basicInfo.author}
              onChange={(e) => setBasicInfo({ ...basicInfo, author: e.target.value })}
              required
              placeholder="如：耳根"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="类型/标签"
              value={basicInfo.genre}
              onChange={(e) => setBasicInfo({ ...basicInfo, genre: e.target.value })}
              required
              placeholder="如：玄幻,修仙,热血"
              helperText="多个标签用逗号分隔"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="目标读者"
              value={basicInfo.targetAudience}
              onChange={(e) =>
                setBasicInfo({ ...basicInfo, targetAudience: e.target.value })
              }
              placeholder="如：25-35岁男性，偏好仙侠玄幻"
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <TextField
              fullWidth
              label="总字数（万）"
              type="number"
              value={basicInfo.wordCount}
              onChange={(e) =>
                setBasicInfo({ ...basicInfo, wordCount: Number(e.target.value) || 100 })
              }
              inputProps={{ min: 1 }}
            />
          </Grid>
          <Grid item xs={6} sm={3}>
            <FormControl fullWidth>
              <InputLabel>连载状态</InputLabel>
              <Select
                value={basicInfo.serialStatus}
                label="连载状态"
                onChange={(e) =>
                  setBasicInfo({
                    ...basicInfo,
                    serialStatus: e.target.value as '连载中' | '已完结',
                  })
                }
              >
                <MenuItem value="连载中">连载中</MenuItem>
                <MenuItem value="已完结">已完结</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Divider sx={{ my: 3, borderColor: 'rgba(99,102,241,0.15)' }} />

        {/* 大纲输入 */}
        <Typography variant="h6" gutterBottom sx={{ color: '#818cf8' }}>
          章节大纲
        </Typography>
        <Box sx={{ mb: 2 }}>
          <Box className="flex gap-2 mb-2">
            {(['manual', 'json', 'markdown'] as const).map((m) => (
              <Chip
                key={m}
                label={m === 'manual' ? '手动输入' : m === 'json' ? 'JSON' : 'Markdown'}
                onClick={() => setOutlineMode(m)}
                variant={outlineMode === m ? 'filled' : 'outlined'}
                color={outlineMode === m ? 'primary' : 'default'}
                size="small"
              />
            ))}
          </Box>

          {outlineMode === 'manual' ? (
            <Box>
              {manualOutlines.map((item, idx) => (
                <Box key={idx} className="flex items-start gap-2 mb-2">
                  <Typography
                    sx={{ minWidth: 40, pt: 2, color: '#6366f1', fontWeight: 600 }}
                  >
                    {idx + 1}.
                  </Typography>
                  <TextField
                    size="small"
                    label="章节标题"
                    value={item.title}
                    onChange={(e) => updateManualOutline(idx, 'title', e.target.value)}
                    sx={{ flex: 1 }}
                    placeholder="如：废柴开局"
                  />
                  <TextField
                    size="small"
                    label="概要"
                    value={item.summary}
                    onChange={(e) =>
                      updateManualOutline(idx, 'summary', e.target.value)
                    }
                    sx={{ flex: 2 }}
                    placeholder="一句话概要"
                  />
                  {manualOutlines.length > 1 && (
                    <Tooltip title="删除">
                      <IconButton
                        size="small"
                        onClick={() => removeManualOutline(idx)}
                        sx={{ mt: 0.5 }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              ))}
              <Button
                startIcon={<AddIcon />}
                onClick={addManualOutline}
                size="small"
                variant="outlined"
                sx={{ mt: 1 }}
              >
                添加章节
              </Button>
            </Box>
          ) : (
            <TextField
              fullWidth
              multiline
              rows={6}
              value={outlineText}
              onChange={(e) => setOutlineText(e.target.value)}
              placeholder={
                outlineMode === 'json'
                  ? '[\n  {"chapterIndex": 1, "title": "废柴开局", "summary": "主角出场，展现废柴处境..."},\n  ...\n]'
                  : '1. 废柴开局 - 主角出场，展现废柴处境\n2. 获得金手指 - 意外获得修炼至宝\n3. 初露锋芒 - 第一次展现实力\n...'
              }
              InputProps={{
                sx: { fontFamily: 'monospace', fontSize: '0.85rem' },
              }}
            />
          )}
        </Box>

        <Divider sx={{ my: 3, borderColor: 'rgba(99,102,241,0.15)' }} />

        {/* 前三章正文 */}
        <Typography variant="h6" gutterBottom sx={{ color: '#818cf8' }}>
          前三章正文
        </Typography>
        {chapters.map((ch, idx) => (
          <Box key={idx} sx={{ mb: 2 }}>
            <TextField
              fullWidth
              label={`第${idx + 1}章 标题`}
              value={ch.title}
              onChange={(e) => {
                const updated = [...chapters];
                updated[idx] = { ...updated[idx], title: e.target.value };
                setChapters(updated);
              }}
              size="small"
              sx={{ mb: 1 }}
            />
            <TextField
              fullWidth
              multiline
              rows={5}
              value={ch.content}
              onChange={(e) => {
                const updated = [...chapters];
                updated[idx] = { ...updated[idx], content: e.target.value };
                setChapters(updated);
              }}
              placeholder={`请输入第${idx + 1}章正文内容...（建议至少200字以获得更准确的分析）`}
            />
          </Box>
        ))}

        {/* 提交按钮 */}
        <Box className="text-center mt-5">
          <Button
            variant="contained"
            size="large"
            startIcon={<PlayArrowIcon />}
            onClick={handleSubmit}
            disabled={isRunning}
            sx={{
              px: 6,
              py: 1.5,
              fontSize: '1.05rem',
              background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #818cf8 0%, #6366f1 100%)',
              },
              '&:disabled': {
                background: '#374151',
                color: '#6b7280',
              },
            }}
          >
            {isRunning ? '模拟运行中...' : '开始模拟'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
