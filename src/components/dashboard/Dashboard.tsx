import { useMemo } from 'react';
import { useProjects } from '../../hooks/useProjects';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useTimer } from '../../hooks/useTimer';
import { ProjectCard } from './ProjectCard';
import { TodayDetail } from './TodayDetail';

export function Dashboard() {
  const { activeProjects, projects } = useProjects();
  const { entries, activeEntry } = useTimeEntries();
  const { start, activeProjectId } = useTimer();

  // Calculate used hours per project from all time entries
  const projectUsedHours = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of entries) {
      if (entry.duration > 0) {
        map[entry.projectId] = (map[entry.projectId] ?? 0) + entry.duration / 3600;
      }
    }
    return map;
  }, [entries]);

  const handleStartTimer = async (projectId: string) => {
    await start(projectId);
  };

  return (
    <div className="flex gap-0 min-h-[calc(100vh-80px)]">
      {/* Left Panel - Projects */}
      <div className="flex-1 border-r border-gray-200 p-3 bg-white">
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs font-bold text-slate-800">项目总览</span>
          <button
            onClick={() => {
              // Will be implemented in a later task
            }}
            className="bg-indigo-500 text-white px-2 py-0.5 rounded text-[10px] cursor-pointer hover:bg-indigo-600"
          >
            + 新项目
          </button>
        </div>
        <div className="space-y-2">
          {activeProjects.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              isTimerActive={activeProjectId === project.id}
              onStartTimer={handleStartTimer}
              totalUsedHours={projectUsedHours[project.id] ?? 0}
            />
          ))}
          {projects.filter(p => p.status === 'paused').map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              isTimerActive={false}
              onStartTimer={() => {}}
              totalUsedHours={projectUsedHours[project.id] ?? 0}
            />
          ))}
        </div>
        {activeProjects.length === 0 && projects.filter(p => p.status === 'paused').length === 0 && (
          <div className="text-center text-gray-400 text-sm py-8">
            暂无活跃项目，点击&quot;新项目&quot;开始
          </div>
        )}
      </div>

      {/* Right Panel */}
      <div className="flex-1 p-3 bg-gray-50/50">
        <TodayDetail
          entries={entries}
          activeEntry={activeEntry}
          projects={projects}
          onManualEntry={() => {
            // Will be implemented in Task 10
          }}
        />
      </div>
    </div>
  );
}
