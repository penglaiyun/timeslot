import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

export const ReportsScene: React.FC = () => {
  const frame = useCurrentFrame();

  const chartGrow = interpolate(frame, [40, 160], [0, 1], { extrapolateRight: 'clamp' });
  const pieGrow = interpolate(frame, [100, 200], [0, 1], { extrapolateRight: 'clamp' });

  const statsCards = [
    { label: '总工时', value: '24h', sub: '↑ 12%', color: COLORS.indigo, bg: '#1e1b4b' },
    { label: '活跃项目', value: '3', sub: '1 已暂停', color: COLORS.green, bg: '#052e16' },
    { label: '日均工时', value: '4.8h', sub: '目标 6h', color: COLORS.amber, bg: '#451a03' },
    { label: '完成率', value: '80%', sub: '计划 30h 实际 24h', color: COLORS.purple, bg: '#2e1065' },
  ];

  // Bar chart data - 7 days
  const barData = [
    { day: '周一', projects: [{ h: 2, c: COLORS.indigo }, { h: 1, c: COLORS.amber }] },
    { day: '周二', projects: [{ h: 3, c: COLORS.indigo }, { h: 2, c: COLORS.green }] },
    { day: '周三', projects: [{ h: 2, c: COLORS.indigo }, { h: 2, c: COLORS.amber }, { h: 2, c: COLORS.green }] },
    { day: '周四', projects: [{ h: 2, c: COLORS.indigo }, { h: 1, c: COLORS.amber }] },
    { day: '周五', projects: [{ h: 3, c: COLORS.indigo }, { h: 2, c: COLORS.green }] },
    { day: '周六', projects: [{ h: 2, c: COLORS.amber }] },
    { day: '周日', projects: [] },
  ];

  const maxBarHeight = 160;

  // Pie data
  const pieData = [
    { name: '商城', value: 12, color: COLORS.amber },
    { name: '数据', value: 6, color: COLORS.green },
    { name: 'API', value: 6, color: COLORS.purple },
  ];
  const totalHours = pieData.reduce((s, p) => s + p.value, 24);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        功能演示 — 报告统计
      </div>

      {/* Stats cards */}
      <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
        {statsCards.map((card, i) => {
          const cardOpacity = interpolate(frame, [10 + i * 15, 25 + i * 15], [0, 1], { extrapolateRight: 'clamp' });
          return (
            <div key={i} style={{
              opacity: cardOpacity,
              flex: 1,
              backgroundColor: card.bg,
              borderRadius: 10,
              padding: 16,
              textAlign: 'center',
              border: `1px solid ${card.color}22`,
            }}>
              <div style={{ fontSize: 11, color: COLORS.textSecondary }}>{card.label}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: card.color, marginTop: 4 }}>{card.value}</div>
              <div style={{ fontSize: 10, color: COLORS.textSecondary, marginTop: 2 }}>{card.sub}</div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 24, marginTop: 24, flex: 1 }}>
        {/* Stacked bar chart */}
        <div style={{
          flex: 1,
          backgroundColor: '#1e293b',
          borderRadius: 12,
          padding: 20,
          opacity: interpolate(frame, [30, 50], [0, 1], { extrapolateRight: 'clamp' }),
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.textPrimary, marginBottom: 20 }}>每日时间分布</div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 200, paddingBottom: 24 }}>
            {barData.map((day, i) => {
              const totalH = day.projects.reduce((s, p) => s + p.h, 0);
              const barHeight = (totalH / 6) * maxBarHeight * chartGrow;

              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ display: 'flex', flexDirection: 'column-reverse', height: maxBarHeight, width: '100%' }}>
                    {day.projects.map((p, j) => {
                      const segH = (p.h / 6) * maxBarHeight * chartGrow;
                      return (
                        <div key={j} style={{
                          height: segH,
                          backgroundColor: p.c,
                          borderRadius: j === 0 ? '0 0 3px 3px' : j === day.projects.length - 1 ? '3px 3px 0 0' : 'none',
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 9,
                          color: '#fff',
                        }}>
                          {chartGrow > 0.5 && p.h > 0 ? `${p.h}h` : ''}
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 8 }}>{day.day}</div>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8 }}>
            {[
              { name: '商城', color: COLORS.amber },
              { name: '数据', color: COLORS.green },
              { name: 'API', color: COLORS.purple },
            ].map((l, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: COLORS.textSecondary }}>
                <div style={{ width: 8, height: 8, backgroundColor: l.color, borderRadius: 2 }} />
                {l.name}
              </div>
            ))}
          </div>
        </div>

        {/* Pie chart */}
        <div style={{
          width: 320,
          backgroundColor: '#1e293b',
          borderRadius: 12,
          padding: 20,
          opacity: interpolate(frame, [80, 100], [0, 1], { extrapolateRight: 'clamp' }),
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.textPrimary, marginBottom: 16 }}>项目占比</div>

          {/* Donut chart simulated with conic-gradient */}
          <div style={{
            width: 160,
            height: 160,
            borderRadius: '50%',
            margin: '0 auto',
            background: `conic-gradient(
              ${COLORS.amber} 0% ${12 / totalHours * 100 * pieGrow}%,
              ${COLORS.green} ${12 / totalHours * 100 * pieGrow}% ${18 / totalHours * 100 * pieGrow}%,
              ${COLORS.purple} ${18 / totalHours * 100 * pieGrow}% ${24 / totalHours * 100 * pieGrow}%,
              #334155 ${24 / totalHours * 100 * pieGrow}% 100%
            )`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <div style={{
              width: 90,
              height: 90,
              borderRadius: '50%',
              backgroundColor: '#1e293b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
            }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.textPrimary }}>
                {Math.round(totalHours * pieGrow)}h
              </div>
            </div>
          </div>

          {/* Legend */}
          <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pieData.map((p, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, backgroundColor: p.color, borderRadius: 2 }} />
                  <span style={{ color: COLORS.textSecondary }}>{p.name}</span>
                </div>
                <span style={{ fontWeight: 700, color: COLORS.textPrimary }}>
                  {p.value}h ({Math.round(p.value / totalHours * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
