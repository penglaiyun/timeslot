import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useProjects } from '../../hooks/useProjects';
import { useSchedules } from '../../hooks/useSchedules';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useSettings } from '../../hooks/useSettings';
import { getWeekDates, formatDate } from '../../utils/time';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface EditingCell {
  projectId: string;
  date: string;
}

export function Timeline() {
  const { activeProjects } = useProjects();
  const { schedules, upsert } = useSchedules();
  const { entries } = useTimeEntries();
  const { settings } = useSettings();

  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date();
    const weekDates = getWeekDates(now);
    return weekDates[0];
  });
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState('');
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const inputRef = useRef<HTMLInputElement>(null);

  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);

  const weekStartStr = weekDates[0].toISOString().slice(0, 10);
  const weekEndStr = weekDates[6].toISOString().slice(0, 10);

  // Filter schedules and entries to current week range
  const weekSchedules = useMemo(
    () => schedules.filter(s => s.date >= weekStartStr && s.date <= weekEndStr),
    [schedules, weekStartStr, weekEndStr],
  );

  const weekEntries = useMemo(
    () => entries.filter(e => {
      const day = e.startTime.slice(0, 10);
      return day >= weekStartStr && day <= weekEndStr;
    }),
    [entries, weekStartStr, weekEndStr],
  );

  // Actual hours per project+date from time entries
  const actualHoursMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of weekEntries) {
      if (entry.duration > 0) {
        const day = entry.startTime.slice(0, 10);
        const key = `${entry.projectId}::${day}`;
        map[key] = (map[key] ?? 0) + entry.duration / 3600;
      }
    }
    return map;
  }, [weekEntries]);

  // Date string for each day in the week
  const dateStrings = useMemo(
    () => weekDates.map(d => d.toISOString().slice(0, 10)),
    [weekDates],
  );

  // Planned hours per project+date from schedules
  // For projects without explicit schedules, fall back to maxDailyHours on work days
  const plannedHoursMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of weekSchedules) {
      const key = `${s.projectId}::${s.date}`;
      map[key] = s.plannedHours;
    }
    // Auto-fill long-term projects on work days
    for (const project of activeProjects) {
      const maxDaily = project.maxDailyHours ?? 3;
      for (let i = 0; i < 7; i++) {
        const dateStr = dateStrings[i];
        const key = `${project.id}::${dateStr}`;
        if (map[key] !== undefined) continue;
        const dayOfWeek = weekDates[i].getDay();
        if (settings.workDays.includes(dayOfWeek)) {
          map[key] = maxDaily;
        }
      }
    }
    return map;
  }, [weekSchedules, activeProjects, dateStrings, weekDates, settings.workDays]);

  // Check which days are today
  const todayStr = new Date().toISOString().slice(0, 10);

  // Focus input when editing
  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

  const handlePrevWeek = useCallback(() => {
    setCurrentWeekStart(prev => {
      const next = new Date(prev);
      next.setDate(prev.getDate() - 7);
      return next;
    });
    setEditingCell(null);
  }, []);

  const handleNextWeek = useCallback(() => {
    setCurrentWeekStart(prev => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + 7);
      return next;
    });
    setEditingCell(null);
  }, []);

  const handleCellClick = useCallback((projectId: string, date: string) => {
    const key = `${projectId}::${date}`;
    const current = plannedHoursMap[key] ?? 0;
    setEditingCell({ projectId, date });
    setEditValue(current > 0 ? String(current) : '');
  }, [plannedHoursMap]);

  const handleSave = useCallback(async () => {
    if (!editingCell) return;
    const hours = parseFloat(editValue);
    if (!isNaN(hours) && hours >= 0) {
      await upsert(editingCell.projectId, editingCell.date, hours);
    }
    setEditingCell(null);
    setEditValue('');
  }, [editingCell, editValue, upsert]);

  const handleCancel = useCallback(() => {
    setEditingCell(null);
    setEditValue('');
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  }, [handleSave, handleCancel]);

  // Format the week range label
  const weekLabel = useMemo(() => {
    const start = weekDates[0];
    const end = weekDates[6];
    const startMonth = start.getMonth() + 1;
    const startDay = start.getDate();
    const endMonth = end.getMonth() + 1;
    const endDay = end.getDate();
    if (startMonth === endMonth) {
      return `${startMonth}月${startDay}日 - ${endDay}日`;
    }
    return `${startMonth}月${startDay}日 - ${endMonth}月${endDay}日`;
  }, [weekDates]);

  return (
    <div className="p-4 bg-white min-h-[calc(100vh-80px)]">
      {/* Top Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevWeek}
            className="px-2 py-1 text-xs text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
          >
            &larr; 上一周
          </button>
          <span className="text-sm font-semibold text-slate-800 min-w-[140px] text-center">
            {weekLabel}
          </span>
          <button
            onClick={handleNextWeek}
            className="px-2 py-1 text-xs text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer transition-colors"
          >
            下一周 &rarr;
          </button>
        </div>

        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          <button
            onClick={() => setViewMode('week')}
            className={`px-3 py-1 text-xs cursor-pointer transition-colors ${
              viewMode === 'week'
                ? 'bg-indigo-500 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            周
          </button>
          <button
            onClick={() => setViewMode('month')}
            className={`px-3 py-1 text-xs cursor-pointer transition-colors ${
              viewMode === 'month'
                ? 'bg-indigo-500 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            月
          </button>
        </div>
      </div>

      {/* Schedule Grid */}
      {activeProjects.length === 0 ? (
        <div className="text-center text-gray-400 text-sm py-12">
          暂无活跃项目，请先创建项目
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            {/* Header */}
            <thead>
              <tr>
                <th className="w-28 min-w-[112px] px-2 py-2 text-left text-[10px] font-medium text-gray-400 border-b border-gray-200">
                  &nbsp;
                </th>
                {weekDates.map((date, i) => {
                  const isToday = dateStrings[i] === todayStr;
                  return (
                    <th
                      key={dateStrings[i]}
                      className={`px-2 py-2 text-center text-[10px] font-medium border-b border-gray-200 min-w-[72px] ${
                        isToday ? 'bg-indigo-50 text-indigo-600' : 'text-gray-400'
                      }`}
                    >
                      <div>{DAY_LABELS[i]}</div>
                      <div className="font-semibold">{formatDate(date)}</div>
                    </th>
                  );
                })}
                <th className="px-2 py-2 text-center text-[10px] font-medium text-gray-400 border-b border-gray-200 min-w-[56px]">
                  周计
                </th>
              </tr>
            </thead>

            {/* Project Rows */}
            <tbody>
              {activeProjects.map(project => {
                let weeklyTotal = 0;
                const isLongterm = project.deadline === undefined && (project.estimatedHours === undefined || project.estimatedHours === 0);

                return (
                  <tr key={project.id}>
                    {/* Project Label */}
                    <td className="px-2 py-1.5 border-b border-gray-100">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="text-xs text-slate-700 truncate max-w-[80px]">
                          {project.name}
                        </span>
                        {isLongterm && (
                          <span className="text-[8px] text-indigo-400 shrink-0">∞</span>
                        )}
                      </div>
                    </td>

                    {/* Day Cells */}
                    {dateStrings.map((dateStr) => {
                      const key = `${project.id}::${dateStr}`;
                      const planned = plannedHoursMap[key] ?? 0;
                      const actual = actualHoursMap[key] ?? 0;
                      const isEditing =
                        editingCell?.projectId === project.id &&
                        editingCell?.date === dateStr;
                      const isToday = dateStr === todayStr;
                      const hasExplicitSchedule = weekSchedules.some(s => s.projectId === project.id && s.date === dateStr);

                      weeklyTotal += planned;

                      return (
                        <td
                          key={dateStr}
                          className={`px-1 py-1.5 border-b border-gray-100 text-center ${
                            isToday ? 'bg-indigo-50/40' : ''
                          }`}
                        >
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-0.5">
                              <input
                                ref={inputRef}
                                type="number"
                                min="0"
                                max="24"
                                step="0.5"
                                value={editValue}
                                onChange={e => setEditValue(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={handleSave}
                                className="w-10 px-1 py-0.5 text-xs text-center border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-400"
                              />
                            </div>
                          ) : actual > 0 ? (
                            <button
                              onClick={() => handleCellClick(project.id, dateStr)}
                              className="w-full py-1 px-1 rounded text-xs font-medium text-white cursor-pointer hover:opacity-90 transition-opacity"
                              style={{ backgroundColor: project.color }}
                              title={`实际: ${actual.toFixed(1)}h / 计划: ${planned.toFixed(1)}h`}
                            >
                              {planned > 0 ? planned : actual.toFixed(1)}
                            </button>
                          ) : planned > 0 ? (
                            <button
                              onClick={() => handleCellClick(project.id, dateStr)}
                              className={`w-full py-1 px-1 rounded text-xs font-medium border border-dashed cursor-pointer hover:opacity-80 transition-opacity ${
                                isLongterm && !hasExplicitSchedule ? 'italic opacity-70' : ''
                              }`}
                              style={{
                                backgroundColor: `${project.color}40`,
                                borderColor: project.color,
                                color: project.color,
                              }}
                            >
                              {planned}
                            </button>
                          ) : (
                            <button
                              onClick={() => handleCellClick(project.id, dateStr)}
                              className="w-full py-1 px-1 rounded text-xs text-gray-300 border border-dashed border-gray-300 cursor-pointer hover:border-gray-400 hover:text-gray-400 transition-colors"
                            >
                              &mdash;
                            </button>
                          )}
                        </td>
                      );
                    })}

                    {/* Weekly Total */}
                    <td className="px-2 py-1.5 border-b border-gray-100 text-center">
                      <span className="text-xs font-semibold text-slate-700">
                        {weeklyTotal > 0 ? weeklyTotal : ''}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {/* Totals Row */}
              <tr>
                <td className="px-2 py-2 text-xs font-semibold text-slate-600 border-t border-gray-300">
                  日合计
                </td>
                {dateStrings.map((dateStr) => {
                  let dayTotal = 0;
                  for (const project of activeProjects) {
                    const key = `${project.id}::${dateStr}`;
                    dayTotal += plannedHoursMap[key] ?? 0;
                  }
                  const isToday = dateStr === todayStr;
                  return (
                    <td
                      key={dateStr}
                      className={`px-2 py-2 text-center border-t border-gray-300 ${
                        isToday ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-600">
                        {dayTotal > 0 ? dayTotal : ''}
                      </span>
                    </td>
                  );
                })}
                <td className="px-2 py-2 text-center border-t border-gray-300">
                  {(() => {
                    let grandTotal = 0;
                    for (const project of activeProjects) {
                      for (const dateStr of dateStrings) {
                        const key = `${project.id}::${dateStr}`;
                        grandTotal += plannedHoursMap[key] ?? 0;
                      }
                    }
                    return (
                      <span className="text-xs font-bold text-indigo-600">
                        {grandTotal > 0 ? grandTotal : ''}
                      </span>
                    );
                  })()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
