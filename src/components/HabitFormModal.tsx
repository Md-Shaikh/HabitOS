import React, { useEffect, useState } from 'react';
import {
  ChecklistItem,
  FrequencyType,
  GoalPeriod,
  HabitArea,
  HabitItem,
  HabitType,
  TimeOfDay,
} from '../types/habit';
import { getTodayKey } from '../lib/dateUtils';
import { Plus, Trash2, X } from 'lucide-react';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  initialHabit?: HabitItem | null;
  areas: HabitArea[];
  defaultAreaId?: string | null;
  defaultTimeOfDay?: TimeOfDay;
  nextSortOrder: number;
  onSave: (
    input: Omit<HabitItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
    habitId?: string
  ) => Promise<void>;
  onDelete?: (habitId: string) => Promise<void>;
}

const PRESET_ICONS = [
  '🧘', '💡', '🏊', '📚', '💧', '🏃', '🏋️', '🥗',
  '✍️', '🧠', '💤', '💻', '🎯', '🧹', '🎸', '🚭',
];

const PRESET_COLORS = [
  '#22D3EE', '#0284C7', '#10B981', '#059669',
  '#38BDF8', '#818CF8', '#A78BFA', '#F472B6',
];

const GOAL_UNITS = ['times', 'mins', 'hours', 'pages', 'ml', 'cups', 'km', 'steps'];

