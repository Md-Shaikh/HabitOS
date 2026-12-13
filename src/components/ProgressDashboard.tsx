import React, { useEffect, useMemo, useState } from 'react';
import {
  DateRangePreset,
  HabitArea,
  HabitItem,
  HabitLog,
  HabitOffMode,
} from '../types/habit';
import {
  buildHeatmapWeeks,
  computeDashboardAnalytics,
} from '../lib/analytics';
import {
  addDays,
  formatPrettyDate,
  getEndOfWeek,
  getMonthDays,
  getStartOfWeek,
  parseDateKey,
} from '../lib/dateUtils';
import {
  ArrowUpDown,
  ChevronDown,
  CloudSun,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';

interface ProgressDashboardProps {
  habits: HabitItem[];
  areas: HabitArea[];
  logs: HabitLog[];
  offModes: HabitOffMode[];
  todayKey: string;
  weekStartsOn: 0 | 1;
  initialHabitFilter?: string;
}

type SortField = 'name' | 'score' | 'total' | 'average' | 'completion';

const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatMonthMarkerLabel(raw: string): string {
  if (/^\d{4}$/.test(raw)) return raw;
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  habits,
  areas,
  logs,
  offModes,
  todayKey,
  weekStartsOn,
  initialHabitFilter = 'all',
}) => {
  const todayParsed = parseDateKey(todayKey);

  const [filterTarget, setFilterTarget] = useState<string>(initialHabitFilter);
  const [rangePreset, setRangePreset] = useState<DateRangePreset>('all_time');
  const [specificYear, setSpecificYear] = useState<number>(todayParsed.getFullYear());
  const [specificMonth, setSpecificMonth] = useState<number>(todayParsed.getMonth());
  const [customStart, setCustomStart] = useState<string>(addDays(todayKey, -29));
  const [customEnd, setCustomEnd] = useState<string>(todayKey);

  const [activeTab, setActiveTab] = useState<'habits' | 'areas'>('habits');
  const [tableSearch, setTableSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('score');
  const [sortAsc, setSortAsc] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<{
    dateKey: string;
    scorePct: number;
    completed: number;
    scheduled: number;
  } | null>(null);

  useEffect(() => {
    setFilterTarget(initialHabitFilter);
  }, [initialHabitFilter]);

  const { startDateKey, endDateKey, rangeLabel } = useMemo(() => {
    const y = todayParsed.getFullYear();
    const m = todayParsed.getMonth();

    switch (rangePreset) {
      case 'this_week': {
        const s = getStartOfWeek(todayKey, weekStartsOn);
        const e = getEndOfWeek(todayKey, weekStartsOn);
        return { startDateKey: s, endDateKey: e, rangeLabel: 'This week' };
      }
      case 'last_week': {
        const lastWeekRef = addDays(todayKey, -7);
        const s = getStartOfWeek(lastWeekRef, weekStartsOn);
        const e = getEndOfWeek(lastWeekRef, weekStartsOn);
        return { startDateKey: s, endDateKey: e, rangeLabel: 'Last week' };
      }
      case 'this_month': {
        const days = getMonthDays(y, m);
        return {
          startDateKey: days[0],
          endDateKey: days[days.length - 1],
          rangeLabel: `This month (${FULL_MONTHS[m]})`,
        };
      }
      case 'last_month': {
        const prev = new Date(y, m - 1, 1);
        const days = getMonthDays(prev.getFullYear(), prev.getMonth());
        return {
          startDateKey: days[0],
          endDateKey: days[days.length - 1],
          rangeLabel: `Last month (${FULL_MONTHS[prev.getMonth()]})`,
        };
      }
      case 'specific_month': {
        const days = getMonthDays(specificYear, specificMonth);
        return {
          startDateKey: days[0],
          endDateKey: days[days.length - 1],
          rangeLabel: `${FULL_MONTHS[specificMonth]} ${specificYear}`,
        };
      }
      case 'this_year': {
        return {
          startDateKey: `${y}-01-01`,
          endDateKey: `${y}-12-31`,
          rangeLabel: `This year (${y})`,
        };
      }
      case 'last_year': {
        return {
          startDateKey: `${y - 1}-01-01`,
          endDateKey: `${y - 1}-12-31`,
          rangeLabel: `Last year (${y - 1})`,
        };
      }
      case 'custom': {
        const s = customStart <= customEnd ? customStart : customEnd;
        const e = customStart <= customEnd ? customEnd : customStart;
        return {
          startDateKey: s,
          endDateKey: e,
          rangeLabel: `${formatPrettyDate(s)} to ${formatPrettyDate(e)}`,
        };
      }
      case 'all_time':
      default: {
        let earliest = todayKey;
        for (const h of habits) {
          if (!h.is_archived && h.start_date < earliest) earliest = h.start_date;
        }
        for (const l of logs) {
          if (l.log_date < earliest) earliest = l.log_date;
        }
        return {
          startDateKey: earliest,
          endDateKey: todayKey,
          rangeLabel: 'All time',
        };
      }
    }
  }, [
    rangePreset,
    todayKey,
    todayParsed,
    weekStartsOn,
    specificYear,
    specificMonth,
    customStart,
    customEnd,
    habits,
    logs,
  ]);

  const { weeks: heatmapWeeks, monthMarkers } = useMemo(
    () => buildHeatmapWeeks(todayKey, 86),
    [todayKey]
  );

  const heatmapStartKey = heatmapWeeks[0]?.[0]?.dateKey || addDays(todayKey, -600);
  const heatmapEndKey =
    heatmapWeeks[heatmapWeeks.length - 1]?.[6]?.dateKey || todayKey;

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics({
        habits,
        areas,
        logs,
        offModes,
        startDateKey,
        endDateKey,
        todayKey,
        filterHabitId: filterTarget as 'all',
        heatmapStartKey,
        heatmapEndKey,
      }),
    [
      habits,
      areas,
      logs,
      offModes,
      startDateKey,
      endDateKey,
      todayKey,
      filterTarget,
      heatmapStartKey,
      heatmapEndKey,
    ]
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(field === 'name');
    }
  };

  const sortedHabitRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const list = analytics.habitRows.filter((r) =>
      q ? r.habit.name.toLowerCase().includes(q) : true
    );
    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.habit.name.localeCompare(b.habit.name);
      else if (sortField === 'score') cmp = a.dailyScorePct - b.dailyScorePct;
      else if (sortField === 'total') cmp = a.totalValue - b.totalValue;
      else if (sortField === 'average') cmp = a.averageValue - b.averageValue;
      else if (sortField === 'completion') cmp = a.completedDays - b.completedDays;
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [analytics.habitRows, tableSearch, sortField, sortAsc]);

  const sortedAreaRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const list = analytics.areaRows.filter((r) =>
      q ? r.area.name.toLowerCase().includes(q) : true
    );
    list.sort((a, b) =>
      sortAsc ? a.dailyScorePct - b.dailyScorePct : b.dailyScorePct - a.dailyScorePct
    );
    return list;
  }, [analytics.areaRows, tableSearch, sortAsc]);

  const totalPerfDays =
    analytics.nothingDays + analytics.partialDays + analytics.perfectDays;
  const nothingW =
    totalPerfDays > 0 ? (analytics.nothingDays / totalPerfDays) * 100 : 0;
  const partialW =
    totalPerfDays > 0 ? (analytics.partialDays / totalPerfDays) * 100 : 0;
  const perfectW =
    totalPerfDays > 0 ? (analytics.perfectDays / totalPerfDays) * 100 : 0;

  const sparklinePoints = useMemo(() => {
    if (!analytics.hasData || analytics.dailyTrend.length === 0) return '';
    const pts = analytics.dailyTrend.slice(-20);
    if (pts.length === 1) {
      const y = 22 - (pts[0].scorePct / 100) * 18;
      return `0,${y} 90,${y}`;
    }
    return pts
      .map((p, idx) => {
        const x = (idx / (pts.length - 1)) * 90;
        const y = 22 - (p.scorePct / 100) * 18;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [analytics.hasData, analytics.dailyTrend]);

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const skippedArc =
    analytics.missedSkippedPct !== null
      ? (analytics.missedSkippedPct / 100) * circumference
      : 0;

  const yearOptions = [
    todayParsed.getFullYear() - 1,
    todayParsed.getFullYear(),
    todayParsed.getFullYear() + 1,
  ];

  return (
    <div className="flex-1 h-screen overflow-y-auto p-5 md:p-6 relative z-10">
      <div className="glass-panel rounded-[24px] overflow-hidden">
        {/* Top Progress Header & Filters */}
        <div className="px-6 py-4 border-b border-t-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h1 className="text-base font-semibold text-t-primary tracking-tight">
              Progress
            </h1>
            <span className="text-xs text-t-secondary hidden sm:inline">
              {rangeLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Habit-wise / Area-wise Filter Dropdown */}
            <div className="relative">
              <select
                value={filterTarget}
                onChange={(e) => setFilterTarget(e.target.value)}
                className="appearance-none glass-input rounded-xl pl-3.5 pr-8 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="all">All habits</option>
                {areas.length > 0 && (
                  <optgroup label="Areas">
                    {areas.map((a) => (
                      <option key={a.id} value={`area:${a.id}`}>
                        {a.icon} {a.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {habits.filter((h) => !h.is_archived).length > 0 && (
                  <optgroup label="Habits">
                    {habits
                      .filter((h) => !h.is_archived)
                      .map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.icon} {h.name}
                        </option>
                      ))}
                  </optgroup>
                )}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-t-secondary pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* 2. Week / Month / Year / All-time Filter Dropdown */}
            <div className="relative">
              <select
                value={rangePreset}
                onChange={(e) => setRangePreset(e.target.value as DateRangePreset)}
                className="appearance-none glass-input rounded-xl pl-3.5 pr-8 py-1.5 text-xs font-medium cursor-pointer"
              >
                <option value="all_time">All time</option>
                <option value="this_week">This week</option>
                <option value="last_week">Last week</option>
                <option value="this_month">This month</option>
                <option value="last_month">Last month</option>
                <option value="specific_month">Select month & year...</option>
                <option value="this_year">This year</option>
                <option value="last_year">Last year</option>
                <option value="custom">Custom range...</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-t-secondary pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {rangePreset === 'specific_month' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={specificMonth}
                  onChange={(e) => setSpecificMonth(Number(e.target.value))}
                  className="glass-input rounded-xl px-2.5 py-1.5 text-xs cursor-pointer"
                >
                  {FULL_MONTHS.map((mName, idx) => (
                    <option key={mName} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>
                <select
                  value={specificYear}
                  onChange={(e) => setSpecificYear(Number(e.target.value))}
                  className="glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums cursor-pointer"
                >
                  {yearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {rangePreset === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-1 text-xs tabular-nums"
                />
                <span className="text-t-muted">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="glass-input rounded-xl px-2.5 py-1 text-xs tabular-nums"
                />
              </div>
            )}
          </div>
        </div>

        {/* SECTION 1: MULTI-MONTH STREAK HEATMAP */}
        <div className="px-6 py-5 border-b border-t-border relative overflow-x-auto">
          <div className="min-w-[920px]">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${heatmapWeeks.length}, minmax(0, 1fr))`,
              }}
              className="mb-2.5 h-4 items-center"
            >
              {heatmapWeeks.map((_, colIdx) => {
                const marker = monthMarkers.find((m) => m.colIndex === colIdx);
                if (!marker) return <div key={colIdx} />;
                const isSelectedMonth =
                  rangePreset === 'specific_month' &&
                  specificMonth === marker.month &&
                  specificYear === marker.year;
                const isCurrentMonth =
                  marker.month === todayParsed.getMonth() &&
                  marker.year === todayParsed.getFullYear();

                return (
                  <button
                    key={colIdx}
                    type="button"
                    title={`Filter by ${FULL_MONTHS[marker.month]} ${marker.year}`}
                    onClick={() => {
                      if (isSelectedMonth) {
                        setRangePreset('all_time');
                      } else {
                        setSpecificMonth(marker.month);
                        setSpecificYear(marker.year);
                        setRangePreset('specific_month');
                      }
                    }}
                    className={`text-[11px] font-medium text-left whitespace-nowrap cursor-pointer transition-colors ${
                      isSelectedMonth || isCurrentMonth
                        ? 'text-t-accent font-semibold'
                        : 'text-t-muted hover:text-t-primary'
                    }`}
                  >
                    {formatMonthMarkerLabel(marker.label)}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${heatmapWeeks.length}, minmax(0, 1fr))`,
                gap: '3px',
              }}
            >
              {heatmapWeeks.map((weekCol, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {weekCol.map((cell) => {
                    const stat = analytics.heatmapScores.get(cell.dateKey);
                    const isToday = cell.dateKey === todayKey;
                    const inSelectedMonth =
                      rangePreset === 'specific_month' &&
                      cell.month === specificMonth &&
                      cell.year === specificYear;

                    let bg = 'var(--t-heat-0)';
                    if (cell.inFuture) {
                      bg = 'var(--t-heat-future)';
                    } else if (stat) {
                      if (stat.scorePct >= 95) bg = 'var(--t-heat-4)';
                      else if (stat.scorePct >= 65) bg = 'var(--t-heat-3)';
                      else if (stat.scorePct >= 35) bg = 'var(--t-heat-2)';
                      else if (stat.scorePct > 0) bg = 'var(--t-heat-1)';
                    }

                    return (
                      <div
                        key={cell.dateKey}
                        onMouseEnter={() =>
                          setHoveredCell({
                            dateKey: cell.dateKey,
                            scorePct: stat?.scorePct ?? 0,
                            completed: stat?.completed ?? 0,
                            scheduled: stat?.scheduled ?? 0,
                          })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                        style={{ backgroundColor: bg }}
                        className={`aspect-square w-full min-h-[10px] rounded-[2.5px] transition-transform duration-150 hover:scale-125 ${
                          isToday
                            ? 'ring-1.5 ring-t-primary'
                            : inSelectedMonth
                            ? 'ring-1 ring-t-accent'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-3 h-4 flex items-center justify-between text-[11px] text-t-muted tabular-nums">
              <span>
                {hoveredCell ? (
                  <>
                    <strong className="text-t-primary font-medium">
                      {formatPrettyDate(hoveredCell.dateKey)}
                    </strong>{' '}
                    — {hoveredCell.scorePct}% ({hoveredCell.completed}/
                    {hoveredCell.scheduled} completed)
                  </>
                ) : (
                  'Select any month label above to inspect that month, or hover a day for its completion score.'
                )}
              </span>

              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <span
                  style={{ backgroundColor: 'var(--t-heat-0)' }}
                  className="w-2.5 h-2.5 rounded-[2px]"
                />
                <span
                  style={{ backgroundColor: 'var(--t-heat-1)' }}
                  className="w-2.5 h-2.5 rounded-[2px]"
                />
                <span
                  style={{ backgroundColor: 'var(--t-heat-2)' }}
                  className="w-2.5 h-2.5 rounded-[2px]"
                />
                <span
                  style={{ backgroundColor: 'var(--t-heat-3)' }}
                  className="w-2.5 h-2.5 rounded-[2px]"
                />
                <span
                  style={{ backgroundColor: 'var(--t-heat-4)' }}
                  className="w-2.5 h-2.5 rounded-[2px]"
                />
                <span>More</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: 4 ANALYTICS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border-b border-t-border">
          {/* Card 1: Average daily score */}
          <div className="p-6 border-b xl:border-b-0 md:border-r border-t-border flex flex-col justify-between min-h-[192px]">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-t-secondary">
                  Average daily score
                </span>
                {analytics.hasData && sparklinePoints && (
                  <svg width="92" height="24" className="overflow-visible">
                    <polyline
                      fill="none"
                      stroke="var(--t-accent)"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparklinePoints}
                    />
                  </svg>
                )}
              </div>

              <div className="text-3xl font-bold text-t-primary mt-1.5 tracking-tight tabular-nums">
                {analytics.averageDailyScorePct !== null
                  ? `${analytics.averageDailyScorePct}%`
                  : 'N/A'}
              </div>
            </div>

            <div className="mt-5">
              <div className="text-[11px] text-t-muted mb-2">Daily distribution</div>
              <div className="w-full h-2 rounded-full bg-t-track overflow-hidden flex">
                {totalPerfDays > 0 && (
                  <>
                    <div
                      style={{ width: `${nothingW}%` }}
                      className="h-full bg-t-border-strong transition-all duration-300"
                    />
                    <div
                      style={{
                        width: `${partialW}%`,
                        backgroundColor: 'var(--t-heat-2)',
                      }}
                      className="h-full transition-all duration-300"
                    />
                    <div
                      style={{ width: `${perfectW}%` }}
                      className="h-full bg-t-accent transition-all duration-300"
                    />
                  </>
                )}
              </div>

              <div className="flex items-center gap-3.5 mt-2.5 text-[11px] text-t-secondary tabular-nums">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-t-border-strong" />
                  {analytics.nothingDays} empty
                </span>
                <span className="flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: 'var(--t-heat-2)' }}
                    className="w-2 h-2 rounded-full"
                  />
                  {analytics.partialDays} partial
                </span>
                <span className="flex items-center gap-1.5 text-t-primary">
                  <span className="w-2 h-2 rounded-full bg-t-accent" />
                  {analytics.perfectDays} perfect
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Weekly rhythm */}
          <div className="p-6 border-b xl:border-b-0 xl:border-r border-t-border flex flex-col justify-between min-h-[192px]">
            <div className="text-xs font-medium text-t-secondary mb-3">
              Weekly rhythm
            </div>

            <div className="relative h-28 flex flex-col justify-end">
              <div className="absolute top-2 left-0 right-0 border-t border-dashed border-t-accent-border" />
              <div className="absolute top-1/2 left-0 right-0 border-t border-t-border-subtle" />

              <div className="grid grid-cols-7 gap-2 items-end h-[92px] border-b border-t-border px-2 relative z-10">
                {analytics.weeklyRhythm.map((day) => (
                  <div
                    key={day.dayIndex}
                    title={`${day.scorePct}% average`}
                    className="h-full flex items-end justify-center group"
                  >
                    <div
                      style={{
                        height: `${Math.max(day.scorePct > 0 ? 8 : 0, day.scorePct)}%`,
                      }}
                      className="w-3.5 rounded-t-sm bg-t-accent opacity-85 group-hover:opacity-100 transition-all duration-300"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2 text-center text-[10px] text-t-muted pt-1.5 px-2">
                {analytics.weeklyRhythm.map((day) => (
                  <span key={day.dayIndex}>{day.label}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: Missed breakdown & Ring */}
          <div className="p-6 border-b md:border-b-0 md:border-r border-t-border flex flex-col justify-between min-h-[192px]">
            <div className="text-xs font-medium text-t-secondary">
              Missed breakdown
            </div>

            <div className="flex items-center justify-between gap-4 my-auto pt-2">
              <div className="space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center gap-2 text-t-primary">
                  <span className="w-2 h-2 rounded-full bg-t-accent" />
                  <span>
                    Skipped (
                    {analytics.missedSkippedPct !== null
                      ? `${analytics.missedSkippedPct}%`
                      : 'N/A'}
                    )
                  </span>
                </div>
                <div className="flex items-center gap-2 text-t-secondary">
                  <span className="w-2 h-2 rounded-full bg-t-border-strong" />
                  <span>
                    Missed (
                    {analytics.missedFailedPct !== null
                      ? `${analytics.missedFailedPct}%`
                      : 'N/A'}
                    )
                  </span>
                </div>
              </div>

              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke={
                      analytics.missedSkippedPct === null
                        ? 'var(--t-track)'
                        : 'var(--t-border-strong)'
                    }
                    strokeWidth="7.5"
                  />
                  {analytics.missedSkippedPct !== null && skippedArc > 0 && (
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke="var(--t-accent)"
                      strokeWidth="7.5"
                      strokeLinecap="round"
                      strokeDasharray={`${skippedArc} ${circumference}`}
                    />
                  )}
                </svg>
                <span className="absolute text-[11px] font-medium text-t-secondary tabular-nums">
                  {analytics.missedSkippedPct !== null
                    ? `${analytics.missedSkippedCount + analytics.missedFailedCount}`
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Peak focus zones (Colorful Apple Liquid Glass Bars) */}
          <div className="p-6 flex flex-col justify-between min-h-[192px]">
            <div className="text-xs font-medium text-t-secondary mb-3">
              Peak focus zones
            </div>

            <div className="space-y-2.5 my-auto">
              {(
                [
                  {
                    id: 'morning',
                    label: 'Morning',
                    Icon: CloudSun,
                    trackStyle: {
                      background:
                        'linear-gradient(90deg, rgba(14, 165, 233, 0.12) 0%, rgba(14, 165, 233, 0.05) 100%)',
                      borderColor: 'rgba(56, 189, 248, 0.26)',
                    },
                    fillStyle: {
                      background:
                        'linear-gradient(90deg, rgba(2, 132, 199, 0.52) 0%, rgba(56, 189, 248, 0.34) 100%)',
                      borderRight: '1.5px solid rgba(56, 189, 248, 0.85)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 0 18px rgba(56, 189, 248, 0.22)',
                    },
                    badgeStyle: {
                      background:
                        'linear-gradient(145deg, #38BDF8 0%, #0284C7 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 2px 8px rgba(14, 165, 233, 0.38)',
                    },
                    countColor: '#38BDF8',
                  },
                  {
                    id: 'afternoon',
                    label: 'Afternoon',
                    Icon: Sun,
                    trackStyle: {
                      background:
                        'linear-gradient(90deg, rgba(245, 158, 11, 0.13) 0%, rgba(234, 88, 12, 0.05) 100%)',
                      borderColor: 'rgba(251, 191, 36, 0.28)',
                    },
                    fillStyle: {
                      background:
                        'linear-gradient(90deg, rgba(234, 88, 12, 0.52) 0%, rgba(251, 191, 36, 0.34) 100%)',
                      borderRight: '1.5px solid rgba(251, 191, 36, 0.88)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 0 18px rgba(245, 158, 11, 0.22)',
                    },
                    badgeStyle: {
                      background:
                        'linear-gradient(145deg, #FBBF24 0%, #EA580C 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 2px 8px rgba(245, 158, 11, 0.38)',
                    },
                    countColor: '#FBBF24',
                  },
                  {
                    id: 'evening',
                    label: 'Evening',
                    Icon: Moon,
                    trackStyle: {
                      background:
                        'linear-gradient(90deg, rgba(168, 85, 247, 0.13) 0%, rgba(139, 92, 246, 0.05) 100%)',
                      borderColor: 'rgba(192, 132, 252, 0.28)',
                    },
                    fillStyle: {
                      background:
                        'linear-gradient(90deg, rgba(147, 51, 234, 0.52) 0%, rgba(192, 132, 252, 0.34) 100%)',
                      borderRight: '1.5px solid rgba(192, 132, 252, 0.88)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 0 18px rgba(168, 85, 247, 0.24)',
                    },
                    badgeStyle: {
                      background:
                        'linear-gradient(145deg, #C084FC 0%, #7E22CE 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 2px 8px rgba(168, 85, 247, 0.38)',
                    },
                    countColor: '#C084FC',
                  },
                ] as const
              ).map(
                ({
                  id,
                  label,
                  Icon,
                  trackStyle,
                  fillStyle,
                  badgeStyle,
                  countColor,
                }) => {
                  const stat = analytics.focusZones[id];
                  const fillWidth =
                    analytics.hasData && stat.completed > 0
                      ? Math.max(22, stat.pct)
                      : 0;

                  return (
                    <div
                      key={id}
                      style={trackStyle}
                      className="h-10 rounded-[12px] border relative overflow-hidden flex items-center justify-between px-2.5 backdrop-blur-md transition-all duration-300"
                    >
                      {fillWidth > 0 && (
                        <div
                          style={{
                            width: `${fillWidth}%`,
                            ...fillStyle,
                          }}
                          className="absolute inset-y-0 left-0 transition-all duration-500"
                        />
                      )}

                      <div className="relative z-10 flex items-center gap-2.5 text-xs font-semibold text-t-primary">
                        <span
                          style={badgeStyle}
                          className="w-6 h-6 rounded-[8px] flex items-center justify-center text-white shrink-0"
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                        </span>
                        <span>{label}</span>
                      </div>

                      <span
                        style={
                          stat.completed > 0 ? { color: countColor } : undefined
                        }
                        className={`relative z-10 text-xs font-semibold tabular-nums pr-1 ${
                          stat.completed > 0 ? '' : 'text-t-muted'
                        }`}
                      >
                        {analytics.hasData
                          ? stat.completed > 0
                            ? stat.completed
                            : '0'
                          : '—'}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* SECTION 3: HABITS / AREAS BREAKDOWN TABLE */}
        <div>
          <div className="px-6 py-3.5 border-b border-t-border flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-t-surface border border-t-border rounded-full p-1">
              <button
                type="button"
                onClick={() => setActiveTab('habits')}
                className={`px-4 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  activeTab === 'habits'
                    ? 'bg-t-elevated text-t-primary apple-pill-active'
                    : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                Habits
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('areas')}
                className={`px-4 py-1 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer ${
                  activeTab === 'areas'
                    ? 'bg-t-elevated text-t-primary apple-pill-active'
                    : 'text-t-secondary hover:text-t-primary'
                }`}
              >
                Areas
              </button>
            </div>

            <div className="flex items-center glass-input rounded-xl px-3 py-1.5 w-56">
              <Search className="w-3.5 h-3.5 text-t-muted mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Filter table..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="bg-transparent text-xs text-t-primary placeholder:text-t-muted focus:outline-none w-full"
              />
              {tableSearch && (
                <button
                  type="button"
                  onClick={() => setTableSearch('')}
                  className="text-t-muted hover:text-t-primary cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {activeTab === 'habits' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-t-border text-[11px] text-t-muted">
                    {(
                      [
                        { key: 'name', label: 'Habit' },
                        { key: 'score', label: 'Daily score' },
                        { key: 'total', label: 'Total' },
                        { key: 'average', label: 'Average' },
                        { key: 'completion', label: 'Completion' },
                      ] as const
                    ).map((col) => (
                      <th
                        key={col.key}
                        onClick={() => toggleSort(col.key)}
                        className="px-6 py-3 font-medium border-r border-t-border-subtle cursor-pointer hover:text-t-primary transition-colors select-none"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span>{col.label}</span>
                          <ArrowUpDown className="w-3 h-3 opacity-50" />
                        </div>
                      </th>
                    ))}
                    <th className="px-6 py-3 w-32" />
                  </tr>
                </thead>

                <tbody className="tabular-nums">
                  {!analytics.hasData || sortedHabitRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-16 text-center text-xs text-t-muted"
                      >
                        No check-ins recorded in this date range yet.
                      </td>
                    </tr>
                  ) : (
                    sortedHabitRows.map((row) => {
                      const isFiltered = filterTarget === row.habit.id;
                      return (
                        <tr
                          key={row.habit.id}
                          onClick={() =>
                            setFilterTarget((prev) =>
                              prev === row.habit.id ? 'all' : row.habit.id
                            )
                          }
                          title="Click to filter dashboard by this habit"
                          className={`border-b border-t-border-subtle text-xs transition-colors cursor-pointer ${
                            isFiltered
                              ? 'bg-t-accent-soft'
                              : 'hover:bg-t-surface-hover'
                          }`}
                        >
                          <td className="px-6 py-3.5 font-medium text-t-primary flex items-center gap-3">
                            <span className="w-6 h-6 rounded-md bg-t-surface border border-t-border flex items-center justify-center text-xs">
                              {row.habit.icon}
                            </span>
                            <span>{row.habit.name}</span>
                          </td>
                          <td className="px-6 py-3.5 text-t-primary font-medium">
                            {row.dailyScorePct}%
                          </td>
                          <td className="px-6 py-3.5 text-t-secondary">
                            {row.totalValue > 0
                              ? `${row.totalValue} ${row.habit.goal_unit}`
                              : '—'}
                          </td>
                          <td className="px-6 py-3.5 text-t-secondary">
                            {row.averageValue} {row.habit.goal_unit}
                          </td>
                          <td className="px-6 py-3.5 text-t-secondary">
                            {row.completedDays}/{row.scheduledDays}{' '}
                            {row.scheduledDays === 1 ? 'day' : 'days'}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <div className="w-14 h-1.5 bg-t-track rounded-full overflow-hidden ml-auto">
                              <div
                                style={{ width: `${row.dailyScorePct}%` }}
                                className="h-full bg-t-accent rounded-full transition-all duration-300"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-t-border text-[11px] text-t-muted">
                    <th className="px-6 py-3 font-medium border-r border-t-border-subtle">
                      Area
                    </th>
                    <th className="px-6 py-3 font-medium border-r border-t-border-subtle">
                      Habits
                    </th>
                    <th className="px-6 py-3 font-medium border-r border-t-border-subtle">
                      Daily score
                    </th>
                    <th className="px-6 py-3 font-medium border-r border-t-border-subtle">
                      Completion
                    </th>
                    <th className="px-6 py-3 w-32" />
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {!analytics.hasData || sortedAreaRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-16 text-center text-xs text-t-muted"
                      >
                        No area activity recorded in this date range yet.
                      </td>
                    </tr>
                  ) : (
                    sortedAreaRows.map((row) => (
                      <tr
                        key={row.area.id}
                        className="border-b border-t-border-subtle hover:bg-t-surface-hover text-xs transition-colors"
                      >
                        <td className="px-6 py-3.5 font-medium text-t-primary flex items-center gap-2.5">
                          <span>{row.area.icon}</span>
                          <span>{row.area.name}</span>
                        </td>
                        <td className="px-6 py-3.5 text-t-secondary">
                          {row.habitCount}
                        </td>
                        <td className="px-6 py-3.5 text-t-primary font-medium">
                          {row.dailyScorePct}%
                        </td>
                        <td className="px-6 py-3.5 text-t-secondary">
                          {row.completedDays}/{row.scheduledDays}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="w-14 h-1.5 bg-t-track rounded-full overflow-hidden ml-auto">
                            <div
                              style={{ width: `${row.dailyScorePct}%` }}
                              className="h-full bg-t-accent rounded-full transition-all duration-300"
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
