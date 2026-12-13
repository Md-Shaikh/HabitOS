import {
  HabitArea,
  HabitItem,
  HabitLog,
  HabitOffMode,
  TimeOfDay,
} from '../types/habit';
import {
  addDays,
  getDateRange,
  isDateInOffMode,
  isHabitScheduledOnDate,
  parseDateKey,
} from './dateUtils';

/** Score of a single log relative to habit goal (0 .. 1) */
export function getLogScore(habit: HabitItem, log: HabitLog | undefined): number {
  if (!log) return 0;
  if (log.status === 'completed') return 1;
  if (log.status === 'partial') {
    const goal = Number(habit.goal_value) || 1;
    return Math.min(1, Math.max(0, Number(log.value || 0) / goal));
  }
  return 0;
}

/**
 * Computes current streak (🔥) and best streak for a habit up to referenceDateKey.
 * - Completed day: +1 to streak
 * - Skipped day, Off-Mode day, or unscheduled day: preserves streak without resetting
 * - Failed day or past unlogged scheduled day (before today): resets streak to 0
 * - Today unlogged: doesn't break yesterday's streak yet!
 */
export function computeHabitStreak(
  habit: HabitItem,
  logsByDate: Map<string, HabitLog>,
  offModes: HabitOffMode[],
  todayKey: string
): { currentStreak: number; bestStreak: number } {
  if (todayKey < habit.start_date) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const endKey = habit.end_date && habit.end_date < todayKey ? habit.end_date : todayKey;
  const allDays = getDateRange(habit.start_date, endKey);

  let running = 0;
  let best = 0;

  for (const day of allDays) {
    const log = logsByDate.get(day);
    if (log?.status === 'completed') {
      running += 1;
      if (running > best) best = running;
      continue;
    }

    if (log?.status === 'skipped' || isDateInOffMode(day, offModes)) {
      continue;
    }

    if (!isHabitScheduledOnDate(habit, day)) {
      continue;
    }

    if (day === todayKey && !log) {
      // Today is still in progress unless explicitly marked failed/partial
      continue;
    }

    // Failed, partial (<100%), or missed past scheduled day resets streak
    running = 0;
  }

  return { currentStreak: running, bestStreak: best };
}

export interface HabitBreakdownRow {
  habit: HabitItem;
  dailyScorePct: number;
  totalValue: number;
  averageValue: number;
  completedDays: number;
  scheduledDays: number;
}

export interface AreaBreakdownRow {
  area: HabitArea | { id: 'unassigned'; name: string; color: string; icon: string };
  habitCount: number;
  dailyScorePct: number;
  completedDays: number;
  scheduledDays: number;
}

export interface DashboardAnalytics {
  hasData: boolean;
  averageDailyScorePct: number | null;
  nothingDays: number;
  partialDays: number;
  perfectDays: number;
  dailyTrend: { date: string; scorePct: number }[];
  weeklyRhythm: { label: string; dayIndex: number; scorePct: number }[]; // Mon..Sun
  missedSkippedCount: number;
  missedFailedCount: number;
  missedSkippedPct: number | null;
  missedFailedPct: number | null;
  focusZones: Record<TimeOfDay, { completed: number; total: number; pct: number }>;
  habitRows: HabitBreakdownRow[];
  areaRows: AreaBreakdownRow[];
  heatmapScores: Map<string, { scorePct: number; completed: number; scheduled: number }>;
}