export const HabitFormModal: React.FC<HabitFormModalProps> = ({
  open,
  onClose,
  initialHabit,
  areas,
  defaultAreaId = null,
  defaultTimeOfDay = 'morning',
  nextSortOrder,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('🧘');
  const [color, setColor] = useState('#22D3EE');
  const [habitType, setHabitType] = useState<HabitType>('good');
  const [areaId, setAreaId] = useState<string>('');
  const [goalValue, setGoalValue] = useState<number>(1);
  const [goalUnit, setGoalUnit] = useState<string>('times');
  const [goalPeriod, setGoalPeriod] = useState<GoalPeriod>('day');
  const [frequencyType, setFrequencyType] = useState<FrequencyType>('daily');
  const [frequencyDays, setFrequencyDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay[]>([defaultTimeOfDay]);
  const [reminderTime, setReminderTime] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(getTodayKey());
  const [endDate, setEndDate] = useState<string>('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newSubItem, setNewSubItem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialHabit) {
      setName(initialHabit.name);
      setDescription(initialHabit.description || '');
      setIcon(initialHabit.icon || '🧘');
      setColor(initialHabit.color || '#22D3EE');
      setHabitType(initialHabit.habit_type || 'good');
      setAreaId(initialHabit.area_id || '');
      setGoalValue(Number(initialHabit.goal_value) || 1);
      setGoalUnit(initialHabit.goal_unit || 'times');
      setGoalPeriod(initialHabit.goal_period || 'day');
      setFrequencyType(initialHabit.frequency_type || 'daily');
      setFrequencyDays(
        initialHabit.frequency_days?.length
          ? initialHabit.frequency_days
          : [0, 1, 2, 3, 4, 5, 6]
      );
      setTimeOfDay(
        initialHabit.time_of_day?.length ? initialHabit.time_of_day : ['morning']
      );
      setReminderTime(initialHabit.reminder_time || '');
      setStartDate(initialHabit.start_date || getTodayKey());
      setEndDate(initialHabit.end_date || '');
      setChecklist(initialHabit.checklist || []);
    } else {
      setName('');
      setDescription('');
      setIcon('🧘');
      setColor('#22D3EE');
      setHabitType('good');
      setAreaId(defaultAreaId || '');
      setGoalValue(1);
      setGoalUnit('times');
      setGoalPeriod('day');
      setFrequencyType('daily');
      setFrequencyDays([0, 1, 2, 3, 4, 5, 6]);
      setTimeOfDay([defaultTimeOfDay]);
      setReminderTime('');
      setStartDate(getTodayKey());
      setEndDate('');
      setChecklist([]);
    }
    setNewSubItem('');
  }, [open, initialHabit, defaultAreaId, defaultTimeOfDay]);

  if (!open) return null;

  const toggleDayOfWeek = (dow: number) => {
    setFrequencyDays((prev) =>
      prev.includes(dow)
        ? prev.length > 1
          ? prev.filter((d) => d !== dow)
          : prev
        : [...prev, dow].sort()
    );
  };

  const toggleTimeOfDay = (tod: TimeOfDay) => {
    setTimeOfDay((prev) =>
      prev.includes(tod)
        ? prev.length > 1
          ? prev.filter((t) => t !== tod)
          : prev
        : [...prev, tod]
    );
  };

  const addChecklistItem = () => {
    const trimmed = newSubItem.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed },
    ]);
    setNewSubItem('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          area_id: areaId || null,
          name: name.trim(),
          description: description.trim() || null,
          icon,
          color,
          habit_type: habitType,
          goal_value: Math.max(1, Number(goalValue) || 1),
          goal_unit: goalUnit,
          goal_period: goalPeriod,
          frequency_type: frequencyType,
          frequency_days:
            frequencyType === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : frequencyDays,
          frequency_count: frequencyDays.length,
          time_of_day: timeOfDay,
          reminder_time: reminderTime || null,
          checklist,
          start_date: startDate || getTodayKey(),
          end_date: endDate || null,
          is_archived: initialHabit?.is_archived ?? false,
          sort_order: initialHabit?.sort_order ?? nextSortOrder,
        },
        initialHabit?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 theme-backdrop backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-modal rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-t-border sticky top-0 glass-modal-header z-10">
          <h2 className="text-base font-semibold text-t-primary">
            {initialHabit ? 'Edit habit' : 'New habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-t-secondary hover:text-t-primary p-1 rounded-lg hover:bg-t-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex bg-t-surface p-1 rounded-xl border border-t-border">
            <button
              type="button"
              onClick={() => setHabitType('good')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer border ${
                habitType === 'good'
                  ? 'bg-t-accent-soft border-t-accent-border text-t-primary'
                  : 'border-transparent text-t-secondary hover:text-t-primary'
              }`}
            >
              Build habit
            </button>
            <button
              type="button"
              onClick={() => setHabitType('bad')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer border ${
                habitType === 'bad'
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-500'
                  : 'border-transparent text-t-secondary hover:text-t-primary'
              }`}
            >
              Quit habit
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Name
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Meditate, Read books, Drink water"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Note (optional)
              </label>
              <input
                type="text"
                placeholder="Why this habit matters"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full glass-input rounded-xl px-3.5 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Icon
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border transition-all cursor-pointer ${
                      icon === ic
                        ? 'bg-t-accent-soft border-t-accent-border'
                        : 'bg-t-surface border-t-border hover:border-t-border-strong'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Tag tint
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                      color === c
                        ? 'ring-2 ring-t-primary scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Daily goal
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={goalValue}
                  onChange={(e) => setGoalValue(Number(e.target.value))}
                  className="w-20 glass-input rounded-xl px-2.5 py-2 text-xs tabular-nums"
                />
                <select
                  value={goalUnit}
                  onChange={(e) => setGoalUnit(e.target.value)}
                  className="flex-1 glass-input rounded-xl px-2.5 py-2 text-xs cursor-pointer"
                >
                  {GOAL_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Area
              </label>
              <select
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs cursor-pointer"
              >
                <option value="">General (no area)</option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.icon} {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-t-secondary">Schedule</label>
              <select
                value={frequencyType}
                onChange={(e) => setFrequencyType(e.target.value as FrequencyType)}
                className="glass-input rounded-lg px-2.5 py-1 text-xs cursor-pointer"
              >
                <option value="daily">Every day</option>
                <option value="specific_days">Specific days</option>
              </select>
            </div>

            {frequencyType === 'specific_days' && (
              <div className="flex gap-1.5 mt-2">
                {[
                  { d: 1, l: 'Mon' },
                  { d: 2, l: 'Tue' },
                  { d: 3, l: 'Wed' },
                  { d: 4, l: 'Thu' },
                  { d: 5, l: 'Fri' },
                  { d: 6, l: 'Sat' },
                  { d: 0, l: 'Sun' },
                ].map(({ d, l }) => {
                  const selected = frequencyDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDayOfWeek(d)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-t-accent-soft border-t-accent-border text-t-accent'
                          : 'bg-t-surface border-t-border text-t-secondary'
                      }`}
                    >
                      {l}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Time of day
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'morning', label: 'Morning' },
                  { id: 'afternoon', label: 'Afternoon' },
                  { id: 'evening', label: 'Evening' },
                ] as const
              ).map(({ id, label }) => {
                const selected = timeOfDay.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleTimeOfDay(id)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selected
                        ? 'bg-t-accent-soft border-t-accent-border text-t-primary'
                        : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-t-secondary mb-1">
                Start date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-t-secondary mb-1">
                End date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-t-secondary mb-1">
                Reminder
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Checklist steps (optional)
            </label>
            {checklist.length > 0 && (
              <div className="space-y-1.5 mb-2">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between bg-t-surface border border-t-border rounded-xl px-3 py-1.5 text-xs text-t-primary"
                  >
                    <span>{item.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setChecklist((prev) => prev.filter((c) => c.id !== item.id))
                      }
                      className="text-t-muted hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add step..."
                value={newSubItem}
                onChange={(e) => setNewSubItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addChecklistItem();
                  }
                }}
                className="flex-1 glass-input rounded-xl px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addChecklistItem}
                className="px-3 py-1.5 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs text-t-primary flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-t-accent" />
                Add
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-t-border">
            {initialHabit && onDelete ? (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialHabit.id);
                  onClose();
                }}
                className="px-3 py-2 rounded-xl text-xs font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete habit
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-t-accent hover:bg-t-accent-hover disabled:opacity-50 text-t-accent-fg accent-glow transition-all cursor-pointer"
              >
                {saving ? 'Saving...' : initialHabit ? 'Save changes' : 'Create habit'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
