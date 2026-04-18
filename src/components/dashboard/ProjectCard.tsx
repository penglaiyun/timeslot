import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Project } from '../../types';
import { useSettings } from '../../hooks/useSettings';
import { getWorkDays, formatDate } from '../../utils/time';

interface ProjectCardProps {
  project: Project;
  isTimerActive: boolean;
  onStartTimer: (id: string) => void;
  totalUsedHours: number;
}

export function ProjectCard({ project, isTimerActive, onStartTimer, totalUsedHours }: ProjectCardProps) {
  const { settings } = useSettings();
  const { workDays, dailyGoalHours } = settings;

  const derived = useMemo(() => {
    const usedHours = totalUsedHours;
    const estimatedHours = project.estimatedHours;
    const remainingHours = Math.max(0, estimatedHours - usedHours);
    const progressPercent = estimatedHours > 0
      ? Math.min(100, (usedHours / estimatedHours) * 100)
      : 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadlineDate = new Date(project.deadline);
    deadlineDate.setHours(23, 59, 59, 999);

    const todayStr = today.toISOString().slice(0, 10);
    const deadlineStr = project.deadline;

    const remainingDays = Math.max(1, getWorkDays(todayStr, deadlineStr, workDays));

    const daysUntilDeadline = Math.ceil(
      (deadlineDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    const isDeadlineSoon = daysUntilDeadline >= 0 && daysUntilDeadline <= 3;

    const dailyNeeded = remainingHours / remainingDays;
    const isOnTrack = dailyNeeded <= dailyGoalHours;

    return {
      usedHours,
      remainingHours,
      progressPercent,
      remainingDays,
      isDeadlineSoon,
      dailyNeeded,
      isOnTrack,
    };
  }, [totalUsedHours, project.estimatedHours, project.deadline, workDays, dailyGoalHours]);

  const isPaused = project.status === 'paused';

  const borderClass = isTimerActive
    ? 'border-2 border-indigo-500 bg-indigo-50/50'
    : 'border border-gray-200';

  const deadlineColor = derived.isDeadlineSoon ? 'text-red-500' : 'text-gray-500';

  const formatHours = (h: number): string => {
    return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
  };

  return (
    <div
      className={`rounded-lg p-3 ${borderClass} ${isPaused ? 'opacity-50' : ''} transition-colors`}
    >
      {/* Top row: color dot + name + status badge */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: project.color }}
          />
          <Link
            to={`/projects/${project.id}`}
            className="text-xs font-semibold text-slate-800 truncate hover:text-indigo-600"
          >
            {project.name}
          </Link>
        </div>
        {isTimerActive && (
          <span className="text-[10px] font-medium text-green-600 bg-green-100 px-1.5 py-0.5 rounded flex-shrink-0">
            计时中
          </span>
        )}
        {isPaused && (
          <span className="text-[10px] font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
            已暂停
          </span>
        )}
      </div>

      {/* Info line */}
      <div className="text-[10px] text-gray-500 mb-2 flex flex-wrap gap-x-1">
        <span>预估 {formatHours(project.estimatedHours)}</span>
        <span>·</span>
        <span>已用 {formatHours(derived.usedHours)}</span>
        <span>·</span>
        <span>剩余 {formatHours(derived.remainingHours)}</span>
        <span>·</span>
        <span className={deadlineColor}>截止 {formatDate(project.deadline)}</span>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-200 rounded-full h-1 mb-1.5">
        <div
          className="h-1 rounded-full transition-all duration-300"
          style={{
            width: `${derived.progressPercent}%`,
            backgroundColor: project.color,
          }}
        />
      </div>

      {/* Bottom row */}
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-gray-500">
          {Math.round(derived.progressPercent)}%
        </span>
        <div className="flex items-center gap-1">
          <span className="text-gray-500">
            日均 {formatHours(Math.round(derived.dailyNeeded * 10) / 10)}
          </span>
          {derived.remainingHours > 0 && (
            <span className={derived.isOnTrack ? 'text-gray-400' : 'text-red-500 font-medium'}>
              {derived.isOnTrack ? '可完成' : '需加速'}
            </span>
          )}
        </div>
      </div>

      {/* Start timer button - only for active projects not currently being timed */}
      {project.status === 'active' && !isTimerActive && (
        <button
          onClick={() => onStartTimer(project.id)}
          className="mt-2 w-full text-[10px] text-indigo-600 border border-indigo-200 rounded py-1 hover:bg-indigo-50 cursor-pointer transition-colors"
        >
          ▶ 开始计时
        </button>
      )}
    </div>
  );
}