export function computeDashboardAnalytics(params: {
  habits: HabitItem[];
  areas: HabitArea[];
  logs: HabitLog[];
  offModes: HabitOffMode[];
  startDateKey: string;
  endDateKey: string;
  todayKey: string;
  filterHabitId: string | 'all' | `area:${string}`;
  heatmapStartKey: string;
  heatmapEndKey: string;
}): DashboardAnalytics {
  const {
    habits,
    areas,
    logs,
    offModes,
    startDateKey,
    endDateKey,
    todayKey,
    filterHabitId,
    heatmapStartKey,
    heatmapEndKey,
  } = params;

  const activeHabits = habits.filter((h) => {
    if (h.is_archived) return false;
    if (filterHabitId === 'all') return true;
    if (filterHabitId.startsWith('area:')) {
      const targetArea = filterHabitId.slice(5);
      return h.area_id === targetArea;
    }
    return h.id === filterHabitId;
  });

  // Index logs by habitId -> dateKey -> log
  const logLookup = new Map<string, Map<string, HabitLog>>();
  for (const log of logs) {
    let byDate = logLookup.get(log.habit_id);
    if (!byDate) {
      byDate = new Map();
      logLookup.set(log.habit_id, byDate);
    }
    byDate.set(log.log_date, log);
  }

  // 1. Heatmap scores across the full heatmap window (up to ~18 months like Habitify)
  const heatmapScores = new Map<
    string,
    { scorePct: number; completed: number; scheduled: number }
  >();
  const heatmapDays = getDateRange(heatmapStartKey, heatmapEndKey);
  for (const day of heatmapDays) {
    if (day > todayKey) continue;
    let dayScheduled = 0;
    let dayScoreSum = 0;
    let dayCompleted = 0;
    for (const h of activeHabits) {
      const log = logLookup.get(h.id)?.get(day);
      const scheduled = isHabitScheduledOnDate(h, day);
      if (!scheduled && !log) continue;
      if (log?.status === 'skipped' || (!log && isDateInOffMode(day, offModes))) continue;
      dayScheduled += 1;
      const sc = getLogScore(h, log);
      dayScoreSum += sc;
      if (sc >= 1) dayCompleted += 1;
    }
    if (dayScheduled > 0) {
      heatmapScores.set(day, {
        scorePct: Math.round((dayScoreSum / dayScheduled) * 1000) / 10,
        completed: dayCompleted,
        scheduled: dayScheduled,
      });
    }
  }

  // 2. Period analytics within [startDateKey .. effectiveEndKey]
  const effectiveEnd = endDateKey > todayKey ? todayKey : endDateKey;
  const periodDays =
    startDateKey <= effectiveEnd ? getDateRange(startDateKey, effectiveEnd) : [];

  let nothingDays = 0;
  let partialDays = 0;
  let perfectDays = 0;
  const dailyTrend: { date: string; scorePct: number }[] = [];

  // Weekday accumulators: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 0=Sun
  const weekdayOrder = [
    { label: 'M', dow: 1 },
    { label: 'T', dow: 2 },
    { label: 'W', dow: 3 },
    { label: 'T', dow: 4 },
    { label: 'F', dow: 5 },
    { label: 'S', dow: 6 },
    { label: 'S', dow: 0 },
  ];
  const weekdaySums = new Map<number, { sum: number; count: number }>();
  for (const w of weekdayOrder) weekdaySums.set(w.dow, { sum: 0, count: 0 });

  let missedSkippedCount = 0;
  let missedFailedCount = 0;

  const focusCounts: Record<TimeOfDay, { completed: number; total: number }> = {
    morning: { completed: 0, total: 0 },
    afternoon: { completed: 0, total: 0 },
    evening: { completed: 0, total: 0 },
  };

  let anyActivityOrLogInPeriod = false;

  // Check if there are any logs at all in the period for selected habits
  const activeIds = new Set(activeHabits.map((h) => h.id));
  const periodLogsCount = logs.filter(
    (l) =>
      activeIds.has(l.habit_id) &&
      l.log_date >= startDateKey &&
      l.log_date <= endDateKey
  ).length;

  for (const day of periodDays) {
    let dayScheduled = 0;
    let dayScoreSum = 0;

    for (const h of activeHabits) {
      const log = logLookup.get(h.id)?.get(day);
      const scheduled = isHabitScheduledOnDate(h, day);

      if (log?.status === 'skipped') {
        missedSkippedCount += 1;
        anyActivityOrLogInPeriod = true;
        continue;
      }

      if (!scheduled && !log) continue;
      if (!log && isDateInOffMode(day, offModes)) continue;

      // If today has zero logs across the day and day === todayKey & no log for this habit:
      // still count scheduled habits if there is at least one log on this day or day < todayKey
      if (day === todayKey && !log && periodLogsCount === 0) {
        continue;
      }

      dayScheduled += 1;
      anyActivityOrLogInPeriod = true;
      const sc = getLogScore(h, log);
      dayScoreSum += sc;

      if (log?.status === 'failed' || (!log && day < todayKey)) {
        missedFailedCount += 1;
      }

      // Peak focus zone attribution
      const zone: TimeOfDay =
        log?.logged_time_of_day || h.time_of_day?.[0] || 'morning';
      focusCounts[zone].total += 1;
      if (sc >= 1) {
        focusCounts[zone].completed += 1;
      } else if (sc > 0) {
        focusCounts[zone].completed += sc;
      }
    }

    if (dayScheduled > 0) {
      const pct = (dayScoreSum / dayScheduled) * 100;
      dailyTrend.push({ date: day, scorePct: Math.round(pct * 10) / 10 });

      if (pct >= 99.9) perfectDays += 1;
      else if (pct > 0) partialDays += 1;
      else nothingDays += 1;

      const dow = parseDateKey(day).getDay();
      const entry = weekdaySums.get(dow)!;
      entry.sum += pct;
      entry.count += 1;
    }
  }

  // Per-habit breakdown rows
  const habitRows: HabitBreakdownRow[] = [];
  for (const h of activeHabits) {
    let scheduledDays = 0;
    let completedDays = 0;
    let scoreSum = 0;
    let totalValue = 0;
    let loggedDaysCount = 0;

    for (const day of periodDays) {
      const log = logLookup.get(h.id)?.get(day);
      const scheduled = isHabitScheduledOnDate(h, day);
      if (log?.status === 'skipped') continue;
      if (!scheduled && !log) continue;
      if (!log && isDateInOffMode(day, offModes)) continue;
      if (day === todayKey && !log && periodLogsCount === 0) continue;

      scheduledDays += 1;
      const sc = getLogScore(h, log);
      scoreSum += sc;
      if (sc >= 1) completedDays += 1;
      if (log && (log.status === 'completed' || log.status === 'partial')) {
        const val =
          log.value > 0 ? Number(log.value) : log.status === 'completed' ? Number(h.goal_value) : 0;
        totalValue += val;
        loggedDaysCount += 1;
      }
    }

    if (scheduledDays > 0 || periodLogsCount > 0) {
      const dailyScorePct =
        scheduledDays > 0 ? Math.round((scoreSum / scheduledDays) * 1000) / 10 : 0;
      const averageValue =
        scheduledDays > 0
          ? Math.round((totalValue / scheduledDays) * 10) / 10
          : loggedDaysCount > 0
          ? Math.round((totalValue / loggedDaysCount) * 10) / 10
          : 0;

      habitRows.push({
        habit: h,
        dailyScorePct,
        totalValue: Math.round(totalValue * 10) / 10,
        averageValue,
        completedDays,
        scheduledDays,
      });
    }
  }

  // Per-area breakdown rows
  const areaRows: AreaBreakdownRow[] = [];
  const areaMap = new Map<string, HabitArea>();
  for (const a of areas) areaMap.set(a.id, a);

  const groupedByArea = new Map<string, HabitBreakdownRow[]>();
  for (const row of habitRows) {
    const key = row.habit.area_id || 'unassigned';
    const arr = groupedByArea.get(key) || [];
    arr.push(row);
    groupedByArea.set(key, arr);
  }

  for (const [key, rows] of groupedByArea.entries()) {
    const areaObj =
      key === 'unassigned'
        ? { id: 'unassigned' as const, name: 'General / No Area', color: '#64748b', icon: '📌' }
        : areaMap.get(key) || {
            id: 'unassigned' as const,
            name: 'General',
            color: '#64748b',
            icon: '📌',
          };
    const avgScore =
      rows.length > 0
        ? Math.round(
            (rows.reduce((acc, r) => acc + r.dailyScorePct, 0) / rows.length) * 10
          ) / 10
        : 0;
    areaRows.push({
      area: areaObj,
      habitCount: rows.length,
      dailyScorePct: avgScore,
      completedDays: rows.reduce((a, r) => a + r.completedDays, 0),
      scheduledDays: rows.reduce((a, r) => a + r.scheduledDays, 0),
    });
  }

  const hasData = anyActivityOrLogInPeriod && dailyTrend.length > 0;
  const averageDailyScorePct = hasData
    ? Math.round(
        (dailyTrend.reduce((acc, d) => acc + d.scorePct, 0) / dailyTrend.length) * 10
      ) / 10
    : null;

  const totalMissed = missedSkippedCount + missedFailedCount;
  const missedSkippedPct =
    totalMissed > 0 ? Math.round((missedSkippedCount / totalMissed) * 1000) / 10 : null;
  const missedFailedPct =
    totalMissed > 0 ? Math.round((missedFailedCount / totalMissed) * 1000) / 10 : null;

  const maxFocusCompletions = Math.max(
    1,
    focusCounts.morning.completed,
    focusCounts.afternoon.completed,
    focusCounts.evening.completed
  );

  const focusZones: DashboardAnalytics['focusZones'] = {
    morning: {
      completed: Math.round(focusCounts.morning.completed * 10) / 10,
      total: focusCounts.morning.total,
      pct:
        focusCounts.morning.completed > 0
          ? Math.round((focusCounts.morning.completed / maxFocusCompletions) * 100)
          : 0,
    },
    afternoon: {
      completed: Math.round(focusCounts.afternoon.completed * 10) / 10,
      total: focusCounts.afternoon.total,
      pct:
        focusCounts.afternoon.completed > 0
          ? Math.round((focusCounts.afternoon.completed / maxFocusCompletions) * 100)
          : 0,
    },
    evening: {
      completed: Math.round(focusCounts.evening.completed * 10) / 10,
      total: focusCounts.evening.total,
      pct:
        focusCounts.evening.completed > 0
          ? Math.round((focusCounts.evening.completed / maxFocusCompletions) * 100)
          : 0,
    },
  };

  const weeklyRhythm = weekdayOrder.map((w, idx) => {
    const entry = weekdaySums.get(w.dow)!;
    return {
      label: w.label,
      dayIndex: idx,
      scorePct: entry.count > 0 ? Math.round((entry.sum / entry.count) * 10) / 10 : 0,
    };
  });

  return {
    hasData,
    averageDailyScorePct,
    nothingDays,
    partialDays,
    perfectDays,
    dailyTrend,
    weeklyRhythm,
    missedSkippedCount,
    missedFailedCount,
    missedSkippedPct,
    missedFailedPct,
    focusZones,
    habitRows,
    areaRows,
    heatmapScores,
  };
}

