import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useProjects } from '../../hooks/useProjects';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useSchedules } from '../../hooks/useSchedules';
import { useSettings } from '../../hooks/useSettings';
import { getWeekDates } from '../../utils/time';

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

function formatDateISO(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDateRangeLabel(dates: Date[]): string {
  const start = dates[0];
  const end = dates[6];
  const fmt = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  return `${fmt(start)} - ${fmt(end)}`;
}

interface ProjectTotals {
  id: string;
  name: string;
  color: string;
  totalSeconds: number;
}

interface DayData {
  day: string;
  date: string;
  [projectName: string]: string | number;
}

export function Reports() {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  });

  const { activeProjects } = useProjects();
  const { entries } = useTimeEntries();
  const { getByDateRange: getSchedulesByDateRange } = useSchedules();
  const { settings } = useSettings();

  const weekDates = useMemo(() => getWeekDates(currentWeekStart), [currentWeekStart]);
  const weekStartISO = formatDateISO(weekDates[0]);
  const weekEndISO = formatDateISO(weekDates[6]);

  // Previous week dates for comparison
  const prevWeekStart = useMemo(() => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() - 7);
    return d;
  }, [currentWeekStart]);

  const prevWeekDates = useMemo(() => getWeekDates(prevWeekStart), [prevWeekStart]);
  const prevWeekStartISO = formatDateISO(prevWeekDates[0]);
  const prevWeekEndISO = formatDateISO(prevWeekDates[6]);

  // Current week entries
  const weekEntries = useMemo(
    () =>
      entries.filter((e) => {
        const day = e.startTime.slice(0, 10);
        return day >= weekStartISO && day <= weekEndISO && e.duration > 0;
      }),
    [entries, weekStartISO, weekEndISO],
  );

  // Previous week entries
  const prevWeekEntries = useMemo(
    () =>
      entries.filter((e) => {
        const day = e.startTime.slice(0, 10);
        return day >= prevWeekStartISO && day <= prevWeekEndISO && e.duration > 0;
      }),
    [entries, prevWeekStartISO, prevWeekEndISO],
  );

  // Schedules for current week
  const weekSchedules = useMemo(
    () => getSchedulesByDateRange(weekStartISO, weekEndISO),
    [getSchedulesByDateRange, weekStartISO, weekEndISO],
  );

  // --- Computed data ---

  const totalWeekHours = useMemo(
    () => weekEntries.reduce((sum, e) => sum + e.duration, 0) / 3600,
    [weekEntries],
  );

  const prevWeekTotalHours = useMemo(
    () => prevWeekEntries.reduce((sum, e) => sum + e.duration, 0) / 3600,
    [prevWeekEntries],
  );

  const weekChangePercent = useMemo(() => {
    if (prevWeekTotalHours === 0) return null;
    return ((totalWeekHours - prevWeekTotalHours) / prevWeekTotalHours) * 100;
  }, [totalWeekHours, prevWeekTotalHours]);

  const activeProjectIds = useMemo(
    () => new Set(weekEntries.map((e) => e.projectId)),
    [weekEntries],
  );

  const activeProjectCount = activeProjectIds.size;

  // Days with entries
  const daysWithEntries = useMemo(() => {
    const daySet = new Set(weekEntries.map((e) => e.startTime.slice(0, 10)));
    return daySet.size;
  }, [weekEntries]);

  const dailyAverage = daysWithEntries > 0 ? totalWeekHours / daysWithEntries : 0;

  // Planned hours
  const plannedHours = useMemo(
    () => weekSchedules.reduce((sum, s) => sum + s.plannedHours, 0),
    [weekSchedules],
  );

  const completionRate = plannedHours > 0 ? (totalWeekHours / plannedHours) * 100 : 0;

  // --- Bar chart data: hours per project per day ---

  const barChartData = useMemo<DayData[]>(() => {
    return weekDates.map((date, idx) => {
      const dateStr = formatDateISO(date);
      const dayEntry: DayData = {
        day: DAY_LABELS[idx],
        date: dateStr,
      };

      const dayEntries = weekEntries.filter((e) => e.startTime.slice(0, 10) === dateStr);
      for (const entry of dayEntries) {
        const project = activeProjects.find((p) => p.id === entry.projectId);
        const name = project?.name ?? '未知';
        dayEntry[name] = ((dayEntry[name] as number) ?? 0) + entry.duration / 3600;
      }

      return dayEntry;
    });
  }, [weekDates, weekEntries, activeProjects]);

  // Unique project names used in bar chart
  const barProjectNames = useMemo(() => {
    const names = new Set<string>();
    for (const day of barChartData) {
      for (const key of Object.keys(day)) {
        if (key !== 'day' && key !== 'date') {
          names.add(key);
        }
      }
    }
    return Array.from(names);
  }, [barChartData]);

  // --- Pie chart data: total hours per project ---

  const pieData = useMemo(() => {
    const map: Record<string, ProjectTotals> = {};

    for (const entry of weekEntries) {
      const project = activeProjects.find((p) => p.id === entry.projectId);
      const existing = map[entry.projectId];
      if (existing) {
        map[entry.projectId] = {
          ...existing,
          totalSeconds: existing.totalSeconds + entry.duration,
        };
      } else {
        map[entry.projectId] = {
          id: entry.projectId,
          name: project?.name ?? '未知',
          color: project?.color ?? '#94a3b8',
          totalSeconds: entry.duration,
        };
      }
    }

    return Object.values(map).sort((a, b) => b.totalSeconds - a.totalSeconds);
  }, [weekEntries, activeProjects]);

  // --- Navigation ---

  const goToPrevWeek = () => {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 7);
      return d;
    });
  };

  const goToNextWeek = () => {
    setCurrentWeekStart((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 7);
      return d;
    });
  };

  // --- Render helpers ---

  const renderChangeIndicator = (pct: number | null) => {
    if (pct === null) return <span className="text-xs text-gray-400 ml-1">--</span>;
    if (Math.abs(pct) < 0.5) return <span className="text-xs text-gray-400 ml-1">0%</span>;
    const isUp = pct > 0;
    return (
      <span className={`text-xs ml-1 ${isUp ? 'text-green-500' : 'text-red-500'}`}>
        {isUp ? '+' : ''}
        {pct.toFixed(0)}%
      </span>
    );
  };

  return (
    <div className="p-4 max-w-6xl mx-auto space-y-4">
      {/* Top Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={goToPrevWeek}
            className="px-2 py-1 text-xs text-gray-600 bg-white border border-gray-200 rounded hover:bg-gray-50 cursor-pointer transition-colors"
          >
            &larr; 上一周
          </button>
          <span className="text-sm font-medium text-slate-800">
            {formatDateRangeLabel(weekDates)}
          </span>
          <button
            onClick={goToNextWeek}
            className="px-2 py-1 text-xs text-gray-600 bg-white border border-gray-200 rounded hover:bg-gray-50 cursor-pointer transition-colors"
          >
            下一周 &rarr;
          </button>
        </div>
        <div className="flex bg-white border border-gray-200 rounded overflow-hidden">
          <button className="px-3 py-1 text-xs bg-indigo-500 text-white cursor-default">
            周
          </button>
          <button className="px-3 py-1 text-xs text-gray-500 cursor-not-allowed opacity-50">
            月
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-3">
        {/* Total Hours */}
        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
          <div className="text-[10px] text-gray-500 mb-1">总工时</div>
          <div className="flex items-baseline justify-center">
            <span className="text-xl font-bold text-slate-800">
              {totalWeekHours.toFixed(1)}h
            </span>
            {renderChangeIndicator(weekChangePercent)}
          </div>
        </div>

        {/* Active Projects */}
        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
          <div className="text-[10px] text-gray-500 mb-1">活跃项目</div>
          <div className="text-xl font-bold text-slate-800">{activeProjectCount}</div>
        </div>

        {/* Daily Average */}
        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
          <div className="text-[10px] text-gray-500 mb-1">日均工时</div>
          <div className="flex items-baseline justify-center">
            <span className="text-xl font-bold text-slate-800">
              {dailyAverage.toFixed(1)}h
            </span>
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">
            目标 {settings.dailyGoalHours}h/天
          </div>
        </div>

        {/* Completion Rate */}
        <div className="bg-white border border-gray-200 rounded-lg p-3 text-center">
          <div className="text-[10px] text-gray-500 mb-1">完成率</div>
          <div className="text-xl font-bold text-slate-800">
            {completionRate > 0 ? `${completionRate.toFixed(0)}%` : '--'}
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">
            计划 {plannedHours.toFixed(1)}h 实际 {totalWeekHours.toFixed(1)}h
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-3">
        {/* Stacked Bar Chart */}
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-xs font-bold text-slate-800 mb-2">每日工时分布</div>
          {barChartData.some((d) =>
            Object.entries(d).some(([k, v]) => k !== 'day' && k !== 'date' && (v as number) > 0),
          ) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barChartData}>
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [`${Number(value ?? 0).toFixed(1)}h`]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {barProjectNames.map((name) => {
                  const project = activeProjects.find((p) => p.name === name);
                  const color = project?.color ?? '#94a3b8';
                  return (
                    <Bar key={name} dataKey={name} stackId="a" fill={color} />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-xs text-gray-400">
              本周暂无工时数据
            </div>
          )}
        </div>

        {/* Pie / Donut Chart */}
        <div className="bg-white border border-gray-200 rounded-lg p-3">
          <div className="text-xs font-bold text-slate-800 mb-2">项目工时占比</div>
          {pieData.length > 0 ? (
            <div>
              <div className="relative">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={pieData.map((p) => ({ name: p.name, value: +(p.totalSeconds / 3600).toFixed(2), color: p.color }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={50}
                      paddingAngle={2}
                    >
                      {pieData.map((p) => (
                        <Cell key={p.id} fill={p.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${Number(value ?? 0).toFixed(1)}h`]}
                      contentStyle={{ fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center label */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-lg font-bold text-slate-800">
                      {totalWeekHours.toFixed(1)}h
                    </div>
                    <div className="text-[10px] text-gray-400">总计</div>
                  </div>
                </div>
              </div>

              {/* Project breakdown list */}
              <div className="mt-2 space-y-1">
                {pieData.map((p) => {
                  const hours = p.totalSeconds / 3600;
                  const pct = totalWeekHours > 0 ? (hours / totalWeekHours) * 100 : 0;
                  return (
                    <div key={p.id} className="flex items-center text-xs">
                      <span
                        className="inline-block w-2 h-2 rounded-full mr-2 shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="text-slate-700 flex-1 truncate">{p.name}</span>
                      <span className="text-gray-500 ml-2">{hours.toFixed(1)}h</span>
                      <span className="text-gray-400 ml-2 w-10 text-right">
                        {pct.toFixed(0)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-xs text-gray-400">
              本周暂无工时数据
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
