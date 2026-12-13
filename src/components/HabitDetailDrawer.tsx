import React, { useEffect, useState } from 'react';
import { HabitItem, HabitLog, HabitOffMode, LogStatus } from '../types/habit';
import { computeHabitStreak } from '../lib/analytics';
import { formatPrettyDate, getMonthDays, parseDateKey } from '../lib/dateUtils';
import {
  BarChart2,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';

interface HabitDetailDrawerProps {
  habit: HabitItem | null;
  selectedDate: string;
  todayKey: string;
  logsByDate: Map<string, HabitLog>;
  offModes: HabitOffMode[];
  onClose: () => void;
  onEditHabit: (habit: HabitItem) => void;
  onOpenHabitProgress: (habitId: string) => void;
  onUpdateLog: (params: {
    habit: HabitItem;
    logDate: string;
    status: LogStatus | null;
    value?: number;
    note?: string | null;
    checklistState?: string[];
  }) => Promise<void>;
}

export const HabitDetailDrawer: React.FC<HabitDetailDrawerProps> = ({
  habit,
  selectedDate,
  todayKey,
  logsByDate,
  offModes,
  onClose,
  onEditHabit,
  onOpenHabitProgress,
  onUpdateLog,
}) => {
  const [activeDate, setActiveDate] = useState(selectedDate);
  const [progressInput, setProgressInput] = useState<number>(0);
  const [noteInput, setNoteInput] = useState<string>('');
  const [checkedItems, setCheckedItems] = useState<string[]>([]);

  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const parsed = parseDateKey(activeDate);
  const [calYear, setCalYear] = useState(parsed.getFullYear());
  const [calMonth, setCalMonth] = useState(parsed.getMonth());

  useEffect(() => {
    setActiveDate(selectedDate);
    const d = parseDateKey(selectedDate);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  }, [selectedDate, habit?.id]);

  useEffect(() => {
    if (!habit) return;
    const log = logsByDate.get(activeDate);
    setProgressInput(log ? Number(log.value) : 0);
    setNoteInput(log?.note || '');
    setCheckedItems(log?.checklist_state || []);
  }, [habit, activeDate, logsByDate]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  if (!habit) return null;

  const currentLog = logsByDate.get(activeDate);
  const { currentStreak, bestStreak } = computeHabitStreak(
    habit,
    logsByDate,
    offModes,
    todayKey
  );

  const totalCompletedAllTime = Array.from(logsByDate.values()).filter(
    (l) => l.status === 'completed'
  ).length;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const applyValueProgress = async (newVal: number) => {
    const safeVal = Math.max(0, newVal);
    setProgressInput(safeVal);
    const goal = Number(habit.goal_value) || 1;
    const nextStatus: LogStatus | null =
      safeVal >= goal ? 'completed' : safeVal > 0 ? 'partial' : null;
    await onUpdateLog({
      habit,
      logDate: activeDate,
      status: nextStatus,
      value: safeVal,
      note: noteInput || null,
      checklistState: checkedItems,
    });
  };

  const monthDays = getMonthDays(calYear, calMonth);
  const firstDow = (parseDateKey(monthDays[0]).getDay() + 6) % 7;
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <div className="w-[348px] shrink-0 glass-drawer relative z-20 h-screen overflow-y-auto p-5 flex flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-t-accent-soft border border-t-accent-border flex items-center justify-center text-lg shrink-0">
            {habit.icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-t-primary truncate">
              {habit.name}
            </h3>
            <p className="text-xs text-t-secondary tabular-nums">
              {habit.goal_value} {habit.goal_unit} per {habit.goal_period}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="View habit analytics"
            onClick={() => onOpenHabitProgress(habit.id)}
            className="p-1.5 rounded-lg text-t-secondary hover:text-t-accent hover:bg-t-surface-hover transition-colors cursor-pointer"
          >
            <BarChart2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Edit habit"
            onClick={() => onEditHabit(habit)}
            className="p-1.5 rounded-lg text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Streak Summary Tiles */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        <div className="glass-subtle rounded-xl p-3 text-center">
          <div className="text-[11px] text-t-secondary">Current</div>
          <div className="text-sm font-semibold text-t-accent flex items-center justify-center gap-1 mt-0.5 tabular-nums">
            <Flame className="w-3.5 h-3.5" />
            {currentStreak}d
          </div>
        </div>
        <div className="glass-subtle rounded-xl p-3 text-center">
          <div className="text-[11px] text-t-secondary">Best</div>
          <div className="text-sm font-semibold text-t-primary mt-0.5 tabular-nums">
            {bestStreak}d
          </div>
        </div>
        <div className="glass-subtle rounded-xl p-3 text-center">
          <div className="text-[11px] text-t-secondary">Completed</div>
          <div className="text-sm font-semibold text-t-primary mt-0.5 tabular-nums">
            {totalCompletedAllTime}
          </div>
        </div>
      </div>

      {/* Selected Day Log Controls */}
      <div className="glass-subtle rounded-xl p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-t-primary">
            {formatPrettyDate(activeDate)}
          </span>
          <span
            className={`text-[11px] capitalize px-2.5 py-0.5 rounded-full border ${
              currentLog?.status === 'completed'
                ? 'bg-t-accent-soft border-t-accent-border text-t-accent font-medium'
                : 'bg-t-surface border-t-border text-t-secondary'
            }`}
          >
            {currentLog?.status || 'Pending'}
          </span>
        </div>

        {/* Status Quick Buttons */}
        <div className="grid grid-cols-4 gap-1.5 mb-3">
          <button
            type="button"
            onClick={() =>
              onUpdateLog({
                habit,
                logDate: activeDate,
                status: 'completed',
                value: Number(habit.goal_value),
                note: noteInput || null,
                checklistState: checkedItems,
              })
            }
            className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 border transition-all cursor-pointer ${
              currentLog?.status === 'completed'
                ? 'bg-t-accent border-t-accent text-t-accent-fg font-semibold accent-glow'
                : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
            }`}
          >
            <Check className="w-3 h-3" />
            Done
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateLog({
                habit,
                logDate: activeDate,
                status: 'skipped',
                value: 0,
                note: noteInput || null,
                checklistState: checkedItems,
              })
            }
            className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
              currentLog?.status === 'skipped'
                ? 'bg-t-elevated border-t-border-strong text-t-primary'
                : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
            }`}
          >
            <SkipForward className="w-3 h-3" />
            Skip
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateLog({
                habit,
                logDate: activeDate,
                status: 'failed',
                value: 0,
                note: noteInput || null,
                checklistState: checkedItems,
              })
            }
            className={`py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
              currentLog?.status === 'failed'
                ? 'bg-rose-500/15 border-rose-500/35 text-rose-500'
                : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
            }`}
          >
            <X className="w-3 h-3" />
            Miss
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateLog({
                habit,
                logDate: activeDate,
                status: null,
              })
            }
            className="py-1.5 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 bg-t-surface border border-t-border text-t-muted hover:text-t-primary transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        </div>

        {/* Quantitative Value Stepper */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => applyValueProgress(progressInput - 1)}
            className="w-8 h-8 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-t-primary transition-colors cursor-pointer"
          >
            -
          </button>
          <div className="flex-1 text-center bg-t-surface border border-t-border rounded-lg py-1.5 text-xs text-t-primary tabular-nums">
            <span className="font-semibold">{progressInput}</span>
            <span className="text-t-secondary">
              {' '}
              / {habit.goal_value} {habit.goal_unit}
            </span>
          </div>
          <button
            type="button"
            onClick={() => applyValueProgress(progressInput + 1)}
            className="w-8 h-8 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-t-primary transition-colors cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {/* Built-in Focus Stopwatch */}
      <div className="glass-subtle rounded-xl p-4 mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-medium text-t-secondary flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-t-accent" />
            Focus timer
          </span>
          <span className="text-sm font-semibold text-t-primary tabular-nums tracking-tight">
            {formatTimer(timerSeconds)}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
              timerRunning
                ? 'bg-t-elevated border-t-border-strong text-t-primary'
                : 'bg-t-accent-soft hover:bg-t-accent-medium border-t-accent-border text-t-accent'
            }`}
          >
            {timerRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" /> Start
              </>
            )}
          </button>
          {timerSeconds > 0 && (
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                const mins = Math.max(1, Math.round(timerSeconds / 60));
                const addVal = habit.goal_unit === 'mins' ? mins : 1;
                applyValueProgress(progressInput + addVal);
                setTimerSeconds(0);
              }}
              className="px-3 py-1.5 rounded-lg bg-t-accent hover:bg-t-accent-hover text-xs font-semibold text-t-accent-fg cursor-pointer"
            >
              Log
            </button>
          )}
          {timerSeconds > 0 && (
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-t-surface border border-t-border text-xs text-t-secondary hover:text-t-primary cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Checklist if present */}
      {habit.checklist && habit.checklist.length > 0 && (
        <div className="glass-subtle rounded-xl p-4 mb-4">
          <div className="text-xs font-medium text-t-secondary mb-2.5">Checklist</div>
          <div className="space-y-2">
            {habit.checklist.map((item) => {
              const checked = checkedItems.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-center gap-2.5 text-xs text-t-primary cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={async () => {
                      const next = checked
                        ? checkedItems.filter((id) => id !== item.id)
                        : [...checkedItems, item.id];
                      setCheckedItems(next);
                      const allDone = next.length === habit.checklist.length;
                      await onUpdateLog({
                        habit,
                        logDate: activeDate,
                        status: allDone
                          ? 'completed'
                          : currentLog?.status || 'partial',
                        value: allDone
                          ? Number(habit.goal_value)
                          : currentLog?.value || 0,
                        note: noteInput || null,
                        checklistState: next,
                      });
                    }}
                    className="rounded accent-current text-t-accent"
                  />
                  <span className={checked ? 'line-through text-t-muted' : ''}>
                    {item.title}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Check-in Note */}
      <div className="glass-subtle rounded-xl p-4 mb-4">
        <div className="text-xs font-medium text-t-secondary mb-2">Daily note</div>
        <textarea
          rows={2}
          placeholder="Add context or reflection for this day..."
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          className="w-full glass-input rounded-lg p-2.5 text-xs"
        />
        <button
          type="button"
          onClick={() =>
            onUpdateLog({
              habit,
              logDate: activeDate,
              status: currentLog?.status || 'partial',
              value: currentLog?.value ?? progressInput,
              note: noteInput.trim() || null,
              checklistState: checkedItems,
            })
          }
          className="mt-2.5 w-full py-1.5 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-primary transition-colors cursor-pointer"
        >
          Save note
        </button>
      </div>

      {/* Monthly Habit History Mini-Calendar */}
      <div className="glass-subtle rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-t-primary">
            {monthNames[calMonth]} {calYear}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (calMonth === 0) {
                  setCalMonth(11);
                  setCalYear((y) => y - 1);
                } else {
                  setCalMonth((m) => m - 1);
                }
              }}
              className="p-1 rounded-md hover:bg-t-surface-hover text-t-secondary hover:text-t-primary cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (calMonth === 11) {
                  setCalMonth(0);
                  setCalYear((y) => y + 1);
                } else {
                  setCalMonth((m) => m + 1);
                }
              }}
              className="p-1 rounded-md hover:bg-t-surface-hover text-t-secondary hover:text-t-primary cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-t-muted mb-1.5">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 tabular-nums">
          {Array.from({ length: firstDow }).map((_, idx) => (
            <div key={`pad-${idx}`} />
          ))}
          {monthDays.map((dk) => {
            const dayNum = parseDateKey(dk).getDate();
            const dLog = logsByDate.get(dk);
            const isSelected = dk === activeDate;
            let cellStyle = 'bg-t-surface text-t-secondary border-transparent';
            if (dLog?.status === 'completed')
              cellStyle =
                'bg-t-accent-medium border-t-accent-border text-t-accent font-semibold';
            else if (dLog?.status === 'partial')
              cellStyle =
                'bg-t-accent-soft border-t-accent-border text-t-primary font-medium';
            else if (dLog?.status === 'failed')
              cellStyle = 'bg-rose-500/12 border-rose-500/25 text-rose-500';
            else if (dLog?.status === 'skipped')
              cellStyle = 'bg-t-elevated border-t-border text-t-primary';

            return (
              <button
                key={dk}
                type="button"
                onClick={() => setActiveDate(dk)}
                className={`h-7 rounded-md text-[11px] border flex items-center justify-center transition-all cursor-pointer ${cellStyle} ${
                  isSelected
                    ? 'ring-1 ring-t-primary'
                    : 'hover:bg-t-surface-hover hover:text-t-primary'
                }`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
