import { motion, AnimatePresence } from 'framer-motion';
import type { ReaderCharacter } from '../../types/readerAction';

interface ReaderDeckProps {
  readers: ReaderCharacter[];
}

export default function ReaderDeck({ readers }: ReaderDeckProps): JSX.Element {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 overflow-y-auto max-h-[400px] p-2">
      <AnimatePresence>
        {readers.map((reader) => (
          <motion.div
            key={reader.id}
            initial={{ scale: 0, opacity: 0, rotate: -10 }}
            animate={{
              scale: 1,
              opacity: 1,
              rotate: 0,
              ...(reader.status === 'dropped'
                ? { filter: 'grayscale(1)', opacity: 0.4 }
                : {}),
            }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className={`flex flex-col items-center gap-1 p-2 rounded-lg cursor-default ${
              reader.status === 'reading'
                ? 'bg-indigo-900/50 border border-indigo-400/30 shadow-lg shadow-indigo-500/20'
                : reader.status === 'finished' || reader.status === 'bookshelf'
                ? 'bg-emerald-900/30 border border-emerald-400/20'
                : reader.status === 'dropped'
                ? 'bg-gray-800/50 border border-gray-600/20'
                : 'bg-slate-800/40 border border-slate-600/20'
            }`}
          >
            {/* 读者 emoji + 动画 */}
            <motion.div
              className="text-2xl"
              animate={
                reader.status === 'reading'
                  ? { y: [0, -4, 0] }
                  : reader.status === 'dropped'
                  ? { y: 0 }
                  : { scale: [1, 1.1, 1] }
              }
              transition={
                reader.status === 'reading'
                  ? { repeat: Infinity, duration: 1.5 }
                  : reader.status !== 'dropped'
                  ? { repeat: Infinity, duration: 2 }
                  : {}
              }
            >
              {reader.emoji}
            </motion.div>

            {/* 名字 */}
            <span className="text-xs text-slate-300 truncate max-w-[70px]">
              {reader.name}
            </span>

            {/* 进度条 */}
            <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${
                  reader.status === 'dropped'
                    ? 'bg-gray-500'
                    : reader.status === 'finished' || reader.status === 'bookshelf'
                    ? 'bg-emerald-400'
                    : 'bg-indigo-400'
                }`}
                initial={{ width: '0%' }}
                animate={{
                  width: `${
                    reader.totalChapters > 0
                      ? (reader.currentChapter / reader.totalChapters) * 100
                      : 0
                  }%`,
                }}
                transition={{ duration: 0.5 }}
              />
            </div>

            {/* 状态标签 */}
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                reader.status === 'reading'
                  ? 'bg-indigo-500/30 text-indigo-300'
                  : reader.status === 'finished'
                  ? 'bg-emerald-500/30 text-emerald-300'
                  : reader.status === 'bookshelf'
                  ? 'bg-purple-500/30 text-purple-300'
                  : 'bg-gray-500/30 text-gray-400'
              }`}
            >
              {reader.status === 'reading'
                ? `第${reader.currentChapter}章`
                : reader.status === 'finished'
                ? '读完'
                : reader.status === 'bookshelf'
                ? '已加书架'
                : reader.status === 'dropped'
                ? '弃文'
                : '等待中'}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
