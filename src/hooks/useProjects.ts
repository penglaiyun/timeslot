import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Project } from '../types';

export function useProjects() {
  const projects = useLiveQuery(() => db.projects.toArray()) ?? [];
  const activeProjects = projects.filter(p => p.status === 'active');

  return {
    projects,
    activeProjects,
    createProject: async (data: Omit<Project, 'id' | 'createdAt'>) => {
      const project: Project = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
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
  };
}