export function buildHeatmapWeeks(todayKey: string, numWeeks = 53): {
  weeks: { dateKey: string; inFuture: boolean; month: number; year: number }[][];
  monthMarkers: { colIndex: number; label: string; year: number; month: number }[];
} {
  // Align end of heatmap to Sunday of current week (Mon..Sun rows, 7 rows like Habitify)
  const todayDate = parseDateKey(todayKey);
  const dow = todayDate.getDay(); // 0=Sun..6=Sat
  const daysUntilSunday = dow === 0 ? 0 : 7 - dow;
  const endSundayKey = addDays(todayKey, daysUntilSunday);
  const totalDays = numWeeks * 7;
  const startMondayKey = addDays(endSundayKey, -(totalDays - 1));

  const allDays = getDateRange(startMondayKey, endSundayKey);
  const weeks: { dateKey: string; inFuture: boolean; month: number; year: number }[][] = [];
  const monthMarkers: { colIndex: number; label: string; year: number; month: number }[] = [];

  const shortMonths = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ];

  let lastSeenMonth = -1;
  for (let w = 0; w < numWeeks; w++) {
    const col: { dateKey: string; inFuture: boolean; month: number; year: number }[] = [];
    for (let r = 0; r < 7; r++) {
      const dk = allDays[w * 7 + r];
      const d = parseDateKey(dk);
      col.push({
        dateKey: dk,
        inFuture: dk > todayKey,
        month: d.getMonth(),
        year: d.getFullYear(),
      });
    }
    weeks.push(col);

    // Check if a 1st of month appears in this week (or first week)
    const firstOfMonthCell = col.find((c) => parseDateKey(c.dateKey).getDate() === 1);
    const refCell = firstOfMonthCell || (w === 0 ? col[0] : null);
    if (refCell && refCell.month !== lastSeenMonth) {
      lastSeenMonth = refCell.month;
      const label =
        refCell.month === 0 ? String(refCell.year) : shortMonths[refCell.month];
      if (monthMarkers.length === 0 || w - monthMarkers[monthMarkers.length - 1].colIndex >= 3) {
        monthMarkers.push({
          colIndex: w,
          label,
          year: refCell.year,
          month: refCell.month,
        });
      }
    }
  }

  return { weeks, monthMarkers };
}
