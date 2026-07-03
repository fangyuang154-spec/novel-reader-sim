import { motion } from 'framer-motion';
import PeopleIcon from '@mui/icons-material/People';
import BookmarkAddedIcon from '@mui/icons-material/BookmarkAdded';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import BlockIcon from '@mui/icons-material/Block';

interface LiveMetricsProps {
  totalReaders: number;
  finishedCount: number;
  droppedCount: number;
  bookshelfCount: number;
  reminderCount: number;
  currentChapter: number;
  totalChapters: number;
}

export default function LiveMetrics({
  totalReaders,
  finishedCount,
  droppedCount,
  bookshelfCount,
  reminderCount,
  currentChapter,
  totalChapters,
}: LiveMetricsProps): JSX.Element {
  const cards = [
    {
      icon: <PeopleIcon />,
      label: '已模拟读者',
      value: `${totalReaders}`,
      color: '#818cf8',
      bg: 'from-indigo-500/10 to-indigo-600/5',
    },
    {
      icon: <BookmarkAddedIcon />,
      label: '加入书架',
      value: `${bookshelfCount}`,
      color: '#a78bfa',
      bg: 'from-purple-500/10 to-purple-600/5',
    },
    {
      icon: <NotificationsActiveIcon />,
      label: '催更',
      value: `${reminderCount}`,
      color: '#f59e0b',
      bg: 'from-amber-500/10 to-amber-600/5',
    },
    {
      icon: <BlockIcon />,
      label: '弃文',
      value: `${droppedCount}`,
      color: '#ef4444',
      bg: 'from-red-500/10 to-red-600/5',
    },
  ];

  return (
    <div className="space-y-3">
      {/* 进度条 */}
      <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
          initial={{ width: '0%' }}
          animate={{
            width: `${
              totalChapters > 0
                ? (currentChapter / totalChapters) * 100
                : 0
            }%`,
          }}
          transition={{ duration: 0.8 }}
        />
      </div>

      {/* 指标卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {cards.map((card) => (
          <motion.div
            key={card.label}
            className={`flex items-center gap-2 p-3 rounded-lg bg-gradient-to-br ${card.bg} border`}
            style={{ borderColor: `${card.color}20` }}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
          >
            <span style={{ color: card.color }}>{card.icon}</span>
            <div>
              <div className="text-lg font-bold" style={{ color: card.color }}>
                {card.value}
              </div>
              <div className="text-xs text-slate-400">{card.label}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
