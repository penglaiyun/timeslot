import { AbsoluteFill, useCurrentFrame, interpolate, spring } from 'remotion';
import { COLORS, WIDTH, HEIGHT, FPS } from '../styles/theme';

export const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();

  const titleScale = spring({
    frame: Math.max(0, frame - 10),
    fps: FPS,
    config: { damping: 12, stiffness: 80 },
  });

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
  const subtitleOpacity = interpolate(frame, [30, 55], [0, 1], { extrapolateRight: 'clamp' });

  const lineWidth = interpolate(frame, [40, 90], [0, 400], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
      {/* Subtle gradient overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.08) 0%, transparent 70%)',
      }} />

      {/* Title */}
      <div style={{
        opacity: titleOpacity,
        transform: `scale(${titleScale})`,
        fontSize: 120,
        fontWeight: 800,
        color: COLORS.textPrimary,
        fontFamily: 'system-ui, sans-serif',
        letterSpacing: -3,
      }}>
        TimeSlot
      </div>

      {/* Subtitle */}
      <div style={{
        opacity: subtitleOpacity,
        fontSize: 32,
        color: COLORS.textSecondary,
        fontFamily: 'system-ui, sans-serif',
        marginTop: 16,
        fontWeight: 400,
      }}>
        时隙 · 多项目时间管理控制台
      </div>

      {/* Indigo line */}
      <div style={{
        marginTop: 32,
        height: 3,
        width: lineWidth,
        backgroundColor: COLORS.indigo,
        borderRadius: 2,
      }} />

      {/* Bottom tagline */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        opacity: interpolate(frame, [70, 100], [0, 1], { extrapolateRight: 'clamp' }),
        fontSize: 18,
        color: COLORS.textSecondary,
        fontFamily: 'system-ui, sans-serif',
      }}>
        用代码构建，用时间验证
      </div>
    </AbsoluteFill>
  );
};
