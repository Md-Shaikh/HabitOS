import { HabitItem, HabitOffMode, TimeOfDay } from '../types/habit';

/** Format a local Date object into YYYY-MM-DD without UTC drift */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD into a local midnight Date */
export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

/** Returns array of YYYY-MM-DD from startKey through endKey inclusive */
export function getDateRange(startKey: string, endKey: string): string[] {
  if (startKey > endKey) return [];
  const result: string[] = [];
  let cursor = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  while (cursor <= end) {
    result.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

/** Returns N consecutive days ending on endDateKey */
export function getTrailingDays(endDateKey: string, count: number): string[] {
  const start = addDays(endDateKey, -(count - 1));
  return getDateRange(start, endDateKey);
}

/** Returns all days of a specific year & 0-indexed month */
export function getMonthDays(year: number, monthIndex: number): string[] {
  const first = new Date(year, monthIndex, 1);
  const last = new Date(year, monthIndex + 1, 0);
  return getDateRange(toDateKey(first), toDateKey(last));
}

export function getStartOfWeek(dateKey: string, weekStartsOn: 0 | 1 = 1): string {
  const d = parseDateKey(dateKey);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (day < weekStartsOn ? 7 : 0) + day - weekStartsOn;
  d.setDate(d.getDate() - diff);
  return toDateKey(d);
}

export function getEndOfWeek(dateKey: string, weekStartsOn: 0 | 1 = 1): string {
  return addDays(getStartOfWeek(dateKey, weekStartsOn), 6);
}

const SHORT_DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const SHORT_MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];
const FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatGridColumnHeader(dateKey: string, todayKey: string): {
  label: string;
  isToday: boolean;
} {
  if (dateKey === todayKey) {
    return { label: 'Today', isToday: true };
  }
  const d = parseDateKey(dateKey);
  return {
    label: `${SHORT_DAY_LETTERS[d.getDay()]} ${d.getDate()}`,
    isToday: false,
  };
}

export function formatPrettyDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${FULL_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${FULL_MONTHS[monthIndex]} ${year}`;
}

export function getShortMonthName(monthIndex: number): string {
  return SHORT_MONTHS[monthIndex];
}

export function getCurrentTimeOfDay(
  morningStart = '05:00',
  afternoonStart = '12:00',
  eveningStart = '17:00'
): TimeOfDay {
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  if (hhmm >= eveningStart || hhmm < morningStart) return 'evening';
  if (hhmm >= afternoonStart) return 'afternoon';
  return 'morning';
}

/** Checks whether a habit is active & scheduled on a given YYYY-MM-DD */
export function isHabitScheduledOnDate(habit: HabitItem, dateKey: string): boolean {
  if (dateKey < habit.start_date) return false;
  if (habit.end_date && dateKey > habit.end_date) return false;
  if (habit.frequency_type === 'specific_days') {
    const dow = parseDateKey(dateKey).getDay();
    return habit.frequency_days.includes(dow);
  }
  return true;
}

export function isDateInOffMode(dateKey: string, offModes: HabitOffMode[]): boolean {
  return offModes.some((om) => dateKey >= om.start_date && dateKey <= om.end_date);
}
