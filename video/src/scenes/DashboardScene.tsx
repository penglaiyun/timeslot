import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

export const DashboardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: 'clamp' });

  // Simulated timer counting
  const timerSeconds = Math.floor(frame / FPS);
  const timerDisplay = `${String(Math.floor(timerSeconds / 3600)).padStart(2, '0')}:${String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, '0')}:${String(timerSeconds % 60).padStart(2, '0')}`;

  const highlightLabels = [
    { text: '项目总览', x: 180, y: 240, startFrame: 120 },
    { text: '实时计时', x: 960, y: 100, startFrame: 200 },
    { text: '周排期', x: 1100, y: 260, startFrame: 300 },
    { text: '今日详情', x: 1100, y: 520, startFrame: 380 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        功能演示 — 仪表盘
      </div>

      {/* Simulated dashboard */}
      <div style={{
        opacity,
        marginTop: 30,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #334155',
        backgroundColor: '#0f172a',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Navbar */}
        <div style={{ backgroundColor: '#1e293b', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>⏱ TimeSlot</span>
            <div style={{ display: 'flex', gap: 2 }}>
              <div style={{ backgroundColor: COLORS.indigo, color: '#fff', padding: '3px 10px', borderRadius: 4, fontSize: 10 }}>仪表盘</div>
              <div style={{ color: '#94a3b8', padding: '3px 10px', borderRadius: 4, fontSize: 10 }}>时间线</div>
              <div style={{ color: '#94a3b8', padding: '3px 10px', borderRadius: 4, fontSize: 10 }}>报告</div>
              <div style={{ color: '#94a3b8', padding: '3px 10px', borderRadius: 4, fontSize: 10 }}>设置</div>
            </div>
          </div>
        </div>

        {/* Timer bar */}
        <div style={{ backgroundColor: COLORS.indigo, padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, backgroundColor: '#4ade80', borderRadius: '50%' }} />
            <span style={{ color: '#fff', fontSize: 12 }}>正在计时：商城小程序</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: '#e0e7ff', fontSize: 18, fontWeight: 700, fontFamily: 'monospace' }}>{timerDisplay}</span>
            <div style={{ backgroundColor: '#4ade80', color: '#166534', padding: '2px 8px', borderRadius: 4, fontSize: 10 }}>⏸ 暂停</div>
            <div style={{ backgroundColor: '#ef4444', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 10 }}>⏹ 停止</div>
          </div>
        </div>

        {/* Main content */}
        <div style={{ display: 'flex', flex: 1 }}>
          {/* Left: Project cards */}
          <div style={{ flex: 1, borderRight: '1px solid #e2e8f0', padding: 12, backgroundColor: '#fff' }}>
            {[
              { name: '商城小程序', color: COLORS.amber, progress: 65, hours: '26/40h', deadline: '4/25' },
              { name: '数据分析工具', color: COLORS.green, progress: 30, hours: '12/60h', deadline: '5/10' },
              { name: 'API 网关重构', color: COLORS.purple, progress: 20, hours: '10/50h', deadline: '5/30' },
            ].map((p, i) => (
              <div key={i} style={{
                border: i === 0 ? `2px solid ${COLORS.indigo}` : '1px solid #e2e8f0',
                borderRadius: 8,
                padding: 10,
                marginBottom: 8,
                backgroundColor: i === 0 ? '#f5f3ff' : '#fff',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 10, height: 10, backgroundColor: p.color, borderRadius: 3 }} />
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{p.name}</span>
                  {i === 0 && <span style={{ backgroundColor: '#dcfce7', color: '#166534', fontSize: 8, padding: '1px 5px', borderRadius: 3 }}>计时中</span>}
                </div>
                <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>预估 {p.hours.split('/')[1]} · 已用 {p.hours.split('/')[0]}</div>
                <div style={{ marginTop: 6, height: 4, backgroundColor: '#e2e8f0', borderRadius: 2 }}>
                  <div style={{ width: `${p.progress}%`, height: '100%', backgroundColor: p.color, borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>

          {/* Right: Timeline + Today */}
          <div style={{ flex: 1, padding: 12, backgroundColor: '#fafbfc' }}>
            {/* Mini timeline */}
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>本周排期</div>
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 8 }}>
              <div style={{ display: 'flex', gap: 2, marginBottom: 4 }}>
                {['一', '二', '三', '四', '五'].map((d, i) => (
                  <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: '#64748b' }}>{d}</div>
                ))}
              </div>
              {[COLORS.amber, COLORS.green, COLORS.purple].map((c, row) => (
                <div key={row} style={{ display: 'flex', gap: 2, marginBottom: 2 }}>
                  {[2, 3, 1, 2, 3].map((h, col) => (
                    <div key={col} style={{ flex: 1, height: 14, borderRadius: 2, backgroundColor: h > 0 ? c + (col < 2 ? 'cc' : '55') : 'transparent', border: h > 0 ? 'none' : '1px dashed #e2e8f0' }} />
                  ))}
                </div>
              ))}
            </div>

            {/* Today detail */}
            <div style={{ fontSize: 12, fontWeight: 700, marginTop: 12, marginBottom: 8 }}>今日详情</div>
            <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }}>
              {[
                { name: '商城小程序', color: COLORS.amber, time: '09:00 - 11:00', dur: '2h', active: false },
                { name: '商城小程序', color: COLORS.amber, time: '14:00 - 进行中', dur: timerDisplay.slice(3), active: true },
                { name: '数据分析工具', color: COLORS.green, time: '11:00 - 12:00', dur: '1h', active: false },
              ].map((e, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', padding: '8px 10px',
                  borderBottom: i < 2 ? '1px solid #f1f5f9' : 'none',
                  backgroundColor: e.active ? '#eef2ff' : '#fff',
                }}>
                  <div style={{ width: 8, height: 8, backgroundColor: e.color, borderRadius: 2, marginRight: 8 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 500 }}>{e.name}</div>
                    <div style={{ fontSize: 9, color: '#94a3b8' }}>{e.time}</div>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: e.color }}>{e.dur}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Highlight labels */}
      {highlightLabels.map((h, i) => {
        const labelOpacity = interpolate(frame, [h.startFrame, h.startFrame + 20], [0, 1], { extrapolateRight: 'clamp' });
        const labelFade = interpolate(frame, [h.startFrame + 120, h.startFrame + 140], [1, 0], { extrapolateRight: 'clamp' });
        return (
          <div key={i} style={{
            position: 'absolute',
            left: h.x,
            top: h.y,
            opacity: Math.min(labelOpacity, labelFade),
            backgroundColor: COLORS.indigo,
            color: '#fff',
            padding: '4px 12px',
            borderRadius: 6,
            fontSize: 14,
            fontWeight: 600,
            boxShadow: `0 0 20px ${COLORS.indigo}66`,
          }}>
            {h.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
