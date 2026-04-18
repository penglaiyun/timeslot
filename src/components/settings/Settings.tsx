import { useState, useRef, useEffect, useCallback } from 'react';
import { useSettings } from '../../hooks/useSettings';
import { exportData, importData, downloadBackup, readBackupFile } from '../../utils/backup';
import type { BackupData } from '../../utils/backup';
import { db } from '../../db';
import { ConfirmDialog } from '../shared/ConfirmDialog';

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];
const DAY_VALUES = [1, 2, 3, 4, 5, 6, 0];

function formatBackupDate(isoString: string | null): string {
  if (!isoString) return '';
  const d = new Date(isoString);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function Settings() {
  const { settings, updateSettings, updateLastBackup } = useSettings();

  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingImportData, setPendingImportData] = useState<BackupData | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showMessage = useCallback((text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = setTimeout(() => {
      setMessage(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (messageTimerRef.current) {
        clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  // --- Export backup ---
  const handleExport = async () => {
    try {
      const data = await exportData();
      downloadBackup(data);
      await updateLastBackup();
      showMessage('备份导出成功', 'success');
    } catch (err) {
      showMessage(`导出失败：${err instanceof Error ? err.message : '未知错误'}`, 'error');
    }
  };

  // --- Import backup ---
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await readBackupFile(file);
      setPendingImportData(data);
      setShowImportConfirm(true);
    } catch (err) {
      showMessage(`文件读取失败：${err instanceof Error ? err.message : '未知错误'}`, 'error');
    }

    // Reset input so same file can be selected again
    e.target.value = '';
  };

  const handleImportConfirm = async () => {
    if (!pendingImportData) return;
    setShowImportConfirm(false);

    try {
      await importData(pendingImportData);
      setPendingImportData(null);
      showMessage('数据导入成功，页面即将刷新', 'success');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      setPendingImportData(null);
      showMessage(`导入失败：${err instanceof Error ? err.message : '未知错误'}`, 'error');
    }
  };

  // --- Work days toggle ---
  const handleToggleDay = (day: number) => {
    const currentDays = settings.workDays;
    const newWorkDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day].sort();
    updateSettings({ workDays: newWorkDays });
  };

  // --- Daily goal ---
  const [dailyGoalInput, setDailyGoalInput] = useState(String(settings.dailyGoalHours));

  useEffect(() => {
    setDailyGoalInput(String(settings.dailyGoalHours));
  }, [settings.dailyGoalHours]);

  const handleDailyGoalBlur = () => {
    const value = parseFloat(dailyGoalInput);
    if (!isNaN(value) && value > 0 && value <= 24) {
      updateSettings({ dailyGoalHours: value });
    } else {
      setDailyGoalInput(String(settings.dailyGoalHours));
    }
  };

  // --- Timer reminder ---
  const handleToggleReminder = () => {
    updateSettings({ timerReminder: !settings.timerReminder });
  };

  // --- Clear time entries ---
  const handleClearEntries = async () => {
    setShowClearConfirm(false);
    try {
      await db.timeEntries.clear();
      showMessage('时间记录已清空', 'success');
    } catch (err) {
      showMessage(`清空失败：${err instanceof Error ? err.message : '未知错误'}`, 'error');
    }
  };

  // --- Delete all data ---
  const handleDeleteAll = async () => {
    setShowDeleteConfirm(false);
    try {
      await db.transaction('rw', [db.projects, db.timeEntries, db.schedules, db.settings], async () => {
        await db.projects.clear();
        await db.timeEntries.clear();
        await db.schedules.clear();
        await db.settings.clear();
      });
      showMessage('所有数据已删除，页面即将刷新', 'success');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      showMessage(`删除失败：${err instanceof Error ? err.message : '未知错误'}`, 'error');
    }
  };

  return (
    <div className="max-w-[500px] mx-auto px-4 py-6 space-y-5">
      {/* Message banner */}
      {message && (
        <div
          className={`text-xs text-center py-2 px-3 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Section 1: Data Backup */}
      <section className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <div>
          <h2 className="text-sm font-bold">📁 数据备份</h2>
          <p className="text-xs text-gray-500 mt-1">
            所有数据存储在浏览器 IndexedDB 中，建议定期导出备份。
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex-1 px-3 py-2 text-xs font-medium text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg cursor-pointer transition-colors"
          >
            ⬇ 导出备份（JSON）
          </button>
          <button
            onClick={handleImportClick}
            className="flex-1 px-3 py-2 text-xs font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
          >
            ⬆ 导入恢复
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs text-amber-800">
            {settings.lastBackupAt
              ? `💡 上次备份：${formatBackupDate(settings.lastBackupAt)}。建议每周至少备份一次，文件保存到云盘。`
              : '💡 尚未备份过。建议立即导出一份备份。'}
          </p>
        </div>
      </section>

      {/* Section 2: Work Configuration */}
      <section className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
        <h2 className="text-sm font-bold">⚙️ 工作配置</h2>

        {/* Work days */}
        <div>
          <label className="text-xs text-gray-600 mb-2 block">工作日</label>
          <div className="flex gap-1.5">
            {DAY_LABELS.map((label, index) => {
              const dayValue = DAY_VALUES[index];
              const isSelected = settings.workDays.includes(dayValue);
              return (
                <button
                  key={label}
                  onClick={() => handleToggleDay(dayValue)}
                  className={`w-9 h-9 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-500 text-white'
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily goal */}
        <div>
          <label className="text-xs text-gray-600 mb-1 block">每日目标</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={dailyGoalInput}
              onChange={(e) => setDailyGoalInput(e.target.value)}
              onBlur={handleDailyGoalBlur}
              className="w-20 px-2 py-1.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
            <span className="text-xs text-gray-500">小时</span>
          </div>
        </div>

        {/* Timer reminder */}
        <div className="flex items-center justify-between">
          <label className="text-xs text-gray-600">计时提醒</label>
          <button
            onClick={handleToggleReminder}
            className={`relative w-10 h-5 rounded-full cursor-pointer transition-colors ${
              settings.timerReminder ? 'bg-indigo-500' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                settings.timerReminder ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Section 3: Danger Zone */}
      <section className="bg-white border border-red-200 rounded-xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-red-500">🗑️ 危险操作</h2>

        <div className="space-y-2">
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full px-3 py-2 text-xs font-medium text-red-500 border border-red-300 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
          >
            清空所有时间记录
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full px-3 py-2 text-xs font-medium text-red-500 border border-red-300 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
          >
            删除所有数据
          </button>
        </div>
      </section>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={showImportConfirm}
        title="确认导入"
        message="确认导入？当前数据将被覆盖。"
        confirmLabel="导入"
        onConfirm={handleImportConfirm}
        onCancel={() => {
          setShowImportConfirm(false);
          setPendingImportData(null);
        }}
      />

      <ConfirmDialog
        open={showClearConfirm}
        title="清空时间记录"
        message="确认清空所有时间记录？此操作不可恢复。"
        confirmLabel="清空"
        danger
        onConfirm={handleClearEntries}
        onCancel={() => setShowClearConfirm(false)}
      />

      <ConfirmDialog
        open={showDeleteConfirm}
        title="删除所有数据"
        message="确认删除所有数据（项目、时间记录、排班、设置）？此操作不可恢复。"
        confirmLabel="全部删除"
        danger
        onConfirm={handleDeleteAll}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
