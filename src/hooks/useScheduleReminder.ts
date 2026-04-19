import { useState, useEffect, useRef, useCallback } from 'react';
import { useTimeSlots } from './useTimeSlots';
import { useProjects } from './useProjects';
import { useSettings } from './useSettings';

export interface ReminderInfo {
  slotId: string;
  projectId: string;
  projectName: string;
  projectColor: string;
  startHour: number;
  endHour: number;
}

export function useScheduleReminder() {
  const { timeSlots } = useTimeSlots();
  const { getProject } = useProjects();
  const { settings } = useSettings();
  const [reminder, setReminder] = useState<ReminderInfo | null>(null);
  const remindedRef = useRef<Set<string>>(new Set());
  const lastCheckedHourRef = useRef<number>(-1);

  const dismiss = useCallback(() => {
    setReminder(null);
  }, []);

  useEffect(() => {
    if (!settings.timerReminder) return;

    const check = () => {
      const now = new Date();
      const currentHour = now.getHours();
      const todayStr = now.toISOString().slice(0, 10);

      // Reset reminded set when hour changes
      if (currentHour !== lastCheckedHourRef.current) {
        lastCheckedHourRef.current = currentHour;
      }

      const todaySlots = timeSlots.filter(
        s => s.date === todayStr && s.startHour === currentHour
      );

      for (const slot of todaySlots) {
        if (remindedRef.current.has(slot.id)) continue;
        remindedRef.current.add(slot.id);

        const proj = getProject(slot.projectId);
        if (!proj) continue;

        // Browser notification
        if (Notification.permission === 'granted') {
          new Notification('TimeSlot 排班提醒', {
            body: `${proj.name} ${String(slot.startHour).padStart(2, '0')}:00 - ${String(slot.endHour).padStart(2, '0')}:00`,
            icon: '/favicon.ico',
          });
        }

        setReminder({
          slotId: slot.id,
          projectId: slot.projectId,
          projectName: proj.name,
          projectColor: proj.color,
          startHour: slot.startHour,
          endHour: slot.endHour,
        });
        break; // Only show one reminder at a time
      }

      // Clean up old reminded IDs (keep last 24h worth)
      if (remindedRef.current.size > 100) {
        remindedRef.current.clear();
      }
    };

    check();
    const interval = setInterval(check, 30000);

    return () => clearInterval(interval);
  }, [settings.timerReminder, timeSlots, getProject]);

  // Request notification permission on mount
  useEffect(() => {
    if (!settings.timerReminder) return;
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [settings.timerReminder]);

  return { reminder, dismiss };
}
