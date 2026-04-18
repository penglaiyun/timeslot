import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

const layouts = [
  { label: 'A', title: '仪表盘中心', desc: '项目卡片 + 统计数据', color: COLORS.textSecondary },
  { label: 'B', title: '时间线中心', desc: '类甘特图周视图', color: COLORS.textSecondary },
  { label: 'C', title: '混合布局', desc: '兼顾全局与排期', color: COLORS.indigo },
];

function WireframeA() {
  return (
    <div style={{ display: 'flex', gap: 4, height: 120, padding: 8 }}>
      <div style={{ width: 30, backgroundColor: '#1e293b', borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 4, padding: 4, alignItems: 'center' }}>
        <div style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: COLORS.indigo }} />
        <div style={{ width: 16, height: 3, borderRadius: 1, backgroundColor: '#475569' }} />
        <div style={{ width: 16, height: 3, borderRadius: 1, backgroundColor: '#475569' }} />
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {[COLORS.indigo, COLORS.green, COLORS.amber].map((c, i) => (
            <div key={i} style={{ flex: 1, backgroundColor: c + '22', borderRadius: 3, height: 24, border: `1px solid ${c}44` }} />
          ))}
        </div>
        <div style={{ flex: 1, display: 'flex', gap: 4 }}>
          <div style={{ flex: 1, backgroundColor: '#1e293b', borderRadius: 3, padding: 4 }}>
            <div style={{ height: 3, width: '60%', borderRadius: 1, backgroundColor: COLORS.indigo, marginBottom: 2 }} />
            <div style={{ height: 8, borderRadius: 1, backgroundColor: '#334155', marginBottom: 2 }} />
            <div style={{ height: 8, borderRadius: 1, backgroundColor: '#334155' }} />
          </div>
          <div style={{ flex: 1, backgroundColor: '#1e293b', borderRadius: 3, padding: 4 }}>
            <div style={{ height: 3, width: '40%', borderRadius: 1, backgroundColor: COLORS.amber, marginBottom: 2 }} />
            <div style={{ height: 8, borderRadius: 1, backgroundColor: '#334155', marginBottom: 2 }} />
            <div style={{ height: 8, borderRadius: 1, backgroundColor: '#334155' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function WireframeB() {
  return (
    <div style={{ padding: 8, height: 120 }}>
      <div style={{ display: 'flex', gap: 2, marginBottom: 4 }}>
        {['一', '二', '三', '四', '五'].map((d, i) => (
          <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 7, color: '#64748b' }}>{d}</div>
        ))}
      </div>
      {[COLORS.indigo, COLORS.amber, COLORS.green].map((c, row) => (
        <div key={row} style={{ display: 'flex', gap: 2, marginBottom: 2 }}>
          <div style={{ width: 20, fontSize: 6, color: '#64748b' }} />
          {[2, 3, 1, 2, 0].map((h, col) => (
            <div key={col} style={{
              flex: 1, height: 12, borderRadius: 2,
              backgroundColor: h > 0 ? c + (col < 2 ? 'cc' : '44') : 'transparent',
              border: h > 0 ? 'none' : '1px dashed #334155',
            }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function WireframeC() {
  return (
    <div style={{ display: 'flex', gap: 4, height: 120, padding: 8 }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {[COLORS.indigo, COLORS.amber, COLORS.green].map((c, i) => (
          <div key={i} style={{ backgroundColor: c + '22', borderRadius: 3, padding: 4, border: `1px solid ${c}44` }}>
            <div style={{ height: 3, width: '50%', borderRadius: 1, backgroundColor: c, marginBottom: 2 }} />
            <div style={{ height: 6, borderRadius: 1, backgroundColor: '#334155' }} />
          </div>
        ))}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ flex: 1, backgroundColor: '#1e293b', borderRadius: 3, padding: 4 }}>
          <div style={{ display: 'flex', gap: 2 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ flex: 1, height: 10, borderRadius: 2, backgroundColor: i < 3 ? COLORS.indigo + '44' : 'transparent', border: '1px dashed #334155' }} />
            ))}
          </div>
        </div>
        <div style={{ flex: 1, backgroundColor: '#1e293b', borderRadius: 3, padding: 4 }}>
          {[COLORS.indigo, COLORS.amber].map((c, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 }}>
              <div style={{ width: 6, height: 6, borderRadius: 2, backgroundColor: c }} />
              <div style={{ flex: 1, height: 5, borderRadius: 1, backgroundColor: '#334155' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const DesignScene: React.FC = () => {
  const frame = useCurrentFrame();

  const highlightStart = 180;
  const wireframes = [
    { label: 'A', title: '仪表盘中心', desc: '项目卡片 + 统计数据', wireframe: <WireframeA />, startFrame: 20 },
    { label: 'B', title: '时间线中心', desc: '类甘特图周视图', wireframe: <WireframeB />, startFrame: 60 },
    { label: 'C', title: '混合布局', desc: '兼顾全局与排期', wireframe: <WireframeC />, startFrame: 100 },
  ];

  const isHighlighted = (label: string) => frame >= highlightStart && label === 'C';
  const isDimmed = (label: string) => frame >= highlightStart && label !== 'C';

  const badgeOpacity = interpolate(frame, [highlightStart, highlightStart + 20], [0, 1], { extrapolateRight: 'clamp' });
  const reasonOpacity = interpolate(frame, [240, 270], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        设计探索
      </div>

      <div style={{ display: 'flex', gap: 32, marginTop: 50 }}>
        {wireframes.map((w) => {
          const opacity = interpolate(frame, [w.startFrame, w.startFrame + 25], [0, 1], { extrapolateRight: 'clamp' });
          const dimOpacity = isDimmed(w.label) ? 0.4 : 1;
          const borderColor = isHighlighted(w.label) ? COLORS.indigo : '#334155';

          return (
            <div key={w.label} style={{
              opacity: Math.min(opacity, dimOpacity),
              flex: 1,
              backgroundColor: '#1e293b',
              borderRadius: 16,
              border: `2px solid ${borderColor}`,
              overflow: 'hidden',
              transition: 'border-color 0.3s',
            }}>
              {/* Header */}
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 6,
                    backgroundColor: isHighlighted(w.label) ? COLORS.indigo : '#334155',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 14, fontWeight: 700, color: '#fff',
                  }}>
                    {w.label}
                  </div>
                  <span style={{ fontSize: 16, fontWeight: 600, color: '#e2e8f0' }}>{w.title}</span>
                </div>
                {isHighlighted(w.label) && (
                  <span style={{
                    opacity: badgeOpacity,
                    backgroundColor: COLORS.indigo,
                    color: '#fff',
                    fontSize: 11,
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontWeight: 600,
                  }}>
                    ✓ 推荐
                  </span>
                )}
              </div>
              {/* Wireframe */}
              <div style={{ padding: 8 }}>{w.wireframe}</div>
              {/* Description */}
              <div style={{ padding: '8px 16px 12px', fontSize: 12, color: '#64748b' }}>{w.desc}</div>
            </div>
          );
        })}
      </div>

      {/* Reason */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: 80,
        right: 80,
        opacity: reasonOpacity,
        fontSize: 20,
        color: COLORS.indigoLight,
        fontWeight: 500,
        textAlign: 'center',
      }}>
        兼顾全局视图和时间分配直观性
      </div>
    </AbsoluteFill>
  );
};
