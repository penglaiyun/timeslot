import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { TimeEntry, Project } from '../../types';
import { useSchedules } from '../../hooks/useSchedules';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useProjects } from '../../hooks/useProjects';
import { getWeekDates, formatTime, formatDate, isToday } from '../../utils/time';

interface TodayDetailProps {
  entries: TimeEntry[];
  activeEntry: TimeEntry | null;
  projects: Project[];
  onManualEntry: () => void;
}

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export function TodayDetail({ entries, activeEntry, projects, onManualEntry }: TodayDetailProps) {
  const { schedules } = useSchedules();
  const { getByDateRange } = useTimeEntries();
  const { activeProjects } = useProjects();

  // Get today's date string for filtering
  const todayStr = new Date().toISOString().slice(0, 10);

  // Get week dates
  const weekDates = useMemo(() => getWeekDates(new Date()), []);

  // Today's entries sorted by startTime
  const todayEntries = useMemo(() => {
    return entries
      .filter(e => isToday(e.startTime))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [entries]);

  // Get project name by id
  const getProjectName = (projectId: string): string => {
    return projects.find(p => p.id === projectId)?.name ?? '未知项目';
  };

  // Get project color by id
  const getProjectColor = (projectId: string): string => {
    return projects.find(p => p.id === projectId)?.color ?? '#94a3b8';
  };

  // Week schedule data for mini timeline
  const weekScheduleData = useMemo(() => {
    const weekStart = weekDates[0].toISOString().slice(0, 10);
    const weekEnd = weekDates[6].toISOString().slice(0, 10);
    const weekSchedules = schedules.filter(s => s.date >= weekStart && s.date <= weekEnd);
    const weekTimeEntries = getByDateRange(weekStart, weekEnd);

    // Build a map: projectId -> date -> { planned, actual }
    const map: Record<string, Record<string, { planned: number; actual: number }>> = {};

    for (const sched of weekSchedules) {
      if (!map[sched.projectId]) map[sched.projectId] = {};
      if (!map[sched.projectId][sched.date]) {
        map[sched.projectId][sched.date] = { planned: 0, actual: 0 };
      }
      map[sched.projectId][sched.date].planned += sched.plannedHours;
    }

    for (const entry of weekTimeEntries) {
      if (entry.duration > 0 || entry.endTime === null) {
        const dateStr = entry.startTime.slice(0, 10);
        const durationHours = entry.endTime === null
          ? (Date.now() - new Date(entry.startTime).getTime()) / 3600000
          : entry.duration / 3600;

        if (!map[entry.projectId]) map[entry.projectId] = {};
        if (!map[entry.projectId][dateStr]) {
          map[entry.projectId][dateStr] = { planned: 0, actual: 0 };
        }
        map[entry.projectId][dateStr].actual += durationHours;
      }
    }

    return map;
  }, [weekDates, schedules, getByDateRange]);

  // Today's stats
  const todayStats = useMemo(() => {
    const workedSeconds = todayEntries.reduce((sum, e) => {
      if (e.endTime !== null) return sum + e.duration;
      // Active entry: calculate elapsed
      return sum + Math.floor((Date.now() - new Date(e.startTime).getTime()) / 1000);
    }, 0);
    const workedHours = workedSeconds / 3600;

    const plannedHours = schedules
      .filter(s => s.date === todayStr)
      .reduce((sum, s) => sum + s.plannedHours, 0);

    const remaining = Math.max(0, plannedHours - workedHours);

    return { workedHours, plannedHours, remaining };
  }, [todayEntries, schedules, todayStr]);

  // Format hours for display
  const fmtHours = (h: number): string => {
    if (h === 0) return '0h';
    return h < 0.1 ? '0h' : h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
  };

  // Format duration from seconds
  const fmtDuration = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    if (m > 0) return `${m}m`;
    return `${Math.floor(seconds / 60)}m`;
  };

  // Check if today is a given date
  const isDateToday = (date: Date): boolean => {
    const now = new Date();
    return (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate()
    );
  };

  // Active project IDs that have schedules or entries this week
  const relevantProjectIds = useMemo(() => {
    return activeProjects.map(p => p.id);
  }, [activeProjects]);

  return (
    <div className="space-y-3">
      {/* Mini Timeline Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-800">本周排期</span>
          <Link
            to="/timeline"
            className="text-[10px] text-indigo-500 hover:text-indigo-600"
          >
            编辑排期 →
          </Link>
        </div>

        {/* Timeline grid */}
        <div className="overflow-x-auto">
          <table className="w-full text-[10px]">
            <thead>
              <tr>
                <th className="text-left text-gray-400 font-normal w-16 pb-1 pr-1" />
                {weekDates.map((date, i) => {
                  const isTodayCol = isDateToday(date);
                  return (
                    <th
                      key={i}
                      className={`text-center font-normal pb-1 px-0.5 min-w-[36px] ${
                        isTodayCol ? 'text-indigo-600 font-bold' : 'text-gray-400'
                      }`}
                    >
                      <div>{DAY_LABELS[i]}</div>
                      <div className={`${isTodayCol ? 'text-indigo-500' : 'text-gray-300'}`}>
                        {formatDate(date)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {relevantProjectIds.map(projectId => {
                const project = projects.find(p => p.id === projectId);
                if (!project) return null;
                const projectData = weekScheduleData[projectId] ?? {};

                return (
                  <tr key={projectId}>
                    <td className="pr-1 py-0.5">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="text-gray-600 truncate max-w-[52px]">
                          {project.name.length > 4 ? project.name.slice(0, 4) + '..' : project.name}
                        </span>
                      </div>
                    </td>
                    {weekDates.map((date, i) => {
                      const dateStr = date.toISOString().slice(0, 10);
                      const cellData = projectData[dateStr];
                      const isTodayCol = isDateToday(date);
                      const hasActual = cellData && cellData.actual > 0;
                      const hasPlanned = cellData && cellData.planned > 0;

                      return (
                        <td key={i} className="py-0.5 px-0.5 text-center">
                          <div
                            className={`rounded px-0.5 py-0.5 min-h-[20px] flex items-center justify-center ${
                              isTodayCol ? 'ring-1 ring-indigo-300' : ''
                            }`}
                            style={{
                              backgroundColor: hasActual || hasPlanned
                                ? project.color
                                : 'transparent',
                              opacity: hasActual ? 1 : hasPlanned ? 0.3 : 0,
                              color: hasActual ? '#fff' : hasPlanned ? '#000' : 'transparent',
                            }}
                          >
                            {(hasActual || hasPlanned) && (
                              <span className="font-medium">
                                {hasActual
                                  ? fmtHours(Math.round(cellData.actual * 10) / 10)
                                  : `${cellData.planned}h`}
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Daily totals row */}
              <tr className="border-t border-gray-100">
                <td className="pr-1 py-0.5 text-gray-400">合计</td>
                {weekDates.map((date, i) => {
                  const dateStr = date.toISOString().slice(0, 10);
                  const isTodayCol = isDateToday(date);
                  let totalPlanned = 0;
                  let totalActual = 0;

                  for (const pid of relevantProjectIds) {
                    const cellData = weekScheduleData[pid]?.[dateStr];
                    if (cellData) {
                      totalPlanned += cellData.planned;
                      totalActual += cellData.actual;
                    }
                  }

                  return (
                    <td
                      key={i}
                      className={`py-0.5 px-0.5 text-center font-medium ${
                        isTodayCol ? 'text-indigo-600' : 'text-gray-500'
                      }`}
                    >
                      {totalPlanned > 0 || totalActual > 0 ? (
                        <span>{fmtHours(Math.round(Math.max(totalPlanned, totalActual) * 10) / 10)}</span>
                      ) : (
                        <span className="text-gray-300">-</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Today's Entries Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-800">今日详情</span>
          <button
            onClick={onManualEntry}
            className="text-[10px] text-indigo-500 hover:text-indigo-600 cursor-pointer"
          >
            + 手动记录
          </button>
        </div>

        {todayEntries.length === 0 && !activeEntry?.startTime?.startsWith(todayStr) ? (
          <div className="text-center text-gray-400 text-[10px] py-4">
            今天还没有记录
          </div>
        ) : (
          <div className="space-y-1">
            {todayEntries.map(entry => {
              const isActive = entry.endTime === null;
              const startTime = formatTime(entry.startTime);
              const endTime = entry.endTime ? formatTime(entry.endTime) : '...';
              const duration = isActive
                ? fmtDuration(Math.floor((Date.now() - new Date(entry.startTime).getTime()) / 1000))
                : fmtDuration(entry.duration);

              return (
                <div
                  key={entry.id}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded text-[10px] ${
                    isActive ? 'bg-indigo-50' : ''
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: getProjectColor(entry.projectId) }}
                  />
                  <span className="text-gray-700 font-medium truncate max-w-[60px]">
                    {getProjectName(entry.projectId)}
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

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-blue-600 mb-0.5">今日已工作</div>
          <div className="text-sm font-bold text-blue-700">
            {fmtHours(Math.round(todayStats.workedHours * 10) / 10)}
          </div>
        </div>
        <div className="bg-green-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-green-600 mb-0.5">今日计划</div>
          <div className="text-sm font-bold text-green-700">
            {fmtHours(Math.round(todayStats.plannedHours * 10) / 10)}
          </div>
        </div>
        <div className="bg-amber-50 rounded-lg p-2 text-center">
          <div className="text-[10px] text-amber-600 mb-0.5">剩余</div>
          <div className="text-sm font-bold text-amber-700">
            {fmtHours(Math.round(todayStats.remaining * 10) / 10)}
          </div>
        </div>
      </div>
    </div>
  );
}
