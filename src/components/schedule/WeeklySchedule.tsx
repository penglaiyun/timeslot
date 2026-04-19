import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useProjects } from '../../hooks/useProjects';
import { useTimeSlots } from '../../hooks/useTimeSlots';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useSchedules } from '../../hooks/useSchedules';
import { useTimer } from '../../hooks/useTimer';
import { getWeekDates, formatDate, formatTime, formatDuration } from '../../utils/time';
import type { TimeSlot } from '../../types';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAY_LABEL_WIDTH = 56; // px for day label column
const MIN_DURATION = 1; // minimum slot duration in hours

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type DragMode = 'move' | 'resize-left' | 'resize-right' | 'create' | null;

interface PendingAction {
  type: 'create' | 'move' | 'resize';
  date: string;
  startHour: number;
  endHour: number;
  slotId?: string;
  conflicts: TimeSlot[];
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function WeeklySchedule() {
  const { activeProjects } = useProjects();
  const { timeSlots, createSlotForced, moveSlot, deleteSlot, deleteSlots, findConflicts, autoAdjustConflicts } = useTimeSlots();
  const { entries } = useTimeEntries();
  const { schedules } = useSchedules();
  const { activeProjectId } = useTimer();

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date();
    const weekDates = getWeekDates(now);
    return weekDates[0];
  });

  const [dragMode, setDragMode] = useState<DragMode>(null);
  const [dragSlotId, setDragSlotId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{ date: string; startHour: number; endHour: number } | null>(null);
  const [creatingSlot, setCreatingSlot] = useState<{ date: string; startHour: number; endHour: number } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [showPicker, setShowPicker] = useState<{ date: string; hour: number } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{ mode: DragMode; slotId: string | null; origDate: string; origStart: number; origEnd: number; startX: number } | null>(null);
  const [cellSize, setCellSize] = useState(28);

  // Measure first cell to get square cell size
  const firstCellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = firstCellRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setCellSize(el.offsetWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);
  const dateStrings = useMemo(() => weekDates.map(d => d.toISOString().slice(0, 10)), [weekDates]);
  const todayStr = new Date().toISOString().slice(0, 10);
  // Today's date matching the same format as dateStrings (local midnight → ISO)
  const todayDateStr = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString().slice(0, 10);
  }, []);

  // Today's stats
  const todayStats = useMemo(() => {
    const todayEntries = entries.filter(e => {
      if (e.duration <= 0) return false;
      return e.startTime.slice(0, 10) === todayStr;
    });
    const workedHours = todayEntries.reduce((sum, e) => sum + e.duration / 3600, 0);
    const todayScheduled = schedules
      .filter(s => s.date === todayStr)
      .reduce((sum, s) => sum + s.plannedHours, 0);
    const todaySlots = timeSlots
      .filter(s => s.date === todayStr)
      .reduce((sum, s) => sum + (s.endHour - s.startHour), 0);
    const plannedHours = Math.max(todayScheduled, todaySlots);
    const remaining = Math.max(0, plannedHours - workedHours);
    return { workedHours, plannedHours, remaining };
  }, [entries, schedules, timeSlots, todayStr]);

  const fmtH = (h: number) => h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;

  // Today's time entries
  const todayEntries = useMemo(() => {
    return entries
      .filter(e => e.startTime.slice(0, 10) === todayStr)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [entries, todayStr]);

  // Current time as fractional hour (e.g., 14.5 = 14:30)
  const [nowHour, setNowHour] = useState(() => {
    const n = new Date();
    return n.getHours() + n.getMinutes() / 60;
  });
  useEffect(() => {
    const update = () => {
      const n = new Date();
      setNowHour(n.getHours() + n.getMinutes() / 60);
    };
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, []);

  // Group slots by date
  const slotsByDate = useMemo(() => {
    const map: Record<string, TimeSlot[]> = {};
    for (const s of timeSlots) {
      if (s.date >= dateStrings[0] && s.date <= dateStrings[6]) {
        (map[s.date] ??= []).push(s);
      }
    }
    return map;
  }, [timeSlots, dateStrings]);

  // Project lookup
  const projectMap = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    for (const p of activeProjects) {
      map[p.id] = { name: p.name, color: p.color };
    }
    return map;
  }, [activeProjects]);

  // ----- Grid coordinate helpers -----
  const getHourFromX = useCallback((clientX: number): number => {
    if (!gridRef.current || cellSize <= 0) return 0;
    const rect = gridRef.current.getBoundingClientRect();
    const x = clientX - rect.left - DAY_LABEL_WIDTH;
    if (x < 0) return 0;
    return Math.max(0, Math.min(23, Math.floor(x / cellSize)));
  }, [cellSize]);

  const getDayIndexFromY = useCallback((clientY: number): number => {
    if (!gridRef.current) return 0;
    const rect = gridRef.current.getBoundingClientRect();
    const headerHeight = 24;
    const y = clientY - rect.top - headerHeight;
    const idx = Math.floor(y / cellSize);
    return Math.max(0, Math.min(6, idx));
  }, [cellSize]);

  // ----- Mouse handlers -----
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const blockEl = target.closest('[data-slot-id]');
    const edge = target.closest('[data-edge]');

    if (blockEl) {
      e.preventDefault();
      const slotId = (blockEl as HTMLElement).dataset.slotId!;
      const slot = timeSlots.find(s => s.id === slotId);
      if (!slot) return;

      const mode: DragMode = edge ? (edge as HTMLElement).dataset.edge === 'left' ? 'resize-left' : 'resize-right' : 'move';
      setDragMode(mode);
      setDragSlotId(slotId);
      setDragPreview({ date: slot.date, startHour: slot.startHour, endHour: slot.endHour });
      dragStateRef.current = { mode, slotId, origDate: slot.date, origStart: slot.startHour, origEnd: slot.endHour, startX: e.clientX };
      return;
    }

    // Click on empty area — start create
    if (target.closest('[data-grid-cell]')) {
      const hour = getHourFromX(e.clientX);
      const dayIdx = getDayIndexFromY(e.clientY);
      const date = dateStrings[dayIdx];

      if (e.button === 0) {
        setDragMode('create');
        setDragPreview({ date, startHour: hour, endHour: hour + 1 });
        dragStateRef.current = { mode: 'create', slotId: null, origDate: date, origStart: hour, origEnd: hour + 1, startX: e.clientX };
      }
    }
  }, [timeSlots, dateStrings, getHourFromX, getDayIndexFromY]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragMode || !dragStateRef.current) return;
    const st = dragStateRef.current;

    if (dragMode === 'move' && dragPreview) {
      const hour = getHourFromX(e.clientX);
      const dayIdx = getDayIndexFromY(e.clientY);
      const date = dateStrings[dayIdx];
      const duration = st.origEnd - st.origStart;
      const newStart = Math.max(0, Math.min(24 - duration, hour));
      setDragPreview({ date, startHour: newStart, endHour: newStart + duration });
    }

    if (dragMode === 'resize-left' && dragPreview) {
      const hour = getHourFromX(e.clientX);
      const newStart = Math.max(0, Math.min(st.origEnd - MIN_DURATION, hour));
      setDragPreview(prev => prev ? { ...prev, startHour: newStart } : null);
    }

    if (dragMode === 'resize-right' && dragPreview) {
      const hour = getHourFromX(e.clientX) + 1;
      const newEnd = Math.max(st.origStart + MIN_DURATION, Math.min(24, hour));
      setDragPreview(prev => prev ? { ...prev, endHour: newEnd } : null);
    }

    if (dragMode === 'create' && dragPreview) {
      const hour = getHourFromX(e.clientX) + 1;
      const newEnd = Math.max(st.origStart + MIN_DURATION, Math.min(24, hour));
      setDragPreview(prev => prev ? { ...prev, endHour: newEnd } : null);
    }
  }, [dragMode, dragPreview, getHourFromX, getDayIndexFromY, dateStrings]);

  const handleMouseUp = useCallback(() => {
    if (!dragMode || !dragStateRef.current) return;

    if (dragMode === 'create' && dragPreview) {
      setCreatingSlot({ date: dragPreview.date, startHour: dragPreview.startHour, endHour: dragPreview.endHour });
    } else if (dragMode === 'move' && dragPreview && dragSlotId) {
      const conflicts = findConflicts(dragPreview.date, dragPreview.startHour, dragPreview.endHour, dragSlotId);
      if (conflicts.length > 0) {
        setPendingAction({ type: 'move', date: dragPreview.date, startHour: dragPreview.startHour, endHour: dragPreview.endHour, slotId: dragSlotId, conflicts });
      } else {
        moveSlot(dragSlotId, dragPreview.date, dragPreview.startHour, dragPreview.endHour);
      }
    } else if ((dragMode === 'resize-left' || dragMode === 'resize-right') && dragPreview && dragSlotId) {
      const conflicts = findConflicts(dragPreview.date, dragPreview.startHour, dragPreview.endHour, dragSlotId);
      if (conflicts.length > 0) {
        setPendingAction({ type: 'resize', date: dragPreview.date, startHour: dragPreview.startHour, endHour: dragPreview.endHour, slotId: dragSlotId, conflicts });
      } else {
        moveSlot(dragSlotId, dragPreview.date, dragPreview.startHour, dragPreview.endHour);
      }
    }

    setDragMode(null);
    setDragSlotId(null);
    setDragPreview(null);
    dragStateRef.current = null;
  }, [dragMode, dragPreview, dragSlotId, findConflicts, moveSlot]);

  // Global mouseup to catch releases outside the grid
  useEffect(() => {
    if (!dragMode) return;
    const handler = () => handleMouseUp();
    window.addEventListener('mouseup', handler);
    return () => window.removeEventListener('mouseup', handler);
  }, [dragMode, handleMouseUp]);

  // ----- Conflict resolution -----
  const handleConflictResolve = useCallback(async (action: 'overwrite' | 'adjust' | 'cancel') => {
    if (!pendingAction) return;

    if (action === 'cancel') {
      setPendingAction(null);
      return;
    }

    if (action === 'overwrite') {
      await deleteSlots(pendingAction.conflicts.map(s => s.id));
    }

    if (action === 'adjust') {
      await autoAdjustConflicts(pendingAction.date, pendingAction.startHour, pendingAction.endHour, pendingAction.slotId);
    }

    if (pendingAction.slotId) {
      await moveSlot(pendingAction.slotId, pendingAction.date, pendingAction.startHour, pendingAction.endHour);
    }

    setPendingAction(null);
  }, [pendingAction, deleteSlots, autoAdjustConflicts, moveSlot]);

  // ----- Create slot from picker -----
  const handleCreateFromPicker = useCallback(async (projectId: string, date: string, startHour: number, endHour: number) => {
    const conflicts = findConflicts(date, startHour, endHour);
    if (conflicts.length > 0) {
      setPendingAction({ type: 'create', date, startHour, endHour, conflicts });
    }
    await createSlotForced({ projectId, date, startHour, endHour });
    setCreatingSlot(null);
    setShowPicker(null);
  }, [findConflicts, createSlotForced]);

  const handleQuickCreate = useCallback((date: string, hour: number) => {
    setShowPicker({ date, hour });
    setCreatingSlot({ date, startHour: hour, endHour: hour + 1 });
  }, []);

  // ----- Week navigation -----
  const handlePrevWeek = useCallback(() => {
    setCurrentWeekStart(prev => {
      const next = new Date(prev);
      next.setDate(prev.getDate() - 7);
      return next;
    });
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentWeekStart(prev => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + 7);
      return next;
    });
  }, []);

  const weekLabel = useMemo(() => {
    const s = weekDates[0];
    const e = weekDates[6];
    const sm = s.getMonth() + 1, sd = s.getDate();
    const em = e.getMonth() + 1, ed = e.getDate();
    return sm === em ? `${sm}月${sd}日 - ${ed}日` : `${sm}月${sd}日 - ${em}月${ed}日`;
  }, [weekDates]);

  const formatHour = (h: number) => `${h.toString().padStart(2, '0')}:00`;

  return (
    <div className="h-full flex flex-col gap-2 p-2 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-800">本周排期</span>
        <div className="flex items-center gap-1">
          <button onClick={handlePrevWeek} className="px-1.5 py-0.5 text-[10px] text-gray-500 hover:text-indigo-600 cursor-pointer">←</button>
          <span className="text-[10px] text-gray-600 min-w-[100px] text-center">{weekLabel}</span>
          <button onClick={handleNextWeek} className="px-1.5 py-0.5 text-[10px] text-gray-500 hover:text-indigo-600 cursor-pointer">→</button>
        </div>
      </div>

      {/* Today Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-blue-600 mb-0.5">今日已工作</div>
          <div className="text-sm font-bold text-blue-700">{fmtH(Math.round(todayStats.workedHours * 10) / 10)}</div>
        </div>
        <div className="bg-green-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-green-600 mb-0.5">今日计划</div>
          <div className="text-sm font-bold text-green-700">{fmtH(Math.round(todayStats.plannedHours * 10) / 10)}</div>
        </div>
        <div className="bg-amber-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-amber-600 mb-0.5">剩余</div>
          <div className="text-sm font-bold text-amber-700">{fmtH(Math.round(todayStats.remaining * 10) / 10)}</div>
        </div>
      </div>

      {/* Grid */}
      <div className="shrink-0 overflow-auto">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div
            ref={gridRef}
            className="relative select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          >
            {/* Hour header row */}
            <div className="flex bg-white z-10 border-b border-gray-200" style={{ height: 24 }}>
              <div className="shrink-0" style={{ width: DAY_LABEL_WIDTH }} />
              {HOURS.map(h => (
                <div key={h} ref={h === 0 ? firstCellRef : undefined} className="text-[9px] text-gray-400 border-l border-gray-100 flex-1 min-w-0 flex items-center justify-center">
                  {formatHour(h)}
                </div>
              ))}
            </div>

            {/* Day rows */}
            {dateStrings.map((dateStr, dayIdx) => {
              const isToday = dateStr === todayStr;
              const slots = slotsByDate[dateStr] ?? [];

              return (
                <div
                  key={dateStr}
                  className={`flex border-b border-gray-100 relative ${isToday ? 'bg-indigo-50/30' : ''}`}
                  style={{ height: cellSize }}
                >
                  {/* Day label */}
                  <div className="shrink-0 flex flex-col items-center justify-center border-r border-gray-100" style={{ width: DAY_LABEL_WIDTH }}>
                    <span className="text-[9px] text-gray-500">{DAY_LABELS[dayIdx]}</span>
                    <span className={`text-[9px] font-semibold ${isToday ? 'text-indigo-600' : 'text-slate-700'}`}>
                      {formatDate(weekDates[dayIdx])}
                    </span>
                  </div>

                  {/* Hour cells (background grid) */}
                  <div className="flex flex-1 relative min-w-0" data-grid-cell>
                    {HOURS.map(h => (
                      <div
                        key={h}
                        className="border-l border-gray-100 h-full cursor-pointer hover:bg-gray-50/50 flex-1 min-w-0"
                        onClick={() => handleQuickCreate(dateStr, h)}
                      />
                    ))}

                    {/* Rendered time blocks */}
                    {slots.map(slot => {
                      const isDragging = !!(dragMode && slot.id === dragSlotId);
                      const proj = projectMap[slot.projectId];
                      if (!proj) return null;
                      const isTodaySlot = slot.date === todayDateStr;
                      let progress = 0;
                      if (isTodaySlot) {
                        const elapsed = Math.max(0, Math.min(slot.endHour, nowHour) - slot.startHour);
                        progress = (slot.endHour - slot.startHour) > 0 ? elapsed / (slot.endHour - slot.startHour) : 0;
                      } else if (slot.date < todayDateStr) {
                        progress = 1;
                      }
                      return (
                        <ScheduleBlock
                          key={slot.id}
                          slot={slot}
                          color={proj.color}
                          name={proj.name}
                          isDragging={isDragging}
                          isActiveTimer={activeProjectId === slot.projectId}
                          progress={progress}
                          onDelete={() => deleteSlot(slot.id)}
                        />
                      );
                    })}

                    {/* Current time indicator */}
                    {isToday && <CurrentTimeIndicator />}

                    {/* Drag preview */}
                    {dragPreview && dragPreview.date === dateStr && (() => {
                      const dragSlot = dragSlotId ? timeSlots.find(s => s.id === dragSlotId) : null;
                      const dragProj = dragSlot ? projectMap[dragSlot.projectId] : null;
                      const previewColor = dragProj?.color ?? '#818cf8';
                      return (
                        <div
                          className="absolute top-0.5 bottom-0.5 rounded z-20 pointer-events-none flex items-center justify-center opacity-80"
                          style={{
                            left: `${(dragPreview.startHour / 24) * 100}%`,
                            width: `${((dragPreview.endHour - dragPreview.startHour) / 24) * 100}%`,
                            backgroundColor: previewColor,
                            border: `2px solid ${previewColor}`,
                            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                          }}
                        >
                          <span className="text-[9px] text-white font-medium drop-shadow-sm">
                            {dragProj?.name
                              ? `${dragProj.name} ${formatHour(dragPreview.startHour)}-${formatHour(dragPreview.endHour)}`
                              : `${formatHour(dragPreview.startHour)}-${formatHour(dragPreview.endHour)}`
                            }
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Today's Entries */}
      <div className="bg-white rounded-lg border border-gray-200 p-3 flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-bold text-slate-800">今日详情</span>
        </div>

        {todayEntries.length === 0 ? (
          <div className="text-center text-gray-400 text-[10px] py-2">
            今天还没有记录
          </div>
        ) : (
          <div className="space-y-0.5 overflow-y-auto flex-1 min-h-0">
            {todayEntries.map(entry => {
              const isActive = entry.endTime === null;
              const startTime = formatTime(entry.startTime);
              const endTime = entry.endTime ? formatTime(entry.endTime) : '...';
              const duration = isActive
                ? formatDuration(Math.floor((Date.now() - new Date(entry.startTime).getTime()) / 1000))
                : formatDuration(entry.duration);
              const proj = projectMap[entry.projectId];

              return (
                <div
                  key={entry.id}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded text-[10px] ${isActive ? 'bg-indigo-50' : ''}`}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: proj?.color ?? '#999' }}
                  />
                  <span className="text-gray-700 font-medium truncate max-w-[60px]">
                    {proj?.name ?? '未知'}
                  </span>
                  <span className="text-gray-400">
                    {startTime} - {endTime}
                  </span>
                  <span className="text-gray-500 ml-auto">{duration}</span>
                  {isActive && (
                    <span className="text-green-600 font-medium flex-shrink-0">
                      ▶ 计时中
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Project Picker Popup */}
      {(creatingSlot || showPicker) && (
        <ProjectPicker
          projects={activeProjects}
          onCreate={handleCreateFromPicker}
          onClose={() => { setCreatingSlot(null); setShowPicker(null); }}
          date={creatingSlot?.date ?? showPicker?.date ?? ''}
          startHour={creatingSlot?.startHour ?? showPicker?.hour ?? 0}
          endHour={creatingSlot?.endHour ?? (showPicker ? showPicker.hour + 1 : 1)}
        />
      )}

      {/* Conflict Dialog */}
      {pendingAction && (
        <ConflictDialog
          conflicts={pendingAction.conflicts}
          projectMap={projectMap}
          onResolve={handleConflictResolve}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Schedule Block
// ---------------------------------------------------------------------------

function ScheduleBlock({ slot, color, name, isDragging, isActiveTimer, progress, onDelete }: {
  slot: TimeSlot;
  color: string;
  name: string;
  isDragging?: boolean;
  isActiveTimer?: boolean;
  progress?: number;
  onDelete: () => void;
}) {
  return (
    <div
      data-slot-id={slot.id}
      className={`absolute top-0.5 bottom-0.5 rounded cursor-grab active:cursor-grabbing z-10 flex items-center justify-center overflow-hidden group transition-opacity ${isDragging ? 'opacity-30' : 'opacity-100'} ${isActiveTimer ? 'ring-2 ring-white ring-offset-1 animate-pulse' : ''}`}
      style={{
        left: `${(slot.startHour / 24) * 100}%`,
        width: `${((slot.endHour - slot.startHour) / 24) * 100}%`,
        backgroundColor: color,
        boxShadow: isDragging ? 'none' : '0 1px 3px rgba(0,0,0,0.1)',
      }}
    >
      {/* Left resize handle */}
      <div
        data-edge="left"
        className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize flex items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity"
      >
        <div className="w-0.5 h-3 bg-white/70 rounded-full" />
      </div>
      {/* Content */}
      <span className="text-[9px] text-white font-medium truncate pointer-events-none drop-shadow-sm">
        {name}
      </span>
      {/* Right resize handle */}
      <div
        data-edge="right"
        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize flex items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity"
      >
        <div className="w-0.5 h-3 bg-white/70 rounded-full" />
      </div>
      {/* Progress bar */}
      {progress != null && progress > 0 && (
        <div className="absolute bottom-0.5 left-1 right-1 h-1 rounded-full bg-white/25 overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full bg-white/70 transition-all duration-300"
            style={{ width: `${Math.min(100, progress * 100)}%` }}
          />
        </div>
      )}
      {/* Delete button */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-white/80 text-gray-500 hover:bg-red-500 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-30 cursor-pointer text-[10px] leading-none"
      >
        ×
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Current Time Indicator
// ---------------------------------------------------------------------------

function CurrentTimeIndicator() {
  const [position, setPosition] = useState(() => {
    const now = new Date();
    const fraction = (now.getHours() + now.getMinutes() / 60) / 24;
    return fraction;
  });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const fraction = (now.getHours() + now.getMinutes() / 60) / 24;
      setPosition(fraction);
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="absolute top-0 bottom-0 w-0.5 bg-red-400 z-15 pointer-events-none"
      style={{ left: `${position * 100}%` }}
    >
      <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-red-400" />
    </div>
  );
}

function ProjectPicker({ projects, onCreate, onClose, date, startHour, endHour }: {
  projects: Array<{ id: string; name: string; color: string }>;
  onCreate: (projectId: string, date: string, startHour: number, endHour: number) => void;
  onClose: () => void;
  date: string;
  startHour: number;
  endHour: number;
}) {
  const formatHour = (h: number) => `${h.toString().padStart(2, '0')}:00`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl p-4 w-64" onClick={e => e.stopPropagation()}>
        <div className="text-xs font-bold text-slate-800 mb-1">选择项目</div>
        <div className="text-[10px] text-gray-500 mb-3">{date} {formatHour(startHour)}-{formatHour(endHour)}</div>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {projects.map(p => (
            <button
              key={p.id}
              onClick={() => onCreate(p.id, date, startHour, endHour)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 cursor-pointer text-left"
            >
              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
              <span className="text-xs text-slate-700">{p.name}</span>
            </button>
          ))}
        </div>
        <button onClick={onClose} className="mt-3 w-full text-xs text-gray-400 hover:text-gray-600 cursor-pointer">取消</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Conflict Dialog
// ---------------------------------------------------------------------------

function ConflictDialog({ conflicts, projectMap, onResolve }: {
  conflicts: TimeSlot[];
  projectMap: Record<string, { name: string; color: string }>;
  onResolve: (action: 'overwrite' | 'adjust' | 'cancel') => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-lg shadow-xl p-4 w-80">
        <div className="text-xs font-bold text-slate-800 mb-2">时间冲突</div>
        <p className="text-[10px] text-gray-600 mb-2">
          与以下排期冲突：
        </p>
        <div className="space-y-1 mb-3">
          {conflicts.map(c => {
            const proj = projectMap[c.projectId];
            return (
              <div key={c.id} className="flex items-center gap-1.5 text-[10px]">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: proj?.color ?? '#999' }} />
                <span className="text-slate-700">{proj?.name ?? '未知'}</span>
                <span className="text-gray-400">{c.startHour}:00-{c.endHour}:00</span>
              </div>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onResolve('overwrite')}
            className="flex-1 px-2 py-1.5 text-[10px] text-white bg-red-500 hover:bg-red-600 rounded cursor-pointer"
          >
            覆盖
          </button>
          <button
            onClick={() => onResolve('adjust')}
            className="flex-1 px-2 py-1.5 text-[10px] text-white bg-amber-500 hover:bg-amber-600 rounded cursor-pointer"
          >
            自动调整
          </button>
          <button
            onClick={() => onResolve('cancel')}
            className="flex-1 px-2 py-1.5 text-[10px] text-gray-600 border border-gray-200 hover:bg-gray-50 rounded cursor-pointer"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
