/**
 * Smart scheduling algorithm for Time Console.
 *
 * Calculates how a new project fits into the user's existing time allocations,
 * distributing hours across available work days and compressing other projects
 * when necessary.
 */

import type { Schedule } from '../types';

// ---------------------------------------------------------------------------
// Public input / output types
// ---------------------------------------------------------------------------

export interface ScheduleParams {
  estimatedHours: number;
  deadline: string;
  maxDailyHours: number;
  workDays: number[];           // 1=Mon … 7=Sun (ISO convention)
  dailyGoalHours: number;
  existingSchedules: Schedule[];
  activeProjects: {
    id: string;
    name: string;
    color: string;
    estimatedHours: number;
    deadline: string;
  }[];
}

export interface DayAllocation {
  date: string;
  isWorkDay: boolean;
  newProjectHours: number;
  otherProjectsHours: number;
  freeHours: number;
  compressedProjects: {
    projectId: string;
    originalHours: number;
    newHours: number;
  }[];
}

export interface WeekAllocation {
  weekStart: string;
  weekEnd: string;
  days: DayAllocation[];
}

export interface CompressedProject {
  projectId: string;
  name: string;
  originalDailyAvg: number;
  newDailyAvg: number;
}

export interface ScheduleSuggestion {
  feasible: boolean;
  totalDays: number;
  dailyHoursNeeded: number;
  weeklyAllocations: WeekAllocation[];
  compressedProjects: CompressedProject[];
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Convert an ISO work-day number (1=Mon … 7=Sun) to JS getDay() (0=Sun … 6=Sat). */
function isoToJsDay(isoDay: number): number {
  return isoDay % 7; // 7 (Sun) → 0, 1 (Mon) → 1, … 6 (Sat) → 6
}

/** Return a new Date set to midnight (00:00:00.000) local time. */
function toMidnight(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Format a Date as YYYY-MM-DD (local time). */
function toISODate(d: Date): string {
  const yyyy = d.getFullYear().toString();
  const mm = (d.getMonth() + 1).toString().padStart(2, '0');
  const dd = d.getDate().toString().padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Check whether a Date falls on one of the given ISO work days. */
function isWorkDayOn(date: Date, isoWorkDays: number[]): boolean {
  const jsDay = date.getDay();
  return isoWorkDays.some((iso) => isoToJsDay(iso) === jsDay);
}

/** Count work days strictly between `from` (exclusive) and `to` (inclusive). */
function countWorkDaysBetween(from: Date, to: Date, isoWorkDays: number[]): number {
  let count = 0;
  const current = new Date(from);
  current.setDate(current.getDate() + 1); // start from tomorrow
  while (current <= to) {
    if (isWorkDayOn(current, isoWorkDays)) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
}

/** Get the Monday of the week containing the given date. */
function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay(); // 0=Sun
  const offset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + offset);
  return toMidnight(date);
}

/** Compute the average daily scheduled hours for a project based on existing schedules. */
function getAvgDailyHours(
  projectId: string,
  schedules: Schedule[],
  totalWorkDays: number,
): number {
  if (totalWorkDays <= 0) return 0;
  const total = schedules
    .filter((s) => s.projectId === projectId)
    .reduce((sum, s) => sum + s.plannedHours, 0);
  return total / totalWorkDays;
}

// ---------------------------------------------------------------------------
// Main algorithm
// ---------------------------------------------------------------------------

export function calculateSchedule(params: ScheduleParams): ScheduleSuggestion {
  const {
    estimatedHours,
    deadline,
    maxDailyHours,
    workDays,
    dailyGoalHours,
    existingSchedules,
    activeProjects,
  } = params;

  const warnings: string[] = [];

  // ---- Guard: daily goal must be positive ----
  if (dailyGoalHours <= 0) {
    return infeasible('Daily goal must be > 0');
  }

  // ---- Guard: deadline must be in the future ----
  const today = toMidnight(new Date());
  const deadlineDate = toMidnight(new Date(deadline));

  if (deadlineDate <= today) {
    return infeasible('Deadline has passed or is today');
  }

  // ---- Guard: at least one work day ----
  if (workDays.length === 0) {
    return infeasible('No working days configured');
  }

  // ---- Calculate available work days (tomorrow → deadline inclusive) ----
  const availableWorkDays = countWorkDaysBetween(today, deadlineDate, workDays);

  if (availableWorkDays === 0) {
    return infeasible('No working days available before deadline');
  }

  // ---- Daily hours needed for the new project ----
  const dailyHoursNeeded = estimatedHours / availableWorkDays;

  if (dailyHoursNeeded > maxDailyHours) {
    return {
      feasible: false,
      totalDays: availableWorkDays,
      dailyHoursNeeded: Math.round(dailyHoursNeeded * 100) / 100,
      weeklyAllocations: [],
      compressedProjects: [],
      warnings: [
        `Need ${formatHours(dailyHoursNeeded)}/day but max is ${formatHours(maxDailyHours)}/day. ` +
          `Consider extending the deadline or reducing scope.`,
      ],
    };
  }

  // ---- Build list of all dates from tomorrow to deadline ----
  const allDates: Date[] = [];
  const cursor = new Date(today);
  cursor.setDate(cursor.getDate() + 1);
  while (cursor <= deadlineDate) {
    allDates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  // ---- Compute existing load per day from schedules ----
  const existingLoadMap = buildExistingLoadMap(existingSchedules);

  // ---- Compute per-project daily average from schedules ----
  const otherProjects = activeProjects; // all listed are "other" (new project is not yet created)
  const projectDailyAvg: Map<string, number> = new Map();
  let totalOtherDailyAvg = 0;

  for (const project of otherProjects) {
    const avg = getAvgDailyHours(project.id, existingSchedules, availableWorkDays);
    // Only count projects that actually have scheduled time
    if (avg > 0) {
      projectDailyAvg.set(project.id, avg);
      totalOtherDailyAvg += avg;
    }
  }

  // ---- Determine compression needed ----
  const existingAvgLoad =
    availableWorkDays > 0
      ? Array.from(existingLoadMap.values()).reduce((s, h) => s + h, 0) / availableWorkDays
      : 0;

  const overflow = Math.max(0, dailyHoursNeeded + existingAvgLoad - dailyGoalHours);
  let compressedProjects: CompressedProject[] = [];
  const compressionRatios: Map<string, number> = new Map(); // proportion of overflow borne by each project

  if (overflow > 0 && totalOtherDailyAvg > 0) {
    // Distribute compression proportionally, with 0.5h floor per project
    const MIN_PROJECT_HOURS = 0.5;
    const compressionDetails: {
      id: string;
      name: string;
      originalAvg: number;
      compressionAmount: number;
    }[] = [];

    for (const project of otherProjects) {
      const avg = projectDailyAvg.get(project.id) ?? 0;
      if (avg <= 0) continue;

      const share = avg / totalOtherDailyAvg;
      const rawCompression = share * overflow;
      // Ensure project keeps at least MIN_PROJECT_HOURS
      const maxCompression = Math.max(0, avg - MIN_PROJECT_HOURS);
      const actualCompression = Math.min(rawCompression, maxCompression);

      compressionDetails.push({
        id: project.id,
        name: project.name,
        originalAvg: avg,
        compressionAmount: actualCompression,
      });

      compressionRatios.set(project.id, actualCompression / avg);
    }

    compressedProjects = compressionDetails.map((d) => ({
      projectId: d.id,
      name: d.name,
      originalDailyAvg: Math.round(d.originalAvg * 100) / 100,
      newDailyAvg: Math.round((d.originalAvg - d.compressionAmount) * 100) / 100,
    }));

    if (compressedProjects.length > 0) {
      warnings.push(
        `Other projects compressed to fit the new project within your ${formatHours(dailyGoalHours)}/day goal.`,
      );
    }
  }

  // ---- Build day allocations ----
  const dayAllocations: DayAllocation[] = allDates.map((date) => {
    const dateStr = toISODate(date);
    const isWD = isWorkDayOn(date, workDays);

    if (!isWD) {
      return {
        date: dateStr,
        isWorkDay: false,
        newProjectHours: 0,
        otherProjectsHours: 0,
        freeHours: 0,
        compressedProjects: [],
      };
    }

    const existingForDay = existingLoadMap.get(dateStr) ?? 0;

    // Compressed other-project hours for this day
    let otherHours = 0;
    const compressed: DayAllocation['compressedProjects'] = [];

    for (const project of otherProjects) {
      const avg = projectDailyAvg.get(project.id) ?? 0;
      if (avg <= 0) continue;

      const ratio = compressionRatios.get(project.id) ?? 0;
      const newH = avg * (1 - ratio);
      otherHours += newH;

      if (ratio > 0) {
        compressed.push({
          projectId: project.id,
          originalHours: Math.round(avg * 100) / 100,
          newHours: Math.round(newH * 100) / 100,
        });
      }
    }

    // If no scheduled projects, use the actual existing load for this date
    if (projectDailyAvg.size === 0) {
      otherHours = existingForDay;
    }

    const newProjectH = Math.min(dailyHoursNeeded, maxDailyHours);
    const freeH = Math.max(0, dailyGoalHours - newProjectH - otherHours);

    return {
      date: dateStr,
      isWorkDay: true,
      newProjectHours: Math.round(newProjectH * 100) / 100,
      otherProjectsHours: Math.round(otherHours * 100) / 100,
      freeHours: Math.round(freeH * 100) / 100,
      compressedProjects: compressed,
    };
  });

  // ---- Group into weekly allocations (Mon–Sun) ----
  const weeklyAllocations = groupByWeek(allDates, dayAllocations);

  // ---- Check if the new project hours plus compressed others still exceeds the goal ----
  const totalNewProjectHours = dayAllocations
    .filter((d) => d.isWorkDay)
    .reduce((sum, d) => sum + d.newProjectHours, 0);

  if (totalNewProjectHours < estimatedHours) {
    warnings.push(
      `Can only fit ${formatHours(totalNewProjectHours)} of the estimated ${formatHours(estimatedHours)} hours before the deadline.`,
    );
  }

  return {
    feasible: true,
    totalDays: availableWorkDays,
    dailyHoursNeeded: Math.round(dailyHoursNeeded * 100) / 100,
    weeklyAllocations,
    compressedProjects,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// Helpers (module-private)
// ---------------------------------------------------------------------------

function infeasible(reason: string): ScheduleSuggestion {
  return {
    feasible: false,
    totalDays: 0,
    dailyHoursNeeded: 0,
    weeklyAllocations: [],
    compressedProjects: [],
    warnings: [reason],
  };
}

/** Build a map of date → total existing scheduled hours. */
function buildExistingLoadMap(schedules: Schedule[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of schedules) {
    const current = map.get(s.date) ?? 0;
    map.set(s.date, current + s.plannedHours);
  }
  return map;
}

/** Group DayAllocation entries into WeekAllocation buckets (Mon–Sun). */
function groupByWeek(
  dates: Date[],
  allocations: DayAllocation[],
): WeekAllocation[] {
  if (dates.length === 0) return [];

  const weeks: WeekAllocation[] = [];
  let currentWeekStart = getMonday(dates[0]);
  let currentDays: DayAllocation[] = [];

  // Fill any leading gap to show full Mon–Sun weeks
  const firstMonday = currentWeekStart;
  const firstDate = toISODate(dates[0]);
  for (let d = new Date(firstMonday); toISODate(d) < firstDate; d.setDate(d.getDate() + 1)) {
    currentDays.push({
      date: toISODate(d),
      isWorkDay: false,
      newProjectHours: 0,
      otherProjectsHours: 0,
      freeHours: 0,
      compressedProjects: [],
    });
  }

  for (let i = 0; i < dates.length; i++) {
    const weekOfDate = getMonday(dates[i]);

    // If we crossed into a new week, finalize the current one
    if (toISODate(weekOfDate) !== toISODate(currentWeekStart)) {
      weeks.push(finalizeWeek(currentWeekStart, currentDays));
      currentWeekStart = weekOfDate;
      currentDays = [];
    }

    currentDays.push(allocations[i]);
  }

  // Finalize last week (pad remaining days to Sunday)
  weeks.push(finalizeWeek(currentWeekStart, currentDays));

  return weeks;
}

/** Pad days array to 7 entries and build a WeekAllocation. */
function finalizeWeek(monday: Date, days: DayAllocation[]): WeekAllocation {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  // Pad trailing empty days
  const lastDate = days.length > 0 ? new Date(days[days.length - 1].date) : new Date(monday);
  const padStart = new Date(lastDate);
  padStart.setDate(padStart.getDate() + 1);

  const padded = [...days];
  for (let d = new Date(padStart); d <= sunday; d.setDate(d.getDate() + 1)) {
    padded.push({
      date: toISODate(d),
      isWorkDay: false,
      newProjectHours: 0,
      otherProjectsHours: 0,
      freeHours: 0,
      compressedProjects: [],
    });
  }

  return {
    weekStart: toISODate(monday),
    weekEnd: toISODate(sunday),
    days: padded,
  };
}

/** Format hours to a human-friendly string. */
function formatHours(h: number): string {
  return `${Math.round(h * 100) / 100}h`;
}
