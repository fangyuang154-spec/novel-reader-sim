import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ReaderAction } from '../../types/readerAction';

interface BulletStreamProps {
  actions: ReaderAction[];
}

/** 单条弹幕 */
function BulletItem({ action, index }: { action: ReaderAction; index: number }): JSX.Element {
  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{
        type: 'spring',
        stiffness: 100,
        damping: 25,
        delay: 0,
      }}
      className="flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-full bg-slate-800/80 backdrop-blur-sm border border-slate-700/50"
      style={{
        background: `linear-gradient(135deg, ${action.color}15, transparent)`,
      }}
    >
      {/* emoji */}
      <span className="text-lg">{action.emoji}</span>

      {/* 读者名 */}
      <span className="text-xs font-bold whitespace-nowrap" style={{ color: action.color }}>
        {action.readerName}
      </span>

      {/* 分隔 */}
      <span className="text-slate-600">·</span>

      {/* 消息 */}
      <span className="text-xs text-slate-300 whitespace-nowrap">{action.message}</span>
    </motion.div>
  );
}

export default function BulletStream({ actions }: BulletStreamProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const [recentActions, setRecentActions] = useState<ReaderAction[]>([]);

  // 只保留最近 30 条
  useEffect(() => {
    if (actions.length > 0) {
      setRecentActions(actions.slice(-30));
    }
  }, [actions.length]);

  // 自动滚动
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [recentActions.length]);

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-1.5 overflow-y-auto max-h-[400px] p-3"
    >
      <AnimatePresence mode="popLayout">
        {recentActions.map((action, i) => (
          <BulletItem key={action.id} action={action} index={i} />
        ))}
      </AnimatePresence>
      {recentActions.length === 0 && (
        <div className="flex flex-col items-center justify-center h-40 text-slate-500">
          <span className="text-3xl mb-2">📡</span>
          <span className="text-sm">等待读者进入...</span>
        </div>
      )}
    </div>
  );
}
