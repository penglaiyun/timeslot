export const COLORS = {
  bg: '#0f172a',
  bgLight: '#1e293b',
  bgCard: '#334155',
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  indigo: '#6366f1',
  indigoLight: '#818cf8',
  amber: '#f59e0b',
  green: '#10b981',
  red: '#ef4444',
  pink: '#ec4899',
  cyan: '#06b6d4',
  purple: '#8b5cf6',
};

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

export function fadeIn(frame: number, start: number, duration: number = 15): number {
  if (frame < start) return 0;
  if (frame > start + duration) return 1;
  return (frame - start) / duration;
}

export function slideUp(frame: number, start: number, distance: number = 40, duration: number = 20): number {
  if (frame < start) return distance;
  if (frame > start + duration) return 0;
  return distance * (1 - (frame - start) / duration);
}

export function scaleIn(frame: number, start: number, duration: number = 20): number {
  if (frame < start) return 0;
  if (frame > start + duration) return 1;
  const t = (frame - start) / duration;
  return 1 - Math.pow(1 - t, 3);
}
