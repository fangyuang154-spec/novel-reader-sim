import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, LinearProgress, CircularProgress } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import BulletStream from './BulletStream';
import ReaderDeck from './ReaderDeck';
import LiveMetrics from './LiveMetrics';
import type { ReaderAction, ReaderCharacter } from '../../types/readerAction';
import { BULLET_COLORS } from '../../types/readerAction';
import type { SimulationConfig } from '../../types/simulation';
import { useSimulationStore } from '../../store/useSimulationStore';
import { simulationPipeline } from '../../services/SimulationPipeline';
import { liveCommentGenerator } from '../../services/LiveCommentGenerator';
import { pickRandomPersonas, type ReaderPersona } from '../../services/PersonaFactory';
import type { NovelInput } from '../../types/novel';
import { ROUTES } from '../../constants';

/** 人格 × 读者角色的映射 */
interface PersonaReaderSlot {
  readerIdx: number;
  readerId: string;
  persona: ReaderPersona;
}

/**
 * 基于独立人格的一对一评论生成版模拟
 * 核心变化：每个读者绑定独立人格，评论从预生成池获取
 */
function generatePersonaLiveActions(
  personaSlots: PersonaReaderSlot[],
  novelInput: NovelInput,
  addAction: (a: ReaderAction) => void,
  updateReader: (id: string, u: Partial<ReaderCharacter>) => void,
  onProgress: (p: number) => void
): void {
  let actionCount = 0;
  const totalActions = personaSlots.length * 5;
  const chapters = novelInput.outline;

  const getChapterInfo = (ch: number) => {
    const item = chapters[ch - 1];
    return {
      index: ch,
      title: item?.title ?? `第${ch}章`,
      summary: item?.summary ?? '',
    };
  };

  const scheduleNext = (slotIdx: number, chapter: number): void => {
    try {
    if (slotIdx >= personaSlots.length) {
      onProgress(100);
      return;
    }

    const slot = personaSlots[slotIdx];
    if (!slot) {
      setTimeout(() => scheduleNext(slotIdx + 1, 1), 30);
      return;
    }

    const { readerId, persona, readerIdx } = slot;
    const totalChapters = chapters?.length || 1;

      // 用该人格的行为概率决定弃书等行为
      const dropChance =
        persona.dropThreshold === 'easily'
          ? (persona.dropProbability || 0.3) * 1.2
          : persona.dropThreshold === 'moderate'
          ? (persona.dropProbability || 0.2)
          : (persona.dropProbability || 0.1) * 0.6;

      const commentChance = persona.commentProbability || 0.3;
      const remindChance = persona.remindProbability || 0.1;
      const bookshelfChance = persona.bookshelfProbability || 0.3;

      const tryGetComment = (actionType: string): string | null => {
        try { return liveCommentGenerator.getComment(persona.id, persona.typeLabel, chapter, actionType); } catch { return null; }
      };

    // ====== 第1章：开始阅读 ======
    if (chapter === 1) {
      updateReader(readerId, { status: 'reading', currentChapter: 1 });

      const startMsg = tryGetComment('start') ?? `（${persona.typeLabel}）开始阅读...`;

      addAction({
        id: `a-${actionCount++}`,
        timestamp: Date.now(),
        readerType: persona.typeLabel,
        readerName: persona.name,
        readerIndex,
        emoji: persona.emoji,
        action: 'start',
        chapter: 1,
        message: startMsg,
        color: BULLET_COLORS[persona.platformVibe] || '#818cf8',
      });

      onProgress(Math.round((actionCount / totalActions) * 100));
      setTimeout(() => scheduleNext(slotIdx, 2), 50 + Math.random() * 150);
      return;
    }

    // ====== 中章：可能弃文 / 反应 ======
    if (chapter > 1 && chapter < totalChapters) {
      if (Math.random() < Math.min(dropChance, 0.6)) {
        updateReader(readerId, { status: 'dropped', currentChapter: chapter });

        const dropMsg =
          tryGetComment('drop') ??
          (persona.dropThreshold === 'easily'
            ? `${persona.catchphrases[0] || '无语'}，${persona.name}弃了`
            : '不太合口味，先放放');

        addAction({
          id: `a-${actionCount++}`,
          timestamp: Date.now(),
          readerType: persona.typeLabel,
          readerName: persona.name,
          readerIndex,
          emoji: '💨',
          action: 'drop',
          chapter,
          message: dropMsg,
          color: BULLET_COLORS.drop,
        });
        onProgress(Math.round((actionCount / totalActions) * 100));
        setTimeout(() => scheduleNext(slotIdx + 1, 1), 30 + Math.random() * 80);
        return;
      }

      // 发表反应
      if (Math.random() < commentChance) {
        const reactMsg = tryGetComment('reaction');
        if (reactMsg) {
          addAction({
            id: `a-${actionCount++}`,
            timestamp: Date.now(),
            readerType: persona.typeLabel,
            readerName: persona.name,
            readerIndex,
            emoji: persona.emoji,
            action: 'reaction',
            chapter,
            message: reactMsg,
            color: BULLET_COLORS.reaction,
          });
        }
      }

      updateReader(readerId, { currentChapter: chapter });
      onProgress(Math.round((actionCount / totalActions) * 100));
      const delay = 80 + Math.random() * 180;
      setTimeout(() => scheduleNext(slotIdx, chapter + 1), delay);
      return;
    }

    // ====== 最后章 ======
    if (chapter >= totalChapters) {
      const finish = Math.random() > 0.12;
      if (finish) {
        updateReader(readerId, {
          status: Math.random() < bookshelfChance ? 'bookshelf' : 'finished',
          currentChapter: totalChapters,
        });

        if (Math.random() < bookshelfChance) {
          const shelfMsg = tryGetComment('bookshelf') ?? `${persona.catchphrases[0] || '收'}了`;
          addAction({
            id: `a-${actionCount++}`,
            timestamp: Date.now(),
            readerType: persona.typeLabel,
            readerName: persona.name,
            readerIndex,
            emoji: '⭐',
            action: 'bookshelf',
            chapter: totalChapters,
            message: shelfMsg,
            color: BULLET_COLORS.bookshelf,
          });
        }

        if (Math.random() < remindChance) {
          const remindMsg = tryGetComment('reminder') ?? '催更！';
          addAction({
            id: `a-${actionCount++}`,
            timestamp: Date.now(),
            readerName: persona.name,
            readerIndex,
            readerType: persona.typeLabel,
            emoji: '🔥',
            action: 'reminder',
            chapter: totalChapters,
            message: remindMsg,
            color: BULLET_COLORS.reminder,
          });
        }

        const finishMsg = tryGetComment('finish') ?? '追完了';
        addAction({
          id: `a-${actionCount++}`,
          timestamp: Date.now(),
          readerType: persona.typeLabel,
          readerName: persona.name,
          readerIndex,
          emoji: persona.emoji,
          action: 'finish',
          chapter: totalChapters,
          message: finishMsg,
          color: BULLET_COLORS.finish,
        });
      } else {
        updateReader(readerId, { status: 'dropped', currentChapter: totalChapters });
        const dropMsg = tryGetComment('drop') ?? '不太满意结局...';
        addAction({
          id: `a-${actionCount++}`,
          timestamp: Date.now(),
          readerType: persona.typeLabel,
          readerName: persona.name,
          readerIndex,
          emoji: '😴',
          action: 'drop',
          chapter: totalChapters,
          message: dropMsg,
          color: BULLET_COLORS.drop,
        });
      }

      onProgress(Math.round((actionCount / totalActions) * 100));
    }
    }
    } catch (e) {
      console.warn('[scheduleNext] exception for slot', slotIdx, e);
      setTimeout(() => scheduleNext(slotIdx + 1, 1), 100);
    }
  };

  // 启动所有读者（逐个延时，防止并发冲突）
  for (let i = 0; i < personaSlots.length; i++) {
    setTimeout(() => scheduleNext(i, 1), i * 120);
  }
}

