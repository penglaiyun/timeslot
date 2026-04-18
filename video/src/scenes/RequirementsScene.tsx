import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

const requirements = [
  { icon: '🕐', title: '时间追踪', desc: '记录每个项目的实际投入', color: COLORS.indigo, bg: '#1e1b4b' },
  { icon: '📅', title: '项目排期', desc: '规划未来的时间分配', color: COLORS.amber, bg: '#451a03' },
  { icon: '🧠', title: '智能调度', desc: '新增项目时自动挤出时间', color: COLORS.green, bg: '#052e16' },
  { icon: '📊', title: '数据报告', desc: '可视化时间投入分析', color: COLORS.purple, bg: '#2e1065' },
];

export const RequirementsScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        核心需求
      </div>

      <div style={{
        display: 'flex',
        gap: 32,
        marginTop: 60,
        flexWrap: 'wrap',
      }}>
        {requirements.map((req, i) => {
          const cardStart = 30 + i * 60;
          const opacity = interpolate(frame, [cardStart, cardStart + 25], [0, 1], { extrapolateRight: 'clamp' });
          const translateX = interpolate(frame, [cardStart, cardStart + 25], [80, 0], { extrapolateRight: 'clamp' });

          const checkStart = 280 + i * 40;
          const checkOpacity = interpolate(frame, [checkStart, checkStart + 15], [0, 1], { extrapolateRight: 'clamp' });

          return (
            <div key={i} style={{
              opacity,
              transform: `translateX(${translateX}px)`,
              width: 380,
              padding: 32,
              backgroundColor: req.bg,
              borderRadius: 16,
              border: `1px solid ${req.color}33`,
              position: 'relative',
            }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>{req.icon}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: req.color, marginBottom: 8 }}>{req.title}</div>
              <div style={{ fontSize: 16, color: COLORS.textSecondary, lineHeight: 1.6 }}>{req.desc}</div>
              {/* Checkmark */}
              <div style={{
                position: 'absolute',
                top: 16,
                right: 16,
                opacity: checkOpacity,
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: req.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
                color: '#fff',
              }}>
                ✓
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom note */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: 80,
        opacity: interpolate(frame, [350, 390], [0, 1], { extrapolateRight: 'clamp' }),
        fontSize: 20,
        color: COLORS.textSecondary,
      }}>
        灵活混合：支持精确计时和手动记录
      </div>
    </AbsoluteFill>
  );
};
