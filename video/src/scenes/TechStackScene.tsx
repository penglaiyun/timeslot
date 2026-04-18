import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

const techNodes = [
  { label: 'Vite', sub: '构建工具', color: '#646cff', emoji: '⚡' },
  { label: 'React', sub: 'UI 框架', color: '#61dafb', emoji: '⚛' },
  { label: 'Tailwind', sub: 'CSS 样式', color: '#38bdf8', emoji: '🎨' },
  { label: 'Dexie.js', sub: 'IndexedDB', color: COLORS.amber, emoji: '💾' },
  { label: 'Recharts', sub: '数据图表', color: COLORS.green, emoji: '📊' },
];

const dataModels = [
  { label: 'Projects', color: COLORS.indigo, fields: ['name', 'hours', 'deadline'] },
  { label: 'TimeEntries', color: COLORS.amber, fields: ['project', 'duration', 'time'] },
  { label: 'Schedules', color: COLORS.green, fields: ['project', 'date', 'hours'] },
];

export const TechStackScene: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        技术架构
      </div>

      {/* Tech flow */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        marginTop: 60,
      }}>
        {techNodes.map((node, i) => {
          const nodeStart = 20 + i * 35;
          const opacity = interpolate(frame, [nodeStart, nodeStart + 20], [0, 1], { extrapolateRight: 'clamp' });
          const scale = interpolate(frame, [nodeStart, nodeStart + 20], [0.5, 1], { extrapolateRight: 'clamp' });

          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {i > 0 && (
                <div style={{
                  opacity: interpolate(frame, [nodeStart - 15, nodeStart], [0, 1], { extrapolateRight: 'clamp' }),
                  color: '#475569',
                  fontSize: 24,
                }}>
                  →
                </div>
              )}
              <div style={{
                opacity,
                transform: `scale(${scale})`,
                width: 160,
                padding: '20px 16px',
                backgroundColor: '#1e293b',
                borderRadius: 12,
                border: `1px solid ${node.color}44`,
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{node.emoji}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: node.color, marginBottom: 4 }}>{node.label}</div>
                <div style={{ fontSize: 11, color: COLORS.textSecondary }}>{node.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tagline */}
      <div style={{
        textAlign: 'center',
        marginTop: 40,
        opacity: interpolate(frame, [200, 230], [0, 1], { extrapolateRight: 'clamp' }),
        fontSize: 20,
        color: COLORS.textSecondary,
      }}>
        纯前端 · 无需后端 · 本地运行
      </div>

      {/* Data model */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 40,
        marginTop: 50,
      }}>
        {dataModels.map((model, i) => {
          const modelStart = 240 + i * 30;
          const opacity = interpolate(frame, [modelStart, modelStart + 20], [0, 1], { extrapolateRight: 'clamp' });
          const translateY = interpolate(frame, [modelStart, modelStart + 20], [20, 0], { extrapolateRight: 'clamp' });

          return (
            <div key={i} style={{
              opacity,
              transform: `translateY(${translateY}px)`,
              width: 220,
              backgroundColor: '#1e293b',
              borderRadius: 10,
              border: `1px solid ${model.color}33`,
              overflow: 'hidden',
            }}>
              <div style={{
                padding: '10px 14px',
                borderBottom: `2px solid ${model.color}44`,
                fontSize: 14,
                fontWeight: 700,
                color: model.color,
                backgroundColor: model.color + '11',
              }}>
                {model.label}
              </div>
              <div style={{ padding: 10 }}>
                {model.fields.map((field, j) => (
                  <div key={j} style={{
                    fontSize: 12,
                    color: COLORS.textSecondary,
                    padding: '3px 0',
                    borderBottom: j < model.fields.length - 1 ? '1px solid #1e293b' : 'none',
                  }}>
                    · {field}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
