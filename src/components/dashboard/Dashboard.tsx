import { useMemo, useState, useRef, useCallback } from 'react';
import { useProjects } from '../../hooks/useProjects';
import { useTimeEntries } from '../../hooks/useTimeEntries';
import { useTimer } from '../../hooks/useTimer';
import { ProjectCard } from './ProjectCard';
import { WeeklySchedule } from '../schedule/WeeklySchedule';
import { NewProjectModal } from '../projects/NewProjectModal';
export function Dashboard() {
  const { activeProjects, pausedProjects, reorderProjects } = useProjects();
  const { entries, createManualEntry } = useTimeEntries();
  const { start, activeProjectId } = useTimer();

  const [showNewProject, setShowNewProject] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);

  // Drag state
  const draggedIdRef = useRef<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dragOverPos, setDragOverPos] = useState<'before' | 'after'>('before');

  // Combined ordered list: active first, then paused; timer project pinned to top
  const orderedProjects = useMemo(() => {
    const combined = [...activeProjects, ...pausedProjects];
    if (activeProjectId) {
      const idx = combined.findIndex(p => p.id === activeProjectId);
      if (idx > 0) {
        const [pinned] = combined.splice(idx, 1);
        combined.unshift(pinned);
      }
    }
    return combined;
  }, [activeProjects, pausedProjects, activeProjectId]);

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

  const handleDragStart = useCallback((id: string) => {
    draggedIdRef.current = id;
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, targetId: string) => {
      e.preventDefault();
      if (targetId === draggedIdRef.current) return;
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      setDragOverPos(e.clientY < midY ? 'before' : 'after');
      setDragOverId(targetId);
    },
    [],
  );

  const handleDragLeave = useCallback(() => {
    setDragOverId(null);
  }, []);

  const handleDrop = useCallback(
    async (targetId: string) => {
      const draggedId = draggedIdRef.current;
      setDragOverId(null);
      if (!draggedId || draggedId === targetId) return;

      const list = [...orderedProjects];
      const fromIdx = list.findIndex(p => p.id === draggedId);
      const toIdx = list.findIndex(p => p.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;

      const [moved] = list.splice(fromIdx, 1);
      const insertIdx = dragOverPos === 'before' ? toIdx : toIdx + 1;
      list.splice(insertIdx > fromIdx ? insertIdx - 1 : insertIdx, 0, moved);

      await reorderProjects(list);
      draggedIdRef.current = null;
    },
    [orderedProjects, reorderProjects, dragOverPos],
  );

  const handleDragEnd = useCallback(() => {
    draggedIdRef.current = null;
    setDragOverId(null);
  }, []);

  const isEmpty = orderedProjects.length === 0;

  return (
    <div className="flex gap-0 h-[calc(100vh-40px)]">
      {/* Left Panel - Projects */}
      <div className="flex-1 border-r border-gray-200 p-3 bg-white overflow-y-auto">
        <div className="flex justify-between items-center mb-3">
          <span className="text-xs font-bold text-slate-800">项目总览</span>
          <button
            onClick={() => setShowNewProject(true)}
            className="bg-indigo-500 text-white px-2 py-0.5 rounded text-[10px] cursor-pointer hover:bg-indigo-600"
          >
            + 新项目
          </button>
        </div>
        <div className="space-y-2">
          {orderedProjects.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              isTimerActive={activeProjectId === project.id}
              onStartTimer={handleStartTimer}
              totalUsedHours={projectUsedHours[project.id] ?? 0}
              isDragOver={dragOverId === project.id}
              dragOverPos={dragOverPos}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
            />
          ))}
        </div>
        {isEmpty && (
          <div className="text-center text-gray-400 text-sm py-8">
            暂无活跃项目，点击&quot;新项目&quot;开始
          </div>
        )}
      </div>

      {/* Right Panel */}
      <div className="flex-1 bg-gray-50/50 overflow-hidden">
        <WeeklySchedule />

        {/* Manual Entry Form */}
        {showManualEntry && (
          <ManualEntryForm
            projects={activeProjects}
            onSubmit={async (data) => {
              await createManualEntry(data);
              setShowManualEntry(false);
            }}
            onCancel={() => setShowManualEntry(false)}
          />
        )}
      </div>

      {/* New Project Modal */}
      <NewProjectModal
        open={showNewProject}
        onClose={() => setShowNewProject(false)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Manual Entry Form — Collapsible inline form
// ---------------------------------------------------------------------------

interface ManualEntryFormProps {
  projects: Array<{ id: string; name: string; color: string }>;
  onSubmit: (data: { projectId: string; date: string; startTime: string; endTime: string; note: string }) => Promise<void>;
  onCancel: () => void;
}

function ManualEntryForm({ projects, onSubmit, onCancel }: ManualEntryFormProps) {
  const [projectId, setProjectId] = useState(projects.length > 0 ? projects[0].id : '');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isValid =
    projectId !== '' &&
    date !== '' &&
    startTime !== '' &&
    endTime !== '' &&
    startTime < endTime;

  const handleSubmit = async () => {
    if (!isValid || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit({ projectId, date, startTime, endTime, note });
    } catch {
      // Error handled gracefully
    } finally {
      setSubmitting(false);
    }
  };

  if (projects.length === 0) {
    return (
      <div className="mt-3 bg-white rounded-lg border border-gray-200 p-3">
        <p className="text-xs text-gray-400 text-center">
          请先创建一个项目
        </p>
        <div className="flex justify-center mt-2">
          <button
            onClick={onCancel}
            className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 bg-white rounded-lg border border-gray-200 p-3 animate-[slideUp_200ms_ease-out]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-slate-800">手动记录</span>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 cursor-pointer text-sm leading-none"
        >
          &times;
        </button>
      </div>

      <div className="space-y-2">
        {/* Project Select */}
        <div>
          <label className="block text-[10px] text-gray-500 mb-0.5">项目</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300 bg-white"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Date */}
        <div>
          <label className="block text-[10px] text-gray-500 mb-0.5">日期</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
          />
        </div>

        {/* Time Range */}
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-[10px] text-gray-500 mb-0.5">开始时间</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[10px] text-gray-500 mb-0.5">结束时间</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
            />
          </div>
        </div>

        {/* Note */}
        <div>
          <label className="block text-[10px] text-gray-500 mb-0.5">备注</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="可选备注"
            className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onCancel}
            className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 rounded hover:bg-gray-100 cursor-pointer transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValid || submitting}
            className="px-3 py-1 text-xs text-white bg-indigo-500 hover:bg-indigo-600 rounded cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? '提交中...' : '提交'}
          </button>
        </div>
      </div>
    </div>
  );
}
