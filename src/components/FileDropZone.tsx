import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import mammoth from 'mammoth';
import {
  Box,
  Typography,
  LinearProgress,
  Alert,
  IconButton,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloseIcon from '@mui/icons-material/Close';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { DEEPSEEK_CONFIG } from '../constants';

/** AI 解析结果 */
export interface ParsedNovelData {
  title: string;
  author: string;
  genre: string;
  targetAudience: string;
  wordCount: number;
  serialStatus: string;
  outline: { chapterIndex: number; title: string; summary: string }[];
  chapters: { chapterIndex: number; title: string; content: string }[];
}

interface FileDropZoneProps {
  onParsed: (data: ParsedNovelData) => void;
}

export default function FileDropZone({ onParsed }: FileDropZoneProps): JSX.Element {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const parseFile = useCallback(
    async (file: File) => {
      setFileName(file.name);
      setIsParsing(true);
      setError(null);

      try {
        // 根据文件类型读取内容
        let text: string;
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();

        if (ext === '.docx') {
          const arrayBuffer = await file.arrayBuffer();
          const result = await mammoth.extractRawText({ arrayBuffer });
          text = result.value;
          if (!text.trim()) {
            throw new Error('无法从 docx 中提取文字，文件可能为空或仅含图片');
          }
        } else {
          text = await file.text();
          if (!text.trim()) {
            throw new Error('文件内容为空');
          }
        }

        // 调用 DeepSeek 解析
        const parsed = await callAIParser(text);
        onParsed(parsed);
      } catch (e) {
        setError(e instanceof Error ? e.message : '解析失败');
        setFileName(null);
      } finally {
        setIsParsing(false);
      }
    },
    [onParsed]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);

      const file = e.dataTransfer.files[0];
      if (!file) return;

      const allowed = ['.txt', '.md', '.markdown', '.docx'];
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();

      if (!allowed.includes(ext)) {
        setError(`不支持的文件格式：${ext}，请上传 .txt / .md / .docx 文件`);
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        setError('文件过大，请控制在 2MB 以内');
        return;
      }

      parseFile(file);
    },
    [parseFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  return (
    <Box sx={{ mb: 3 }}>
      <AnimatePresence mode="wait">
        {!isParsing && !fileName && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            style={{
              border: `2px dashed ${isDragOver ? '#818cf8' : '#374151'}`,
              borderRadius: 12,
              padding: '32px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              backgroundColor: isDragOver
                ? 'rgba(99, 102, 241, 0.08)'
                : 'rgba(30, 41, 59, 0.3)',
              transition: 'all 0.2s ease',
            }}
          >
            <motion.div
              animate={isDragOver ? { y: [0, -6, 0] } : {}}
              transition={{ repeat: Infinity, duration: 1 }}
            >
              <CloudUploadIcon
                sx={{
                  fontSize: 48,
                  color: isDragOver ? '#818cf8' : '#475569',
                  mb: 1,
                }}
              />
            </motion.div>

            <Typography variant="body1" sx={{ color: '#e2e8f0', mb: 0.5 }}>
              {isDragOver ? '✨ 松手即可上传' : '📂 拖拽稿件文件到此处'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              支持 .txt / .md / .docx · AI 自动识别书名、作者、类型、大纲、章节
            </Typography>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 解析中 */}
      {isParsing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl border border-indigo-500/30 bg-indigo-900/10 p-6 text-center"
        >
          <AutoAwesomeIcon
            sx={{ fontSize: 32, color: '#818cf8', mb: 1 }}
            className="pulse-glow"
          />
          <Typography variant="body1" sx={{ color: '#e2e8f0', mb: 1 }}>
            🤖 AI 正在解析「{fileName}」...
          </Typography>
          <LinearProgress
            sx={{
              maxWidth: 300,
              mx: 'auto',
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(99,102,241,0.1)',
              '& .MuiLinearProgress-bar': {
                background: 'linear-gradient(90deg, #6366f1, #818cf8)',
                borderRadius: 2,
              },
            }}
          />
          <Typography variant="caption" sx={{ color: '#64748b', mt: 1, display: 'block' }}>
            正在识别书名、作者、类型、大纲结构、章节内容...
          </Typography>
        </motion.div>
      )}

      {/* 错误提示 */}
      {error && (
        <Alert
          severity="error"
          sx={{ mt: 2 }}
          action={
            <IconButton size="small" onClick={() => setError(null)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          }
        >
          {error}
        </Alert>
      )}
    </Box>
  );
}

/** 调用 DeepSeek 解析文件内容 */
async function callAIParser(text: string): Promise<ParsedNovelData> {
  const prompt = `你是一个网文稿件解析器。请分析以下文本，提取出结构化信息。

要求：
1. 识别作品元信息：书名(title)、作者(author)、类型/标签(genre)、目标读者(targetAudience)、预估总字数(wordCount，数字)、连载状态(serialStatus，只能是"连载中"或"已完结")
2. 识别章节大纲：每个章节的标题和一句话概要，输出为 outline 数组，每项包含 chapterIndex、title、summary
3. 识别章节正文：如果能找到分章标记，提取前三章的正文内容。如果找不到分章，将全书文本内容合理切分为三章。输出为 chapters 数组，每项包含 chapterIndex、title、content
4. 如果原文缺少某些信息（如作者没写），你根据内容合理推断补全

请严格输出以下 JSON 格式，不要添加任何解释或 markdown 标记：

{
  "title": "作品名",
  "author": "作者名",
  "genre": "类型标签，用逗号分隔",
  "targetAudience": "目标读者描述",
  "wordCount": 100,
  "serialStatus": "连载中",
  "outline": [
    { "chapterIndex": 1, "title": "第1章标题", "summary": "一句话概要" }
  ],
  "chapters": [
    { "chapterIndex": 1, "title": "第1章", "content": "正文内容..." }
  ]
}

以下是需要解析的文本：

${text.slice(0, 15000)}`;

  const response = await fetch(`${DEEPSEEK_CONFIG.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DEEPSEEK_CONFIG.apiKey}`,
    },
    body: JSON.stringify({
      model: DEEPSEEK_CONFIG.model,
      messages: [
        { role: 'system', content: '你是专业的网文稿件解析助手，只输出JSON，不输出任何其他内容。' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 8000,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI 解析失败：${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('AI 返回格式异常，请重试');
  }

  const parsed = JSON.parse(jsonMatch[0]);

  return {
    title: parsed.title || '未命名作品',
    author: parsed.author || '未知作者',
    genre: parsed.genre || '其他',
    targetAudience: parsed.targetAudience || '通用读者',
    wordCount: Number(parsed.wordCount) || 100,
    serialStatus: parsed.serialStatus === '已完结' ? '已完结' : '连载中',
    outline: Array.isArray(parsed.outline) ? parsed.outline : [],
    chapters: Array.isArray(parsed.chapters)
      ? parsed.chapters.slice(0, 3).map((c: any, i: number) => ({
          chapterIndex: i + 1,
          title: c.title || `第${i + 1}章`,
          content: c.content || '',
        }))
      : [],
  };
}
