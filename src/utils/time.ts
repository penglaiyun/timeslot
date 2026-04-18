/**
 * Time formatting and date utilities for Time Console.
 */

/**
 * Format seconds into human-readable duration.
 * formatDuration(3665) → "1h 1m 5s"
 * formatDuration(3600) → "1h"
 * formatDuration(90)   → "1m 30s"
 * formatDuration(45)   → "45s"
 */
export function formatDuration(seconds: number): string {
  if (seconds <= 0) {
    return '0s';
  }

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  if (s > 0) parts.push(`${s}s`);

  return parts.join(' ');
}

/**
 * Format seconds into compact timer display (HH:MM:SS or MM:SS).
 * formatTimerDisplay(3665) → "01:01:05"
 * formatTimerDisplay(90)   → "00:01:30"
 */
export function formatTimerDisplay(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  const pad = (n: number): string => n.toString().padStart(2, '0');

  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Format a Date or ISO string to a time string (HH:MM).
 * formatTime(new Date('2026-04-18T14:30:00')) → "14:30"
 */
export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Format a Date or ISO string to a short date string (M/D).
 * formatDate(new Date('2026-04-18')) → "4/18"
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

/**
 * Get all dates in the week containing the given date (Monday–Sunday).
 * Returns 7 Date objects, each set to midnight.
 */
export function getWeekDates(date: Date): Date[] {
  const d = new Date(date);
  const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon, ...
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(d);
  monday.setDate(d.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const dates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    dates.push(day);
  }

  return dates;
}

/**
 * Calculate working days between two dates (inclusive).
 * Only counts days whose getDay() value is in the workDays array.
 * getWorkDays('2026-04-13', '2026-04-19', [1,2,3,4,5]) → 5
 */
export function getWorkDays(startDate: string, endDate: string, workDays: number[]): number {
  const start = new Date(startDate);
  const end = new Date(endDate);

  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  let count = 0;
  const current = new Date(start);

  while (current <= end) {
    if (workDays.includes(current.getDay())) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}

/**
 * Get the number of seconds elapsed from a start time to now.
 * Used for live timer updates.
 */
export function getElapsedSeconds(startTime: string): number {
  const start = new Date(startTime).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / 1000));
}

/**
 * Check if a date string (YYYY-MM-DD or ISO datetime) is today.
 */
export function isToday(date: string): boolean {
  const d = new Date(date);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/**
 * Check if a date string (YYYY-MM-DD or ISO datetime) falls within the current week (Mon–Sun).
 */
export function isThisWeek(date: string): boolean {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);

  const weekDates = getWeekDates(new Date());
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];

  weekEnd.setHours(23, 59, 59, 999);

  return d >= weekStart && d <= weekEnd;
}
