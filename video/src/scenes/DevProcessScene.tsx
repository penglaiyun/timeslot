import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

const tasks = [
  { name: '项目脚手架', type: 'feat' },
  { name: '类型定义 + 数据库', type: 'feat' },
  { name: '工具函数', type: 'feat' },
  { name: '基础 Hooks', type: 'feat' },
  { name: '计时器 Hook', type: 'feat' },
  { name: '智能排期算法', type: 'feat' },
  { name: '布局骨架', type: 'feat' },
  { name: '仪表盘页面', type: 'feat' },
  { name: '新建项目 + 排期 UI', type: 'feat' },
  { name: '时间线页面', type: 'feat' },
  { name: '报告统计页面', type: 'feat' },
  { name: '设置 + 备份', type: 'feat' },
  { name: '项目改名 TimeSlot', type: 'chore' },
];

const typeColors: Record<string, string> = {
  feat: COLORS.green,
  chore: COLORS.textSecondary,
};

export const DevProcessScene: React.FC = () => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [20, 400], [0, 100], { extrapolateRight: 'clamp' });
  const completedCount = Math.floor(progress / (100 / tasks.length));
  const currentTaskIndex = Math.min(completedCount, tasks.length - 1);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
            开发过程
          </div>
          <div style={{ fontSize: 36, fontWeight: 800, color: COLORS.textPrimary, marginTop: 8 }}>
            13 个任务 · 15 次提交
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: COLORS.indigoLight, fontVariantNumeric: 'tabular-nums' }}>
            {Math.round(progress)}%
          </div>
          <div style={{ fontSize: 14, color: COLORS.textSecondary }}>
            {completedCount} / {tasks.length} 完成
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{
        marginTop: 24,
        height: 6,
        backgroundColor: '#334155',
        borderRadius: 3,
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${progress}%`,
          height: '100%',
          backgroundColor: COLORS.indigo,
          borderRadius: 3,
        }} />
      </div>

      {/* Task list */}
      <div style={{
        marginTop: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        maxHeight: 560,
        overflow: 'hidden',
      }}>
        {tasks.map((task, i) => {
          const taskStart = 20 + i * 30;
          const opacity = interpolate(frame, [taskStart, taskStart + 15], [0, 0.3], { extrapolateRight: 'clamp' });
          const isActive = i === currentTaskIndex && completedCount < tasks.length;
          const isDone = i < completedCount;

          const finalOpacity = isDone ? 1 : isActive ? interpolate(frame, [taskStart, taskStart + 15], [0.3, 1], { extrapolateRight: 'clamp' }) : opacity;
          const bg = isActive ? COLORS.bgLight : 'transparent';
          const nameColor = isDone ? COLORS.textPrimary : isActive ? COLORS.indigoLight : COLORS.textSecondary;

          return (
            <div key={i} style={{
              opacity: finalOpacity,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '6px 12px',
              backgroundColor: bg,
              borderRadius: 6,
            }}>
              <div style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                border: `2px solid ${isDone ? COLORS.green : isActive ? COLORS.indigo : '#475569'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                color: COLORS.green,
                flexShrink: 0,
              }}>
                {isDone ? '✓' : ''}
              </div>
              <span style={{
                fontSize: 11,
                padding: '1px 6px',
                borderRadius: 3,
                backgroundColor: typeColors[task.type] + '22',
                color: typeColors[task.type],
                flexShrink: 0,
              }}>
                {task.type}
              </span>
              <span style={{ fontSize: 15, color: nameColor }}>{task.name}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
