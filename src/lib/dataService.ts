import {
  HabitArea,
  HabitItem,
  HabitLog,
  HabitMoodLog,
  HabitOffMode,
  HabitPreferences,
  LogStatus,
  TimeOfDay,
} from '../types/habit';
import { addDays, getCurrentTimeOfDay, getTodayKey } from './dateUtils';
import { getStoredTheme } from './themes';

const WORKSPACE_STORAGE_KEY = 'habitify_standalone_workspace_v1';
const LOCAL_USER_ID = 'local-workspace';

export interface WorkspaceSnapshot {
  areas: HabitArea[];
  habits: HabitItem[];
  logs: HabitLog[];
  offModes: HabitOffMode[];
  moodLogs: HabitMoodLog[];
  preferences: HabitPreferences;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function createStarterSnapshot(): WorkspaceSnapshot {
  const today = getTodayKey();
  const nowIso = new Date().toISOString();

  const mindfulnessAreaId = makeUuid();
  const growthAreaId = makeUuid();
  const fitnessAreaId = makeUuid();

  const areas: HabitArea[] = [
    {
      id: mindfulnessAreaId,
      user_id: LOCAL_USER_ID,
      name: 'Mindfulness',
      icon: '🧘',
      color: '#38BDF8',
      sort_order: 0,
      created_at: nowIso,
    },
    {
      id: growthAreaId,
      user_id: LOCAL_USER_ID,
      name: 'Learning',
      icon: '📚',
      color: '#0284C7',
      sort_order: 1,
      created_at: nowIso,
    },
    {
      id: fitnessAreaId,
      user_id: LOCAL_USER_ID,
      name: 'Fitness',
      icon: '🏊',
      color: '#10B981',
      sort_order: 2,
      created_at: nowIso,
    },
  ];

  const meditateId = makeUuid();
  const readBooksId = makeUuid();
  const swimmingId = makeUuid();

  const habits: HabitItem[] = [
    {
      id: meditateId,
      user_id: LOCAL_USER_ID,
      area_id: mindfulnessAreaId,
      name: 'Meditate',
      description: '10 minutes of calm breathing and mindfulness',
      icon: '🧘',
      color: '#38BDF8',
      habit_type: 'good',
      goal_value: 1,
      goal_unit: 'times',
      goal_period: 'day',
      frequency_type: 'daily',
      frequency_days: [0, 1, 2, 3, 4, 5, 6],
      frequency_count: 7,
      time_of_day: ['morning'],
      reminder_time: '07:30',
      checklist: [],
      start_date: addDays(today, -12),
      end_date: null,
      is_archived: false,
      sort_order: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: readBooksId,
      user_id: LOCAL_USER_ID,
      area_id: growthAreaId,
      name: 'Read Books',
      description: 'Read non-fiction or deep focus chapter daily',
      icon: '💡',
      color: '#38BDF8',
      habit_type: 'good',
      goal_value: 1,
      goal_unit: 'times',
      goal_period: 'day',
      frequency_type: 'daily',
      frequency_days: [0, 1, 2, 3, 4, 5, 6],
      frequency_count: 7,
      time_of_day: ['afternoon'],
      reminder_time: '14:00',
      checklist: [],
      start_date: addDays(today, -12),
      end_date: null,
      is_archived: false,
      sort_order: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: swimmingId,
      user_id: LOCAL_USER_ID,
      area_id: fitnessAreaId,
      name: 'Swimming',
      description: 'Evening pool laps',
      icon: '🏊',
      color: '#38BDF8',
      habit_type: 'good',
      goal_value: 1,
      goal_unit: 'times',
      goal_period: 'day',
      frequency_type: 'daily',
      frequency_days: [0, 1, 2, 3, 4, 5, 6],
      frequency_count: 7,
      time_of_day: ['evening'],
      reminder_time: '18:30',
      checklist: [],
      start_date: addDays(today, -10),
      end_date: null,
      is_archived: false,
      sort_order: 2,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const logs: HabitLog[] = [];
  for (let offset = -10; offset <= 0; offset++) {
    const dKey = addDays(today, offset);
    if (offset === 0) {
      logs.push({
        id: makeUuid(),
        user_id: LOCAL_USER_ID,
        habit_id: readBooksId,
        log_date: dKey,
        status: 'completed',
        value: 1,
        note: 'Finished chapter 1',
        checklist_state: [],
        logged_time_of_day: 'afternoon',
        logged_at: nowIso,
      });
      continue;
    }

    [
      { id: meditateId, tod: 'morning' as TimeOfDay },
      { id: readBooksId, tod: 'afternoon' as TimeOfDay },
      { id: swimmingId, tod: 'evening' as TimeOfDay },
    ].forEach((item, idx) => {
      const st: LogStatus =
        (offset + idx) % 6 === 0
          ? 'failed'
          : (offset + idx) % 5 === 0
          ? 'skipped'
          : 'completed';
      logs.push({
        id: makeUuid(),
        user_id: LOCAL_USER_ID,
        habit_id: item.id,
        log_date: dKey,
        status: st,
        value: st === 'completed' ? 1 : 0,
        note: null,
        checklist_state: [],
        logged_time_of_day: item.tod,
        logged_at: nowIso,
      });
    });
  }

  return {
    areas,
    habits,
    logs,
    offModes: [],
    moodLogs: [],
    preferences: {
      user_id: LOCAL_USER_ID,
      display_name: 'My Workspace',
      week_starts_on: 1,
      morning_start: '05:00',
      afternoon_start: '12:00',
      evening_start: '17:00',
      sound_enabled: true,
      theme: getStoredTheme(),
    },
  };
}

export function readSnapshot(): WorkspaceSnapshot {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as WorkspaceSnapshot;
  } catch {
    // fall back to starter snapshot
  }
  const fresh = createStarterSnapshot();
  writeSnapshot(fresh);
  return fresh;
}

export function writeSnapshot(snap: WorkspaceSnapshot): void {
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(snap));
}

export function resetToStarterData(): WorkspaceSnapshot {
  const fresh = createStarterSnapshot();
  writeSnapshot(fresh);
  return fresh;
}

export function clearAllData(): WorkspaceSnapshot {
  const current = readSnapshot();
  const clean: WorkspaceSnapshot = {
    areas: [],
    habits: [],
    logs: [],
    offModes: [],
    moodLogs: [],
    preferences: current.preferences,
  };
  writeSnapshot(clean);
  return clean;
}

export async function upsertHabitLog(params: {
  habit: HabitItem;
  logDate: string;
  status: LogStatus | null;
  value?: number;
  note?: string | null;
  checklistState?: string[];
  loggedTimeOfDay?: TimeOfDay | null;
}): Promise<HabitLog | null> {
  const { habit, logDate, status, value, note, checklistState, loggedTimeOfDay } =
    params;

  const snap = readSnapshot();
  const existingIdx = snap.logs.findIndex(
    (l) => l.habit_id === habit.id && l.log_date === logDate
  );

  if (status === null) {
    if (existingIdx >= 0) snap.logs.splice(existingIdx, 1);
    writeSnapshot(snap);
    return null;
  }

  const existing = existingIdx >= 0 ? snap.logs[existingIdx] : undefined;
  const nextValue =
    value !== undefined
      ? value
      : status === 'completed'
      ? Number(habit.goal_value)
      : 0;

  const record: HabitLog = {
    id: existing?.id || makeUuid(),
    user_id: LOCAL_USER_ID,
    habit_id: habit.id,
    log_date: logDate,
    status,
    value: nextValue,
    note: note !== undefined ? note : existing?.note || null,
    checklist_state: checklistState ?? existing?.checklist_state ?? [],
    logged_time_of_day:
      loggedTimeOfDay !== undefined
        ? loggedTimeOfDay
        : existing?.logged_time_of_day ||
          habit.time_of_day[0] ||
          getCurrentTimeOfDay(),
    logged_at: new Date().toISOString(),
  };

  if (existingIdx >= 0) snap.logs[existingIdx] = record;
  else snap.logs.push(record);
  writeSnapshot(snap);
  return record;
}

export async function saveHabitItem(params: {
  habitId?: string;
  input: Omit<HabitItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>;
}): Promise<HabitItem> {
  const { habitId, input } = params;
  const nowIso = new Date().toISOString();
  const snap = readSnapshot();

  if (habitId) {
    const idx = snap.habits.findIndex((h) => h.id === habitId);
    if (idx >= 0) {
      snap.habits[idx] = {
        ...snap.habits[idx],
        ...input,
        updated_at: nowIso,
      };
      writeSnapshot(snap);
      return snap.habits[idx];
    }
  }

  const created: HabitItem = {
    id: makeUuid(),
    user_id: LOCAL_USER_ID,
    ...input,
    created_at: nowIso,
    updated_at: nowIso,
  };
  snap.habits.push(created);
  writeSnapshot(snap);
  return created;
}

export async function deleteHabitItem(habitId: string): Promise<void> {
  const snap = readSnapshot();
  snap.habits = snap.habits.filter((h) => h.id !== habitId);
  snap.logs = snap.logs.filter((l) => l.habit_id !== habitId);
  writeSnapshot(snap);
}

export async function saveArea(params: {
  areaId?: string;
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
}): Promise<HabitArea> {
  const { areaId, name, icon, color, sortOrder } = params;
  const snap = readSnapshot();

  if (areaId) {
    const idx = snap.areas.findIndex((a) => a.id === areaId);
    if (idx >= 0) {
      snap.areas[idx] = { ...snap.areas[idx], name, icon, color };
      writeSnapshot(snap);
      return snap.areas[idx];
    }
  }

  const created: HabitArea = {
    id: makeUuid(),
    user_id: LOCAL_USER_ID,
    name,
    icon,
    color,
    sort_order: sortOrder,
    created_at: new Date().toISOString(),
  };
  snap.areas.push(created);
  writeSnapshot(snap);
  return created;
}

export async function deleteArea(areaId: string): Promise<void> {
  const snap = readSnapshot();
  snap.areas = snap.areas.filter((a) => a.id !== areaId);
  snap.habits = snap.habits.map((h) =>
    h.area_id === areaId ? { ...h, area_id: null } : h
  );
  writeSnapshot(snap);
}

export async function createOffMode(params: {
  title: string;
  startDate: string;
  endDate: string;
}): Promise<HabitOffMode> {
  const snap = readSnapshot();
  const created: HabitOffMode = {
    id: makeUuid(),
    user_id: LOCAL_USER_ID,
    title: params.title,
    start_date: params.startDate,
    end_date: params.endDate,
    created_at: new Date().toISOString(),
  };
  snap.offModes.unshift(created);
  writeSnapshot(snap);
  return created;
}

export async function removeOffMode(id: string): Promise<void> {
  const snap = readSnapshot();
  snap.offModes = snap.offModes.filter((o) => o.id !== id);
  writeSnapshot(snap);
}

export async function addMoodEntry(params: {
  logDate: string;
  moodScore: number;
  tags: string[];
  note: string | null;
}): Promise<HabitMoodLog> {
  const snap = readSnapshot();
  const created: HabitMoodLog = {
    id: makeUuid(),
    user_id: LOCAL_USER_ID,
    log_date: params.logDate,
    mood_score: params.moodScore,
    tags: params.tags,
    note: params.note,
    logged_at: new Date().toISOString(),
  };
  snap.moodLogs.unshift(created);
  writeSnapshot(snap);
  return created;
}

export async function saveUserPreferences(
  prefs: HabitPreferences
): Promise<HabitPreferences> {
  const snap = readSnapshot();
  snap.preferences = prefs;
  writeSnapshot(snap);
  return prefs;
}
