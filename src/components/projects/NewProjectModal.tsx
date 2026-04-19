import { useState, useEffect, useCallback, useRef } from 'react';
import { useProjects } from '../../hooks/useProjects';
import { useSchedules } from '../../hooks/useSchedules';
import { useSettings } from '../../hooks/useSettings';
import { db } from '../../db';
import { calculateSchedule } from '../../utils/scheduling';
import { formatDate } from '../../utils/time';
import type { ScheduleSuggestion } from '../../utils/scheduling';

const PRESET_COLORS = [
  '#6366f1',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

interface FormData {
  name: string;
  color: string;
  estimatedHours: string;
  deadline: string;
  maxDailyHours: string;
}

const INITIAL_FORM: FormData = {
  name: '',
  color: PRESET_COLORS[0],
  estimatedHours: '',
  deadline: '',
  maxDailyHours: '3',
};

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewProjectModal({ open, onClose }: NewProjectModalProps) {
  const { activeProjects } = useProjects();
  const { schedules } = useSchedules();
  const { settings } = useSettings();

  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM);
  const [suggestion, setSuggestion] = useState<ScheduleSuggestion | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const projectIdRef = useRef<string>(crypto.randomUUID());

  useEffect(() => {
    if (open) {
      setStep(1);
      setFormData(INITIAL_FORM);
      setSuggestion(null);
      setSubmitting(false);
      projectIdRef.current = crypto.randomUUID();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const updateField = useCallback(
    <K extends keyof FormData>(field: K, value: FormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const hasEstimate = formData.estimatedHours !== '' && Number(formData.estimatedHours) > 0;
  const hasDeadline = formData.deadline !== '';

  // Determine the project mode from which fields are filled
  const mode: 'schedule' | 'estimate-only' | 'deadline-only' | 'longterm' =
    hasEstimate && hasDeadline ? 'schedule'
    : hasEstimate ? 'estimate-only'
    : hasDeadline ? 'deadline-only'
    : 'longterm';

  const isFormValid =
    formData.name.trim() !== '' &&
    Number(formData.maxDailyHours) > 0;

  // Descriptive hint for current mode
  const modeHint: string =
    mode === 'schedule' ? '将根据预估工时和截止日期智能排期'
    : mode === 'estimate-only' ? `按每天 ${formData.maxDailyHours}h 自动计算完成日期`
    : mode === 'deadline-only' ? `每天投入 ${formData.maxDailyHours}h 直到截止`
    : `长期项目，每天投入 ${formData.maxDailyHours}h`;

  const handleSubmit = () => {
    if (!isFormValid) return;

    if (mode === 'schedule') {
      // Both fields: run the full scheduling algorithm
      const result = calculateSchedule({
        estimatedHours: Number(formData.estimatedHours),
        deadline: formData.deadline,
        maxDailyHours: Number(formData.maxDailyHours),
        workDays: settings.workDays,
        dailyGoalHours: settings.dailyGoalHours,
        existingSchedules: schedules,
        activeProjects: activeProjects
          .filter((p) => p.deadline !== undefined)
          .map((p) => ({
            id: p.id,
            name: p.name,
            color: p.color,
            estimatedHours: p.estimatedHours ?? 0,
            deadline: p.deadline!,
          })),
      });
      setSuggestion(result);
      setStep(2);
      return;
    }

    // All other modes: create project directly
    createProject();
  };

  const createProject = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const projectId = projectIdRef.current;
      const now = new Date().toISOString();
      const maxDaily = Number(formData.maxDailyHours);

      const projectData: Parameters<typeof db.projects.add>[0] = {
        id: projectId,
        name: formData.name.trim(),
        color: formData.color,
        maxDailyHours: maxDaily,
        status: 'active',
        createdAt: now,
      };

      if (hasEstimate) {
        projectData.estimatedHours = Number(formData.estimatedHours);
      }

      if (hasDeadline) {
        projectData.deadline = formData.deadline;
      }

      // For estimate-only mode, calculate the implied deadline
      if (mode === 'estimate-only') {
        const totalHours = Number(formData.estimatedHours);
        const workDaysPerWeek = settings.workDays.length;
        const hoursPerWeek = maxDaily * workDaysPerWeek;
        const weeksNeeded = totalHours / hoursPerWeek;
        const daysNeeded = Math.ceil(weeksNeeded * 7);
        const impliedDeadline = new Date();
        impliedDeadline.setDate(impliedDeadline.getDate() + daysNeeded);
        projectData.deadline = impliedDeadline.toISOString().slice(0, 10);
      }

      await db.projects.add(projectData);

      // For deadline-only mode, generate schedule entries up to the deadline
      if (mode === 'deadline-only') {
        const scheduleItems = generateScheduleToDeadline(
          projectId, now, maxDaily, formData.deadline, settings.workDays,
        );
        if (scheduleItems.length > 0) {
          await db.schedules.bulkAdd(scheduleItems);
        }
      }

      onClose();
    } catch {
      // Error handled gracefully
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAndApply = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const projectId = projectIdRef.current;
      const now = new Date().toISOString();
      const maxDaily = Number(formData.maxDailyHours);

      await db.projects.add({
        id: projectId,
        name: formData.name.trim(),
        color: formData.color,
        estimatedHours: Number(formData.estimatedHours),
        deadline: formData.deadline,
        maxDailyHours: maxDaily,
        status: 'active',
        createdAt: now,
      });

      if (suggestion && suggestion.feasible) {
        const scheduleItems = suggestion.weeklyAllocations
          .flatMap((week) => week.days)
          .filter((d) => d.isWorkDay && d.newProjectHours > 0)
          .map((d) => ({
            id: crypto.randomUUID(),
            projectId,
            date: d.date,
            plannedHours: d.newProjectHours,
            isAutoGenerated: true,
            createdAt: now,
          }));

        if (scheduleItems.length > 0) {
          await db.schedules.bulkAdd(scheduleItems);
        }
      }

      onClose();
    } catch {
      // Error handled gracefully
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualOnly = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const projectId = projectIdRef.current;

      await db.projects.add({
        id: projectId,
        name: formData.name.trim(),
        color: formData.color,
        estimatedHours: Number(formData.estimatedHours),
        deadline: formData.deadline,
        maxDailyHours: Number(formData.maxDailyHours),
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      onClose();
    } catch {
      // Error handled gracefully
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-[fadeIn_150ms_ease-out]"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-[520px] max-h-[85vh] overflow-y-auto animate-[slideUp_200ms_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-100">
          <h2 className="text-sm font-bold text-slate-800">
            {step === 1 ? '新建项目' : '排期建议'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 cursor-pointer text-lg leading-none"
          >
            &times;
          </button>
        </div>

        <div className="p-5">
          {step === 1 ? (
            <StepOneForm
              formData={formData}
              onUpdateField={updateField}
              isValid={isFormValid}
              modeHint={modeHint}
              onSubmit={handleSubmit}
              onCancel={onClose}
            />
          ) : (
            <StepTwoSuggestion
              formData={formData}
              suggestion={suggestion}
              submitting={submitting}
              onConfirm={handleConfirmAndApply}
              onManual={handleManualOnly}
              onBack={() => setStep(1)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateScheduleToDeadline(
  projectId: string,
  now: string,
  maxDailyHours: number,
  deadline: string,
  workDays: number[],
) {
  const items: Array<{
    id: string;
    projectId: string;
    date: string;
    plannedHours: number;
    isAutoGenerated: boolean;
    createdAt: string;
  }> = [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadlineDate = new Date(deadline);
  deadlineDate.setHours(23, 59, 59, 999);

  const cursor = new Date(today);
  cursor.setDate(cursor.getDate() + 1);

  while (cursor <= deadlineDate) {
    if (workDays.includes(cursor.getDay())) {
      items.push({
        id: crypto.randomUUID(),
        projectId,
        date: cursor.toISOString().slice(0, 10),
        plannedHours: maxDailyHours,
        isAutoGenerated: true,
        createdAt: now,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return items;
}

// ---------------------------------------------------------------------------
// Step 1 — Project Form
// ---------------------------------------------------------------------------

interface StepOneFormProps {
  formData: FormData;
  onUpdateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  isValid: boolean;
  modeHint: string;
  onSubmit: () => void;
  onCancel: () => void;
}

function StepOneForm({
  formData,
  onUpdateField,
  isValid,
  modeHint,
  onSubmit,
  onCancel,
}: StepOneFormProps) {
  return (
    <div className="space-y-4">
      {/* Project Name */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          项目名称
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => onUpdateField('name', e.target.value)}
          placeholder="输入项目名称"
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
          autoFocus
        />
      </div>

      {/* Project Color */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1.5">
          项目颜色
        </label>
        <div className="flex gap-2">
          {PRESET_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onUpdateField('color', color)}
              className={`w-7 h-7 rounded-full cursor-pointer transition-all ${
                formData.color === color
                  ? 'ring-2 ring-offset-2 ring-gray-400 scale-110'
                  : 'hover:scale-105'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* Estimated Hours — optional */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          预估工时 (小时)
          <span className="text-gray-400 font-normal ml-1">选填</span>
        </label>
        <input
          type="number"
          value={formData.estimatedHours}
          onChange={(e) => onUpdateField('estimatedHours', e.target.value)}
          placeholder="例如: 40"
          min="0.5"
          step="0.5"
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
        />
      </div>

      {/* Deadline — optional */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          截止日期
          <span className="text-gray-400 font-normal ml-1">选填</span>
        </label>
        <input
          type="date"
          value={formData.deadline}
          onChange={(e) => onUpdateField('deadline', e.target.value)}
          min={new Date().toISOString().slice(0, 10)}
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
        />
      </div>

      {/* Max Daily Hours — always required */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          每天最多投入 (小时)
        </label>
        <input
          type="number"
          value={formData.maxDailyHours}
          onChange={(e) => onUpdateField('maxDailyHours', e.target.value)}
          min="0.5"
          max="24"
          step="0.5"
          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-300"
        />
      </div>

      {/* Mode hint */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-2.5">
        <p className="text-[10px] text-indigo-700">{modeHint}</p>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
        >
          取消
        </button>
        <button
          onClick={onSubmit}
          disabled={!isValid}
          className="px-4 py-1.5 text-xs text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          创建项目
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2 — Schedule Suggestion (only shown when both fields are filled)
// ---------------------------------------------------------------------------

interface StepTwoSuggestionProps {
  formData: FormData;
  suggestion: ScheduleSuggestion | null;
  submitting: boolean;
  onConfirm: () => void;
  onManual: () => void;
  onBack: () => void;
}

function StepTwoSuggestion({
  formData,
  suggestion,
  submitting,
  onConfirm,
  onManual,
  onBack,
}: StepTwoSuggestionProps) {
  if (!suggestion) return null;

  const fmtHours = (h: number): string => {
    const rounded = Math.round(h * 100) / 100;
    return rounded % 1 === 0 ? `${rounded}h` : `${rounded.toFixed(2)}h`;
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-xs text-blue-800 leading-relaxed">
          需 {formData.estimatedHours}h，截止前 {suggestion.totalDays} 天可用。
          日均需 {fmtHours(suggestion.dailyHoursNeeded)}。
        </p>
      </div>

      {!suggestion.feasible && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-xs text-red-800 font-medium mb-1">
            无法满足排期要求
          </p>
          {suggestion.warnings.map((w, i) => (
            <p key={i} className="text-xs text-red-700 leading-relaxed">
              {w}
            </p>
          ))}
        </div>
      )}

      {suggestion.feasible && suggestion.weeklyAllocations.length > 0 && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-[10px]">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-2 py-1.5 text-gray-500 font-medium">
                  周范围
                </th>
                <th className="text-center px-2 py-1.5 text-gray-500 font-medium">
                  新项目
                </th>
                <th className="text-center px-2 py-1.5 text-gray-500 font-medium">
                  其他项目
                </th>
                <th className="text-center px-2 py-1.5 text-gray-500 font-medium">
                  空闲
                </th>
              </tr>
            </thead>
            <tbody>
              {suggestion.weeklyAllocations.map((week) => {
                const newProjectTotal = week.days
                  .filter((d) => d.isWorkDay)
                  .reduce((sum, d) => sum + d.newProjectHours, 0);
                const otherTotal = week.days
                  .filter((d) => d.isWorkDay)
                  .reduce((sum, d) => sum + d.otherProjectsHours, 0);
                const freeTotal = week.days
                  .filter((d) => d.isWorkDay)
                  .reduce((sum, d) => sum + d.freeHours, 0);

                return (
                  <tr key={week.weekStart} className="border-t border-gray-100">
                    <td className="px-2 py-1.5 text-gray-700">
                      {formatDate(week.weekStart)} - {formatDate(week.weekEnd)}
                    </td>
                    <td className="text-center px-2 py-1.5 font-medium text-indigo-600">
                      {fmtHours(newProjectTotal)}
                    </td>
                    <td className="text-center px-2 py-1.5 text-gray-600">
                      {fmtHours(otherTotal)}
                    </td>
                    <td className="text-center px-2 py-1.5 text-gray-400">
                      {fmtHours(freeTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {suggestion.feasible && suggestion.compressedProjects.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs text-amber-800 font-medium mb-1">
            以下项目需要压缩排期:
          </p>
          <ul className="space-y-0.5">
            {suggestion.compressedProjects.map((cp) => (
              <li
                key={cp.projectId}
                className="text-xs text-amber-700 flex items-center gap-1"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                {cp.name}: {fmtHours(cp.originalDailyAvg)}/天 &rarr;{' '}
                {fmtHours(cp.newDailyAvg)}/天
              </li>
            ))}
          </ul>
        </div>
      )}

      {suggestion.feasible &&
        suggestion.warnings.map((w, i) => (
          <div
            key={i}
            className="bg-amber-50 border border-amber-200 rounded-lg p-3"
          >
            <p className="text-xs text-amber-700">{w}</p>
          </div>
        ))}

      <div className="flex justify-between pt-2">
        <button
          onClick={onBack}
          className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
        >
          &larr; 返回
        </button>
        <div className="flex gap-2">
          <button
            onClick={onManual}
            disabled={submitting}
            className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors disabled:opacity-40"
          >
            手动调整
          </button>
          {suggestion.feasible && (
            <button
              onClick={onConfirm}
              disabled={submitting}
              className="px-4 py-1.5 text-xs text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg cursor-pointer transition-colors disabled:opacity-40"
            >
              {submitting ? '处理中...' : '确认并应用'}
            </button>
          )}
          {!suggestion.feasible && (
            <button
              onClick={onManual}
              disabled={submitting}
              className="px-4 py-1.5 text-xs text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg cursor-pointer transition-colors disabled:opacity-40"
            >
              {submitting ? '处理中...' : '仅创建项目'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
