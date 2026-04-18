import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { COLORS, FPS } from '../styles/theme';

export const TimerScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Timer display
  const timerStart = 30;
  const timerRunning = frame >= timerStart;
  const elapsedFrames = timerRunning ? frame - timerStart : 0;
  const seconds = Math.floor(elapsedFrames / FPS);
  const display = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  // Scheduling suggestion
  const suggestionStart = 200;
  const suggestionOpacity = interpolate(frame, [suggestionStart, suggestionStart + 25], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 80, fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontSize: 18, color: COLORS.textSecondary, letterSpacing: 4, textTransform: 'uppercase' }}>
        功能演示 — 计时器 + 智能排期
      </div>

      <div style={{ display: 'flex', gap: 40, marginTop: 40, flex: 1 }}>
        {/* Left: Timer */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{
            fontSize: 18,
            color: COLORS.textSecondary,
            marginBottom: 16,
            opacity: interpolate(frame, [10, 30], [0, 1], { extrapolateRight: 'clamp' }),
          }}>
            {timerRunning ? '正在计时' : '准备开始...'}
          </div>

          {/* Big timer */}
          <div style={{
            fontSize: 96,
            fontWeight: 800,
            fontFamily: 'monospace',
            color: timerRunning ? COLORS.textPrimary : COLORS.textSecondary,
            letterSpacing: 4,
            textShadow: timerRunning ? `0 0 40px ${COLORS.indigo}44` : 'none',
          }}>
            {display}
          </div>

          {/* Project name */}
          <div style={{
            marginTop: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            opacity: interpolate(frame, [20, 40], [0, 1], { extrapolateRight: 'clamp' }),
          }}>
            <div style={{ width: 12, height: 12, backgroundColor: COLORS.amber, borderRadius: 3 }} />
            <span style={{ fontSize: 20, color: COLORS.amber, fontWeight: 600 }}>商城小程序</span>
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', gap: 12, marginTop: 30, opacity: interpolate(frame, [40, 60], [0, 1], { extrapolateRight: 'clamp' }) }}>
            <div style={{ padding: '10px 24px', backgroundColor: '#4ade80', color: '#166534', borderRadius: 8, fontSize: 14, fontWeight: 600 }}>
              ⏸ 暂停
            </div>
            <div style={{ padding: '10px 24px', backgroundColor: '#ef4444', color: '#fff', borderRadius: 8, fontSize: 14, fontWeight: 600 }}>
              ⏹ 停止
            </div>
          </div>

          {/* Pulse indicator */}
          {timerRunning && (
            <div style={{
              marginTop: 20,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              opacity: interpolate(frame, [timerStart, timerStart + 20], [0, 1], { extrapolateRight: 'clamp' }),
            }}>
              <div style={{
                width: 10, height: 10, backgroundColor: '#4ade80', borderRadius: '50%',
                boxShadow: '0 0 10px #4ade8066',
              }} />
              <span style={{ fontSize: 12, color: '#4ade80' }}>页面刷新后自动恢复计时</span>
            </div>
          )}
        </div>

        {/* Right: Smart scheduling */}
        <div style={{ flex: 1, opacity: suggestionOpacity }}>
          <div style={{
            backgroundColor: '#1e293b',
            borderRadius: 12,
            border: '1px solid #334155',
            padding: 24,
          }}>
            {/* Info banner */}
            <div style={{
              backgroundColor: '#eef2ff',
              border: '1px solid #c7d2fe',
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
            }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#4f46e5' }}>💡 排期建议</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                需 50h，截止前 42 天可用。日均需 1.2h。
              </div>
            </div>

            {/* Weekly table */}
            <div style={{ border: '1px solid #334155', borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ display: 'flex', backgroundColor: '#0f172a', borderBottom: '1px solid #334155' }}>
                <div style={{ padding: '6px 12px', fontSize: 11, color: '#64748b', width: 120 }}>周</div>
                <div style={{ padding: '6px 12px', fontSize: 11, color: '#64748b', flex: 1, textAlign: 'center' }}>新项目</div>
                <div style={{ padding: '6px 12px', fontSize: 11, color: '#64748b', width: 100, textAlign: 'center' }}>空闲</div>
              </div>
              {[
                { week: '4/21 - 4/27', hours: 7.5, free: 1 },
                { week: '4/28 - 5/04', hours: 7.5, free: 1.5 },
                { week: '5/05 - 5/11', hours: 7.5, free: 2 },
              ].map((row, i) => {
                const rowOpacity = interpolate(frame, [suggestionStart + 60 + i * 30, suggestionStart + 75 + i * 30], [0, 1], { extrapolateRight: 'clamp' });
                return (
                  <div key={i} style={{ display: 'flex', borderBottom: i < 2 ? '1px solid #1e293b' : 'none', opacity: rowOpacity }}>
                    <div style={{ padding: '6px 12px', fontSize: 11, color: '#e2e8f0', width: 120 }}>{row.week}</div>
                    <div style={{ padding: '6px 12px', flex: 1, textAlign: 'center' }}>
                      <span style={{ backgroundColor: COLORS.indigo, color: '#fff', padding: '2px 8px', borderRadius: 3, fontSize: 11 }}>
                        {row.hours}h
                      </span>
                    </div>
                    <div style={{ padding: '6px 12px', fontSize: 11, color: COLORS.green, width: 100, textAlign: 'center' }}>
                      {row.free}h/天
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Warning */}
            <div style={{
              marginTop: 12,
              backgroundColor: '#fef3c7',
              border: '1px solid #fde68a',
              borderRadius: 6,
              padding: 8,
              opacity: interpolate(frame, [suggestionStart + 150, suggestionStart + 170], [0, 1], { extrapolateRight: 'clamp' }),
            }}>
              <div style={{ fontSize: 10, color: '#92400e' }}>
                ⚠️ 以下项目时间将被压缩：商城 1.7h→1.2h/天
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, marginTop: 16, opacity: interpolate(frame, [suggestionStart + 180, suggestionStart + 200], [0, 1], { extrapolateRight: 'clamp' }) }}>
              <div style={{ flex: 1, backgroundColor: COLORS.indigo, color: '#fff', textAlign: 'center', padding: 8, borderRadius: 6, fontSize: 13, fontWeight: 600 }}>
                确认并应用
              </div>
              <div style={{ flex: 1, border: '1px solid #475569', color: '#94a3b8', textAlign: 'center', padding: 8, borderRadius: 6, fontSize: 13 }}>
                手动调整
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
