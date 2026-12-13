import React, { useMemo, useState } from 'react';
import {
  HabitArea,
  HabitItem,
  HabitLog,
  HabitOffMode,
  LogStatus,
} from '../types/habit';
import {
  addDays,
  formatGridColumnHeader,
  formatMonthYear,
  formatPrettyDate,
  getMonthDays,
  getTrailingDays,
  isDateInOffMode,
  isHabitScheduledOnDate,
  parseDateKey,
} from '../lib/dateUtils';
import { computeHabitStreak } from '../lib/analytics';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  LayoutGrid,
  List as ListIcon,
  Plus,
  Search,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';

interface HabitsBoardProps {
  title: string;
  habits: HabitItem[];
  areas: HabitArea[];
  logs: HabitLog[];
  offModes: HabitOffMode[];
  todayKey: string;
  selectedHabitId: string | null;
  onSelectHabit: (habit: HabitItem, dateKey: string) => void;
  onOpenCreateHabit: () => void;
  onUpdateLog: (params: {
    habit: HabitItem;
    logDate: string;
    status: LogStatus | null;
    value?: number;
  }) => Promise<void>;
  onSeedStarter?: () => Promise<void>;
  isCloudEmpty?: boolean;
}

export const HabitsBoard: React.FC<HabitsBoardProps> = ({
  title,
  habits,
  areas,
  logs,
  offModes,
  todayKey,
  selectedHabitId,
  onSelectHabit,
  onOpenCreateHabit,
  onUpdateLog,
  onSeedStarter,
  isCloudEmpty,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [gridSpan, setGridSpan] = useState<'14d' | 'month'>('14d');
  const [anchorDate, setAnchorDate] = useState<string>(todayKey);
  const [listDate, setListDate] = useState<string>(todayKey);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [cellMenu, setCellMenu] = useState<{
    habit: HabitItem;
    dateKey: string;
    x: number;
    y: number;
  } | null>(null);

  const anchorParsed = parseDateKey(anchorDate);
  const gridDates = useMemo(() => {
    if (gridSpan === '14d') {
      return getTrailingDays(anchorDate, 14);
    }
    return getMonthDays(anchorParsed.getFullYear(), anchorParsed.getMonth());
  }, [gridSpan, anchorDate, anchorParsed]);

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return habits.filter((h) => {
      if (h.is_archived) return false;
      if (!q) return true;
      return h.name.toLowerCase().includes(q);
    });
  }, [habits, searchQuery]);

  const logsByHabit = useMemo(() => {
    const map = new Map<string, Map<string, HabitLog>>();
    for (const log of logs) {
      let byDate = map.get(log.habit_id);
      if (!byDate) {
        byDate = new Map();
        map.set(log.habit_id, byDate);
      }
      byDate.set(log.log_date, log);
    }
    return map;
  }, [logs]);

  const areaById = useMemo(() => {
    const m = new Map<string, HabitArea>();
    for (const a of areas) m.set(a.id, a);
    return m;
  }, [areas]);

  const handleCellClick = async (habit: HabitItem, dateKey: string) => {
    const current = logsByHabit.get(habit.id)?.get(dateKey);
    if (!current) {
      await onUpdateLog({
        habit,
        logDate: dateKey,
        status: 'completed',
        value: Number(habit.goal_value),
      });
    } else if (current.status === 'completed' || current.status === 'partial') {
      await onUpdateLog({
        habit,
        logDate: dateKey,
        status: 'failed',
        value: 0,
      });
    } else if (current.status === 'failed') {
      await onUpdateLog({
        habit,
        logDate: dateKey,
        status: 'skipped',
        value: 0,
      });
    } else {
      await onUpdateLog({
        habit,
        logDate: dateKey,
        status: null,
      });
    }
  };

  const shiftGridPeriod = (dir: -1 | 1) => {
    if (gridSpan === '14d') {
      setAnchorDate((d) => addDays(d, dir * 14));
    } else {
      const dt = parseDateKey(anchorDate);
      const next = new Date(dt.getFullYear(), dt.getMonth() + dir, 15);
      const y = next.getFullYear();
      const m = String(next.getMonth() + 1).padStart(2, '0');
      setAnchorDate(`${y}-${m}-15`);
    }
  };

  return (
    <div
      className="flex-1 h-screen overflow-y-auto px-6 py-5 flex flex-col relative z-10"
      onClick={() => cellMenu && setCellMenu(null)}
    >
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          {viewMode === 'grid' ? (
            <div className="flex items-center gap-1 glass-panel rounded-full px-2 py-1 text-xs">
              <button
                type="button"
                onClick={() => setGridSpan('14d')}
                className={`px-3 py-1 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                  gridSpan === '14d'
                    ? 'bg-t-elevated text-t-primary apple-pill-active'
                    : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                14 days
              </button>
              <button
                type="button"
                onClick={() => setGridSpan('month')}
                className={`px-3 py-1 rounded-full font-medium transition-all duration-200 cursor-pointer ${
                  gridSpan === 'month'
                    ? 'bg-t-elevated text-t-primary apple-pill-active'
                    : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                Full month
              </button>

              <div className="h-3.5 w-[1px] bg-t-border mx-1.5" />

              <button
                type="button"
                onClick={() => shiftGridPeriod(-1)}
                title="Previous period"
                className="p-1 rounded-md text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-medium text-t-primary px-1.5 tabular-nums">
                {formatMonthYear(anchorParsed.getFullYear(), anchorParsed.getMonth())}
              </span>
              <button
                type="button"
                onClick={() => shiftGridPeriod(1)}
                title="Next period"
                className="p-1 rounded-md text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              {anchorDate !== todayKey && (
                <button
                  type="button"
                  onClick={() => setAnchorDate(todayKey)}
                  className="ml-1 px-2 py-0.5 rounded-md bg-t-accent-soft border border-t-accent-border text-t-accent text-[11px] font-medium transition-colors cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 glass-panel rounded-xl px-3 py-1.5 text-xs">
              <button
                type="button"
                onClick={() => setListDate((d) => addDays(d, -1))}
                className="p-1 rounded-md text-t-secondary hover:text-t-primary hover:bg-t-surface-hover cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <Calendar className="w-3.5 h-3.5 text-t-accent" />
              <span className="font-medium text-t-primary tabular-nums">
                {formatPrettyDate(listDate)}
              </span>
              <button
                type="button"
                onClick={() => setListDate((d) => addDays(d, 1))}
                className="p-1 rounded-md text-t-secondary hover:text-t-primary hover:bg-t-surface-hover cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {listDate !== todayKey && (
                <button
                  type="button"
                  onClick={() => setListDate(todayKey)}
                  className="ml-1 px-2 py-0.5 rounded-md bg-t-accent-soft border border-t-accent-border text-t-accent text-[11px] font-medium cursor-pointer"
                >
                  Today
                </button>
              )}
            </div>
          )}
        </div>

        {/* View Switcher & Search */}
        <div className="flex items-center gap-2">
          <div className="flex items-center glass-panel rounded-full p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-t-elevated text-t-primary apple-pill-active'
                  : 'text-t-secondary hover:text-t-primary'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-t-elevated text-t-primary apple-pill-active'
                  : 'text-t-secondary hover:text-t-primary'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              List
            </button>
          </div>

          {searchOpen ? (
            <div className="flex items-center glass-panel rounded-xl px-3 py-1.5 focus-within:border-t-accent-border transition-colors">
              <Search className="w-3.5 h-3.5 text-t-muted mr-2" />
              <input
                type="text"
                autoFocus
                placeholder="Filter habits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-xs text-t-primary placeholder:text-t-muted focus:outline-none w-36"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="text-t-muted hover:text-t-primary cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Search habits"
              className="p-2 rounded-xl glass-panel text-t-secondary hover:text-t-primary hover:border-t-border-strong transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Empty Cloud Workspace Starter Invitation */}
      {isCloudEmpty && onSeedStarter && (
        <div className="mb-4 glass-panel border-t-accent-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-t-primary">
              Your workspace is ready
            </h3>
            <p className="text-xs text-t-secondary mt-0.5">
              Add your first habit below, or populate starter habits (Meditate, Read
              Books, Swimming with 10 days of history) to explore the charts right away.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={async () => {
              setSeeding(true);
              try {
                await onSeedStarter();
              } finally {
                setSeeding(false);
              }
            }}
            className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold flex items-center gap-1.5 transition-colors accent-glow cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {seeding ? 'Loading starter habits...' : 'Load starter habits'}
          </button>
        </div>
      )}

      {/* VIEW 1: CHECK-IN MATRIX */}
      {viewMode === 'grid' ? (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-t-border h-12">
                  <th className="w-[244px] min-w-[216px] px-5 text-left font-semibold text-sm text-t-primary border-r border-t-border sticky left-0 bg-t-sticky backdrop-blur-md z-10">
                    <div className="flex items-center justify-between">
                      <span>{title}</span>
                      <SlidersHorizontal className="w-3.5 h-3.5 text-t-muted" />
                    </div>
                  </th>

                  {gridDates.map((dk) => {
                    const { label, isToday } = formatGridColumnHeader(dk, todayKey);
                    return (
                      <th
                        key={dk}
                        className={`min-w-[46px] px-1 text-center text-[11px] font-medium border-r border-t-border-subtle tabular-nums ${
                          isToday ? 'text-t-accent font-semibold' : 'text-t-secondary'
                        }`}
                      >
                        {isToday ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-t-accent" />
                            Today
                          </span>
                        ) : (
                          label
                        )}
                      </th>
                    );
                  })}

                  <th className="w-[62px] min-w-[58px] px-2 text-center text-[11px] font-medium text-t-muted">
                    Streak
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredHabits.map((habit) => {
                  const habitLogs =
                    logsByHabit.get(habit.id) || new Map<string, HabitLog>();
                  const { currentStreak } = computeHabitStreak(
                    habit,
                    habitLogs,
                    offModes,
                    todayKey
                  );
                  const isSelected = selectedHabitId === habit.id;

                  return (
                    <tr
                      key={habit.id}
                      className={`border-b border-t-border-subtle h-[52px] group transition-colors duration-150 ${
                        isSelected
                          ? 'bg-t-accent-soft'
                          : 'hover:bg-t-surface-hover'
                      }`}
                    >
                      {/* Sticky Left Habit Cell */}
                      <td
                        onClick={() => onSelectHabit(habit, todayKey)}
                        className={`px-4 border-r border-t-border sticky left-0 z-10 cursor-pointer transition-colors backdrop-blur-md ${
                          isSelected
                            ? 'bg-t-sticky-active'
                            : 'bg-t-sticky group-hover:bg-t-sticky-hover'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-t-surface border border-t-border flex items-center justify-center text-sm leading-none shrink-0">
                            {habit.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium text-t-primary truncate">
                              {habit.name}
                            </div>
                            {habit.goal_value > 1 && (
                              <div className="text-[10px] text-t-muted tabular-nums">
                                {habit.goal_value} {habit.goal_unit}/day
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Daily Interactive Check-in Cells */}
                      {gridDates.map((dk) => {
                        const log = habitLogs.get(dk);
                        const scheduled = isHabitScheduledOnDate(habit, dk);
                        const inOffMode = isDateInOffMode(dk, offModes);
                        const isFuture = dk > todayKey;

                        let outerBg = 'hover:bg-t-surface-hover';
                        if (inOffMode && !log) {
                          outerBg = 'habitify-offmode-cell';
                        } else if (!scheduled && !log) {
                          outerBg = 'habitify-striped-cell hover:bg-t-surface';
                        }

                        return (
                          <td
                            key={dk}
                            title={`${habit.name} (${dk})${
                              log
                                ? ` — ${log.status}`
                                : !scheduled
                                ? ' — Unscheduled'
                                : ''
                            }. Click to cycle, right-click for menu.`}
                            onClick={() => {
                              if (!isFuture) handleCellClick(habit, dk);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              if (!isFuture) {
                                setCellMenu({
                                  habit,
                                  dateKey: dk,
                                  x: e.clientX,
                                  y: e.clientY,
                                });
                              }
                            }}
                            className={`border-r border-t-border-subtle p-1.5 text-center align-middle select-none transition-colors duration-150 ${
                              isFuture
                                ? 'opacity-30 cursor-not-allowed'
                                : 'cursor-pointer'
                            } ${outerBg}`}
                          >
                            <div className="w-full h-[38px] flex items-center justify-center">
                              {log?.status === 'completed' ? (
                                <div className="check-complete-anim w-full h-full rounded-lg bg-t-accent-medium border border-t-accent-border accent-glow flex items-center justify-center text-t-accent transition-all">
                                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                                </div>
                              ) : log?.status === 'partial' ? (
                                (() => {
                                  const pct = Math.min(
                                    100,
                                    Math.round(
                                      (Number(log.value || 0) /
                                        (Number(habit.goal_value) || 1)) *
                                        100
                                    )
                                  );
                                  return (
                                    <div
                                      style={{
                                        background: `linear-gradient(to top, var(--t-accent-medium) ${pct}%, transparent ${pct}%)`,
                                      }}
                                      className="w-full h-full rounded-lg border border-t-accent-border flex items-center justify-center"
                                    >
                                      <span className="text-[10px] font-semibold text-t-accent tabular-nums">
                                        {pct}%
                                      </span>
                                    </div>
                                  );
                                })()
                              ) : log?.status === 'failed' ? (
                                <div className="w-full h-full rounded-lg bg-t-surface border border-t-border flex items-center justify-center text-t-secondary">
                                  <X className="w-3.5 h-3.5" />
                                </div>
                              ) : log?.status === 'skipped' ? (
                                <div className="w-full h-full rounded-lg bg-t-surface border border-t-border-subtle flex items-center justify-center text-t-muted text-xs font-medium">
                                  —
                                </div>
                              ) : (
                                <div className="w-full h-full rounded-lg border border-transparent hover:border-t-border-strong transition-colors" />
                              )}
                            </div>
                          </td>
                        );
                      })}

                      {/* Active Streak Column */}
                      <td className="px-2 text-center bg-t-surface">
                        <div
                          className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                            currentStreak > 0 ? 'text-t-accent' : 'text-t-muted'
                          }`}
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>{currentStreak}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {/* Bottom "+ Add habit" Row */}
                <tr className="h-12">
                  <td colSpan={gridDates.length + 2} className="px-5">
                    <button
                      type="button"
                      onClick={onOpenCreateHabit}
                      className="inline-flex items-center gap-2 text-[13px] font-medium text-t-secondary hover:text-t-accent transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-t-accent" />
                      <span>Add habit</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="px-5 py-2.5 bg-t-surface border-t border-t-border-subtle flex flex-wrap items-center justify-between gap-2 text-[11px] text-t-muted">
            <span>
              Click any day to cycle{' '}
              <span className="text-t-accent font-medium">Completed</span>,{' '}
              <span className="text-t-primary">Missed (✕)</span>,{' '}
              <span className="text-t-secondary">Skipped (—)</span>, or clear. Right-click
              a cell or click a habit title for stopwatch and notes.
            </span>
          </div>
        </div>
      ) : (
        /* VIEW 2: DAILY HABIT CARDS */
        <div className="max-w-3xl w-full mx-auto space-y-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-t-primary tracking-tight">
                {title}
              </h2>
              <p className="text-xs text-t-secondary mt-0.5">
                {formatPrettyDate(listDate)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateHabit}
              className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold flex items-center gap-1.5 transition-all accent-glow cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add habit
            </button>
          </div>

          {filteredHabits.map((habit) => {
            const habitLogs =
              logsByHabit.get(habit.id) || new Map<string, HabitLog>();
            const log = habitLogs.get(listDate);
            const area = habit.area_id ? areaById.get(habit.area_id) : null;
            const { currentStreak } = computeHabitStreak(
              habit,
              habitLogs,
              offModes,
              todayKey
            );
            const val = log ? Number(log.value) : 0;
            const goal = Number(habit.goal_value) || 1;
            const isCompleted = log?.status === 'completed';
            const pct = isCompleted
              ? 100
              : Math.min(100, Math.round((val / goal) * 100));

            return (
              <div
                key={habit.id}
                onClick={() => onSelectHabit(habit, listDate)}
                className={`glass-panel rounded-2xl p-4 flex items-center justify-between gap-4 transition-all duration-200 cursor-pointer ${
                  isCompleted
                    ? 'border-t-accent-border'
                    : 'hover:border-t-border-strong'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border transition-colors ${
                      isCompleted
                        ? 'bg-t-accent-soft border-t-accent-border'
                        : 'bg-t-surface border-t-border'
                    }`}
                  >
                    {habit.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium truncate transition-colors ${
                          isCompleted
                            ? 'text-t-muted line-through'
                            : 'text-t-primary'
                        }`}
                      >
                        {habit.name}
                      </span>
                      {area && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-t-surface border border-t-border text-t-secondary">
                          {area.icon} {area.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="w-36 h-1.5 bg-t-track rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-t-accent rounded-full transition-all duration-300"
                        />
                      </div>
                      <span className="text-[11px] text-t-secondary tabular-nums">
                        {isCompleted ? goal : val} / {goal} {habit.goal_unit}
                      </span>
                      <span
                        className={`text-[11px] flex items-center gap-0.5 tabular-nums font-medium ${
                          currentStreak > 0 ? 'text-t-accent' : 'text-t-muted'
                        }`}
                      >
                        <Flame className="w-3 h-3" /> {currentStreak}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLog({
                        habit,
                        logDate: listDate,
                        status: isCompleted ? null : 'completed',
                        value: isCompleted ? 0 : goal,
                      })
                    }
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 cursor-pointer border ${
                      isCompleted
                        ? 'bg-t-accent border-t-accent text-t-accent-fg accent-glow'
                        : 'bg-t-surface hover:bg-t-surface-hover border-t-border text-t-primary'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.25]" />
                    {isCompleted ? 'Completed' : 'Complete'}
                  </button>

                  <button
                    type="button"
                    title="Skip day (preserves streak)"
                    onClick={() =>
                      onUpdateLog({
                        habit,
                        logDate: listDate,
                        status: log?.status === 'skipped' ? null : 'skipped',
                        value: 0,
                      })
                    }
                    className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                      log?.status === 'skipped'
                        ? 'bg-t-elevated border-t-border-strong text-t-primary'
                        : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
                    }`}
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    title="Mark missed"
                    onClick={() =>
                      onUpdateLog({
                        habit,
                        logDate: listDate,
                        status: log?.status === 'failed' ? null : 'failed',
                        value: 0,
                      })
                    }
                    className={`p-2 rounded-xl border text-xs transition-colors cursor-pointer ${
                      log?.status === 'failed'
                        ? 'bg-rose-500/15 border-rose-500/35 text-rose-500'
                        : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Right-Click Context Menu */}
      {cellMenu && (
        <div
          style={{
            top: Math.min(window.innerHeight - 220, cellMenu.y),
            left: Math.min(window.innerWidth - 200, cellMenu.x),
          }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-48 glass-modal rounded-xl py-1.5 text-xs"
        >
          <div className="px-3.5 py-1.5 text-[11px] text-t-muted border-b border-t-border truncate tabular-nums">
            {cellMenu.habit.name} ({cellMenu.dateKey})
          </div>
          <button
            type="button"
            onClick={async () => {
              await onUpdateLog({
                habit: cellMenu.habit,
                logDate: cellMenu.dateKey,
                status: 'completed',
                value: Number(cellMenu.habit.goal_value),
              });
              setCellMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-t-accent hover:bg-t-surface-hover flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Complete
          </button>
          <button
            type="button"
            onClick={async () => {
              await onUpdateLog({
                habit: cellMenu.habit,
                logDate: cellMenu.dateKey,
                status: 'skipped',
                value: 0,
              });
              setCellMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-t-primary hover:bg-t-surface-hover flex items-center gap-2 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5 text-t-secondary" /> Skip (keep streak)
          </button>
          <button
            type="button"
            onClick={async () => {
              await onUpdateLog({
                habit: cellMenu.habit,
                logDate: cellMenu.dateKey,
                status: 'failed',
                value: 0,
              });
              setCellMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-rose-500 hover:bg-t-surface-hover flex items-center gap-2 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" /> Mark missed
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectHabit(cellMenu.habit, cellMenu.dateKey);
              setCellMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-t-secondary hover:text-t-primary hover:bg-t-surface-hover transition-colors cursor-pointer"
          >
            Stopwatch, value & notes
          </button>
          <button
            type="button"
            onClick={async () => {
              await onUpdateLog({
                habit: cellMenu.habit,
                logDate: cellMenu.dateKey,
                status: null,
              });
              setCellMenu(null);
            }}
            className="w-full px-3.5 py-2 text-left text-t-muted hover:text-t-primary hover:bg-t-surface-hover border-t border-t-border transition-colors cursor-pointer"
          >
            Clear entry
          </button>
        </div>
      )}
    </div>
  );
};
