import { AbsoluteFill, useCurrentFrame, interpolate, spring } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

export const EndScene: React.FC = () => {
  const frame = useCurrentFrame();

  const titleScale = spring({
    frame: Math.max(0, frame - 10),
    fps: FPS,
    config: { damping: 14, stiffness: 80 },
  });

  const titleOpacity = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: 'clamp' });

  const stats = [
    { label: '页面', value: '4' },
    { label: '组件', value: '10+' },
    { label: 'Hooks', value: '6' },
    { label: '提交', value: '15' },
  ];

  const taglineOpacity = interpolate(frame, [60, 90], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.12) 0%, transparent 60%)',
      }} />

      {/* Main title */}
      <div style={{
        opacity: titleOpacity,
        transform: `scale(${titleScale})`,
        fontSize: 80,
        fontWeight: 800,
        color: COLORS.textPrimary,
        letterSpacing: -2,
      }}>
        开始管理你的时间
      </div>

      {/* Subtitle */}
      <div style={{
        opacity: interpolate(frame, [30, 55], [0, 1], { extrapolateRight: 'clamp' }),
        fontSize: 24,
        color: COLORS.textSecondary,
        marginTop: 16,
      }}>
        TimeSlot · 时隙 · 多项目时间管理控制台
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 40, marginTop: 50 }}>
        {stats.map((s, i) => {
          const sOpacity = interpolate(frame, [50 + i * 20, 65 + i * 20], [0, 1], { extrapolateRight: 'clamp' });
          return (
            <div key={i} style={{
              opacity: sOpacity,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 48, fontWeight: 800, color: COLORS.indigoLight }}>{s.value}</div>
              <div style={{ fontSize: 14, color: COLORS.textSecondary, marginTop: 4 }}>{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Line */}
      <div style={{
        marginTop: 40,
        height: 2,
        width: interpolate(frame, [40, 100], [0, 300], { extrapolateRight: 'clamp' }),
        backgroundColor: COLORS.indigo,
        borderRadius: 1,
      }} />

      {/* Tagline */}
      <div style={{
        position: 'absolute',
        bottom: 60,
        opacity: taglineOpacity,
        fontSize: 16,
        color: COLORS.textSecondary,
      }}>
        npm run dev → localhost:5173
      </div>
    </AbsoluteFill>
  );
};