export default function SimulationLive(): JSX.Element {
  const navigate = useNavigate();
  const store = useSimulationStore();

  const [readers, setReaders] = useState<ReaderCharacter[]>([]);
  const [actions, setActions] = useState<ReaderAction[]>([]);
  const [phase, setPhase] = useState<'idle' | 'generating' | 'running' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [genStatus, setGenStatus] = useState('');
  const personaSlotsRef = useRef<PersonaReaderSlot[]>([]);

  const totalSimulated = useRef(0);
  const finishedCount = useRef(0);
  const droppedCount = useRef(0);
  const bookshelfCount = useRef(0);
  const reminderCount = useRef(0);
  const [liveStats, setLiveStats] = useState({
    total: 0, finished: 0, dropped: 0, bookshelf: 0, reminder: 0,
    currentChapter: 0, totalChapters: 20,
  });

  const addAction = useCallback((action: ReaderAction) => {
    setActions((prev) => [...prev, action]);
  }, []);

  const updateReader = useCallback((id: string, update: Partial<ReaderCharacter>) => {
    setReaders((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, ...update };
        if (update.status === 'finished' || update.status === 'bookshelf') {
          if (r.status !== 'finished' && r.status !== 'bookshelf') {
            finishedCount.current++;
            if (update.status === 'bookshelf') bookshelfCount.current++;
          }
        } else if (update.status === 'dropped' && r.status !== 'dropped') {
          droppedCount.current++;
        }
        if (update.currentChapter) {
          totalSimulated.current = Math.max(totalSimulated.current, update.currentChapter);
        }
        return updated;
      })
    );
  }, []);

  // 监听统计变化
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveStats({
        total: readers.filter((r) => r.status !== 'waiting').length,
        finished: finishedCount.current,
        dropped: droppedCount.current,
        bookshelf: bookshelfCount.current,
        reminder: reminderCount.current,
        currentChapter: readers.reduce((max, r) => Math.max(max, r.currentChapter), 0),
        totalChapters: liveStats.totalChapters,
      });
    }, 500);
    return () => clearInterval(interval);
  }, [readers, liveStats.totalChapters]);

  const handleStart = useCallback(() => {
    if (!store.novelInput) {
      navigate(ROUTES.input);
      return;
    }

    const config: SimulationConfig = {
      mode: store.mode,
      precision: store.precision,
      novelInput: store.novelInput,
    };

    const totalChapters = store.novelInput.outline.length || 20;
    const readerCount = config.mode === 'C' ? 20 : config.mode === 'B' ? 30 : config.precision;

    // ===== 阶段 1: 挑选人格 + DeepSeek 预生成评论 =====
    setPhase('generating');
    setGenStatus('DeepSeek 正在为读者画像生成个性化评论...');

    const personas = pickRandomPersonas(readerCount);
    const slots: PersonaReaderSlot[] = personas.map((persona, idx) => ({
      readerIdx: idx,
      readerId: `reader-${persona.id}`,
      persona,
    }));
    personaSlotsRef.current = slots;

    const initReaders: ReaderCharacter[] = slots.map((s) => ({
      id: s.readerId,
      name: s.persona.name,
      type: s.persona.typeLabel,
      emoji: s.persona.emoji,
      traits: [s.persona.typeLabel, s.persona.platformVibe, `书龄${s.persona.readingAge}年`],
      status: 'waiting',
      currentChapter: 0,
      totalChapters,
    }));
    setReaders(initReaders);
    setActions([]);
    totalSimulated.current = 0;
    finishedCount.current = 0;
    droppedCount.current = 0;
    bookshelfCount.current = 0;
    reminderCount.current = 0;
    setLiveStats((s) => ({ ...s, totalChapters }));

    // DeepSeek 预生成（异步）
    liveCommentGenerator
      .preGenerate(store.novelInput!, personas)
      .then(() => {
        setGenStatus('评论生成完毕，开始模拟直播...');
        setTimeout(() => {
          setPhase('running');
          store.setIsRunning(true);

          generatePersonaLiveActions(
            slots,
            store.novelInput,
            addAction,
            updateReader,
            (p) => {
              setProgress(p);
              if (p >= 100) {
                setTimeout(async () => {
                  setGenStatus('直播完成，DeepSeek 正在生成数据报告...');
                  store.setProgress({ status: 'analyzing', stage: 'AI 正在生成报告...', percentage: 0, message: '' });
                  try {
                    const output = await simulationPipeline.execute(config, (prog) => store.setProgress(prog));
                    store.setResult(output.result);
                    store.setReport(output.report);
                    store.setIsRunning(false);
                    setPhase('done');
                    setTimeout(() => navigate(ROUTES.dashboard), 500);
                  } catch {
                    store.setIsRunning(false);
                    setPhase('done');
                  }
                }, 800);
              }
            }
          );
        }, 300);
      })
      .catch((err) => {
        console.warn('[Live] DeepSeek 预生成失败:', err);
        setGenStatus('预生成失败，使用默认评论...');
        setTimeout(() => {
          setPhase('running');
          store.setIsRunning(true);
          generatePersonaLiveActions(slots, store.novelInput, addAction, updateReader, (p) => {
            setProgress(p);
            if (p >= 100) {
              setTimeout(async () => {
                store.setProgress({ status: 'analyzing', stage: 'AI 正在生成报告...', percentage: 0, message: '' });
                try {
                  const output = await simulationPipeline.execute(config, (prog) => store.setProgress(prog));
                  store.setResult(output.result);
                  store.setReport(output.report);
                } catch {}
                store.setIsRunning(false);
                setPhase('done');
                setTimeout(() => navigate(ROUTES.dashboard), 500);
              }, 800);
            }
          });
        }, 500);
      });
  }, [store, navigate, addAction, updateReader]);

  // 自动开始
  useEffect(() => {
    if (phase === 'idle' && store.novelInput) {
      const timer = setTimeout(handleStart, 300);
      return () => clearTimeout(timer);
    }
  }, [phase, store.novelInput, handleStart]);

  return (
    <Box className="max-w-6xl mx-auto space-y-4">
      {/* 标题区 */}
      <Box className="text-center">
        <Typography variant="h5" className="gradient-text" gutterBottom>
          📺 AI 读者模拟直播
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          {phase === 'idle'
            ? '准备中...'
            : phase === 'generating'
            ? genStatus
            : phase === 'running'
            ? `${store.mode} 模式 · ${readers.length} 位读者正在阅读`
            : '模拟完成，正在生成报告...'}
        </Typography>
      </Box>

      {/* 进度条 */}
      {(phase === 'running' || phase === 'generating') && (
        <Box className="space-y-2">
          <LinearProgress
            variant={phase === 'generating' ? 'indeterminate' : 'determinate'}
            value={progress}
            sx={{
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(99,102,241,0.1)',
              '& .MuiLinearProgress-bar': {
                background: phase === 'generating'
                  ? 'linear-gradient(90deg, #f59e0b, #ef4444, #f59e0b)'
                  : 'linear-gradient(90deg, #6366f1, #818cf8, #f59e0b)',
                borderRadius: 2,
              },
            }}
          />
          {phase === 'generating' && (
            <Box className="flex items-center justify-center gap-2">
              <CircularProgress size={14} sx={{ color: '#f59e0b' }} />
              <Typography variant="caption" sx={{ color: '#f59e0b' }}>{genStatus}</Typography>
            </Box>
          )}
        </Box>
      )}

      {/* 实时指标 */}
      <LiveMetrics
        totalReaders={liveStats.total}
        finishedCount={liveStats.finished}
        droppedCount={liveStats.dropped}
        bookshelfCount={liveStats.bookshelf}
        reminderCount={liveStats.reminder}
        currentChapter={liveStats.currentChapter}
        totalChapters={liveStats.totalChapters}
      />

      {/* 主内容区 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 弹幕流 */}
        <div className="lg:col-span-2 bg-slate-900/60 rounded-xl border border-slate-700/30 overflow-hidden">
          <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700/30">
            <Typography variant="body2" sx={{ color: '#818cf8', fontWeight: 600 }}>
              💬 读者实时反馈（AI 现场生成 · 一人一评）
            </Typography>
          </div>
          <BulletStream actions={actions} />
        </div>

        {/* 读者卡片 */}
        <div className="bg-slate-900/60 rounded-xl border border-slate-700/30 overflow-hidden">
          <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700/30">
            <Typography variant="body2" sx={{ color: '#a78bfa', fontWeight: 600 }}>
              👥 读者状态 ({readers.filter((r) => r.status !== 'waiting').length}/{readers.length})
            </Typography>
          </div>
          <ReaderDeck readers={readers} />
        </div>
      </div>

      {/* 底部 */}
      {phase === 'idle' && !store.novelInput && (
        <Box className="text-center py-10">
          <Button
            variant="contained"
            size="large"
            startIcon={<PlayArrowIcon />}
            onClick={() => navigate(ROUTES.input)}
          >
            返回输入作品
          </Button>
        </Box>
      )}

      {phase === 'done' && (
        <Box className="text-center py-4">
          <Button
            variant="contained"
            onClick={() => navigate(ROUTES.dashboard)}
            sx={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
          >
            查看数据看板 →
          </Button>
        </Box>
      )}
    </Box>
  );
}
