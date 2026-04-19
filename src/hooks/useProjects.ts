import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Project } from '../types';

const bySortOrder = (a: Project, b: Project) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

export function useProjects() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const activeProjects = projects
    .filter(p => p.status === 'active')
    .sort(bySortOrder);
  const pausedProjects = projects
    .filter(p => p.status === 'paused')
    .sort(bySortOrder);

  return {
    projects,
    activeProjects,
    pausedProjects,
    createProject: async (data: Omit<Project, 'id' | 'createdAt' | 'sortOrder'>) => {
      const count = await db.projects.count();
      const project: Project = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        sortOrder: count,
      };
      await db.projects.add(project);
    },
    updateProject: async (id: string, data: Partial<Project>) => {
      await db.projects.update(id, data);
    },
    deleteProject: async (id: string) => {
      await db.transaction('rw', [db.projects, db.timeEntries, db.schedules], async () => {
        await db.timeEntries.where('projectId').equals(id).delete();
        await db.schedules.where('projectId').equals(id).delete();
        await db.projects.delete(id);
      });
    },
    getProject: (id: string) => projects.find(p => p.id === id),
    reorderProjects: async (reordered: Project[]) => {
      await db.transaction('rw', db.projects, async () => {
        for (let i = 0; i < reordered.length; i++) {
          await db.projects.update(reordered[i].id, { sortOrder: i });
        }
      });
    },
  };
}
