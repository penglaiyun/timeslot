import { useTimer } from '../../hooks/useTimer';
import { useProjects } from '../../hooks/useProjects';

export function TimerBar() {
  const { isRunning, activeProjectId, displayTime, pause } = useTimer();
  const { getProject } = useProjects();

  if (!isRunning || !activeProjectId) return null;

  const project = getProject(activeProjectId);

  return (
    <div className="bg-indigo-500 px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
        <span className="text-white text-xs font-medium">
          正在计时：{project?.name ?? '未知项目'}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-indigo-100 text-lg font-bold font-mono">{displayTime}</span>
        <div className="flex gap-1">
          <button
            onClick={pause}
            className="bg-green-300 text-green-900 px-2 py-0.5 rounded text-xs cursor-pointer hover:bg-green-200"
          >
            ⏸ 暂停
          </button>
        </div>
      </div>
    </div>
  );
}
