import { useEffect, useCallback } from 'react';
import { useTimer } from '../../hooks/useTimer';
import type { ReminderInfo } from '../../hooks/useScheduleReminder';

interface ReminderToastProps {
  reminder: ReminderInfo;
  onDismiss: () => void;
}

export function ReminderToast({ reminder, onDismiss }: ReminderToastProps) {
  const { start } = useTimer();

  const handleStart = useCallback(async () => {
    await start(reminder.projectId);
    onDismiss();
  }, [start, reminder.projectId, onDismiss]);

  // Auto-dismiss after 8 seconds
  useEffect(() => {
    const timer = setTimeout(onDismiss, 8000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const formatHour = (h: number) => `${h.toString().padStart(2, '0')}:00`;

  return (
    <div className="fixed top-12 right-3 z-50 animate-[slideIn_300ms_ease-out]">
      <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-3 w-64">
        <div className="flex items-center gap-2 mb-2">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: reminder.projectColor }}
          />
          <span className="text-xs font-bold text-slate-800 truncate">
            排班提醒
          </span>
          <button
            onClick={onDismiss}
            className="ml-auto text-gray-400 hover:text-gray-600 cursor-pointer text-sm leading-none"
          >
            &times;
          </button>
        </div>
        <div className="text-xs text-gray-600 mb-2">
          <span className="font-medium">{reminder.projectName}</span>
          <span className="text-gray-400 ml-1">
            {formatHour(reminder.startHour)} - {formatHour(reminder.endHour)}
          </span>
        </div>
        <button
          onClick={handleStart}
          className="w-full px-2 py-1.5 text-xs text-white bg-indigo-500 hover:bg-indigo-600 rounded cursor-pointer transition-colors"
        >
          开始计时
        </button>
      </div>
    </div>
  );
}
