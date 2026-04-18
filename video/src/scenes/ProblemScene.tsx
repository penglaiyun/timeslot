import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

export const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();

  const keywords = [
    { text: '一个人', color: COLORS.textPrimary, startFrame: 20 },
    { text: '多个项目', color: COLORS.amber, startFrame: 80 },
    { text: '时间怎么管？', color: COLORS.red, startFrame: 140 },
  ];

  const chaosStart = 220;
  const chaosOpacity = interpolate(frame, [chaosStart, chaosStart + 30], [0, 1], { extrapolateRight: 'clamp' });

  const conclusionOpacity = interpolate(frame, [380, 420], [0, 1], { extrapolateRight: 'clamp' });

  const projectNames = ['商城小程序', 'API 网关', '数据分析', '旧系统迁移', '官网改版'];
  const projectColors = [COLORS.amber, COLORS.green, COLORS.purple, COLORS.textSecondary, COLORS.cyan];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      {/* Section label */}
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        问题
      </div>

      {/* Keywords */}
      <div style={{ marginTop: 60, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {keywords.map((kw, i) => {
          const opacity = interpolate(frame, [kw.startFrame, kw.startFrame + 25], [0, 1], { extrapolateRight: 'clamp' });
          const translateX = interpolate(frame, [kw.startFrame, kw.startFrame + 25], [-60, 0], { extrapolateRight: 'clamp' });
          return (
            <div key={i} style={{
              opacity,
              transform: `translateX(${translateX}px)`,
              fontSize: i === 2 ? 72 : 56,
              fontWeight: i === 2 ? 800 : 700,
              color: kw.color,
            }}>
              {kw.text}
            </div>
          );
        })}
      </div>

      {/* Chaos cards */}
      <div style={{
        position: 'absolute',
        right: 120,
        top: '50%',
        transform: 'translateY(-50%)',
        opacity: chaosOpacity,
        width: 400,
        height: 500,
      }}>
        {projectNames.map((name, i) => {
          const rotations = [-8, 5, -3, 12, -6];
          const offsets = [{ x: 0, y: 0 }, { x: 30, y: 60 }, { x: -20, y: 120 }, { x: 40, y: 180 }, { x: 10, y: 240 }];
          return (
            <div key={i} style={{
              position: 'absolute',
              left: offsets[i].x,
              top: offsets[i].y,
              width: 220,
              padding: 16,
              backgroundColor: COLORS.bgLight,
              borderRadius: 10,
              border: `1px solid ${projectColors[i]}33`,
              transform: `rotate(${rotations[i]}deg)`,
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: projectColors[i] }}>{name}</div>
              <div style={{ marginTop: 8, height: 4, backgroundColor: COLORS.bgCard, borderRadius: 2 }}>
                <div style={{
                  width: `${[65, 30, 80, 45, 15][i]}%`,
                  height: '100%',
                  backgroundColor: projectColors[i],
                  borderRadius: 2,
                }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Conclusion */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: 80,
        right: 80,
        opacity: conclusionOpacity,
        fontSize: 24,
        color: COLORS.indigoLight,
        fontWeight: 500,
      }}>
        → 需要一套工具来统筹时间
      </div>
    </AbsoluteFill>
  );
};
