import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { TimeSlot } from '../types';

export interface ConflictResult {
  conflicts: TimeSlot[];
}

export function useTimeSlots() {
  const timeSlots = useLiveQuery(() => db.timeSlots.toArray()) ?? [];

  const getSlotsForDate = (date: string): TimeSlot[] =>
    timeSlots.filter(s => s.date === date).sort((a, b) => a.startHour - b.startHour);

  const getSlotsForWeek = (startDate: string, endDate: string): TimeSlot[] =>
    timeSlots.filter(s => s.date >= startDate && s.date <= endDate);

  const createSlot = async (data: Omit<TimeSlot, 'id' | 'createdAt'>): Promise<ConflictResult> => {
    const conflicts = findConflicts(data.date, data.startHour, data.endHour);
    const slot: TimeSlot = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await db.timeSlots.add(slot);
    return { conflicts };
  };

  const createSlotForced = async (data: Omit<TimeSlot, 'id' | 'createdAt'>): Promise<void> => {
    const slot: TimeSlot = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await db.timeSlots.add(slot);
  };

  const updateSlot = async (id: string, data: Partial<TimeSlot>): Promise<ConflictResult> => {
    const existing = timeSlots.find(s => s.id === id);
    if (!existing) return { conflicts: [] };

    const date = data.date ?? existing.date;
    const startHour = data.startHour ?? existing.startHour;
    const endHour = data.endHour ?? existing.endHour;

    const conflicts = findConflicts(date, startHour, endHour, id);
    await db.timeSlots.update(id, data);
    return { conflicts };
  };

  const moveSlot = async (id: string, newDate: string, newStartHour: number, newEndHour: number): Promise<ConflictResult> => {
    const conflicts = findConflicts(newDate, newStartHour, newEndHour, id);
    await db.timeSlots.update(id, { date: newDate, startHour: newStartHour, endHour: newEndHour });
    return { conflicts };
  };

  const deleteSlot = async (id: string): Promise<void> => {
    await db.timeSlots.delete(id);
  };

  const deleteSlots = async (ids: string[]): Promise<void> => {
    await db.timeSlots.bulkDelete(ids);
  };

  const findConflicts = (
    date: string,
    startHour: number,
    endHour: number,
    excludeId?: string,
  ): TimeSlot[] => {
    return timeSlots.filter(s => {
      if (excludeId && s.id === excludeId) return false;
      if (s.date !== date) return false;
      return s.startHour < endHour && s.endHour > startHour;
    });
  };

  const autoAdjustConflicts = async (
    date: string,
    startHour: number,
    endHour: number,
    excludeId?: string,
  ): Promise<void> => {
    const conflicts = findConflicts(date, startHour, endHour, excludeId);
    if (conflicts.length === 0) return;

    // Try to move conflicting slots to nearby free spaces
    for (const slot of conflicts) {
      const slotDuration = slot.endHour - slot.startHour;

      // Search for free space: first forward, then backward
      let found = false;

      // Forward search on the same day
      for (let h = endHour; h + slotDuration <= 24; h++) {
        const c = findConflicts(date, h, h + slotDuration, excludeId);
        if (c.length === 0) {
          await db.timeSlots.update(slot.id, { startHour: h, endHour: h + slotDuration });
          found = true;
          break;
        }
      }

      if (found) continue;

      // Backward search on the same day
      for (let h = startHour - slotDuration; h >= 0; h--) {
        const c = findConflicts(date, h, h + slotDuration, excludeId);
        if (c.length === 0) {
          await db.timeSlots.update(slot.id, { startHour: h, endHour: h + slotDuration });
          found = true;
          break;
        }
      }
    }
  };

  return {
    timeSlots,
    getSlotsForDate,
    getSlotsForWeek,
    createSlot,
    createSlotForced,
    updateSlot,
    moveSlot,
    deleteSlot,
    deleteSlots,
    findConflicts,
    autoAdjustConflicts,
  };
}
