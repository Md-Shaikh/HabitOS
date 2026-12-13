export type TimeOfDay = 'morning' | 'afternoon' | 'evening';
export type LogStatus = 'completed' | 'partial' | 'skipped' | 'failed';
export type HabitType = 'good' | 'bad';
export type FrequencyType = 'daily' | 'specific_days' | 'times_per_week';
export type GoalPeriod = 'day' | 'week' | 'month';

export interface ChecklistItem {
  id: string;
  title: string;
}

export interface HabitArea {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface HabitItem {
  id: string;
  user_id: string;
  area_id: string | null;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  habit_type: HabitType;
  goal_value: number;
  goal_unit: string;
  goal_period: GoalPeriod;
  frequency_type: FrequencyType;
  frequency_days: number[]; // 0 = Sun .. 6 = Sat
  frequency_count: number;
  time_of_day: TimeOfDay[];
  reminder_time: string | null;
  checklist: ChecklistItem[];
  start_date: string; // YYYY-MM-DD
  end_date: string | null;
  is_archived: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  user_id: string;
  habit_id: string;
  log_date: string; // YYYY-MM-DD
  status: LogStatus;
  value: number;
  note: string | null;
  checklist_state: string[]; // checked checklist item IDs
  logged_time_of_day: TimeOfDay | null;
  logged_at: string;
}

export interface HabitOffMode {
  id: string;
  user_id: string;
  title: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface HabitMoodLog {
  id: string;
  user_id: string;
  log_date: string;
  mood_score: number; // 1..5
  tags: string[];
  note: string | null;
  logged_at: string;
}

export type ThemeId =
  | 'obsidian-glass'
  | 'white-glass'
  | 'spatial-glass'
  | 'minimal-dark'
  | 'minimal-light';

export interface HabitPreferences {
  user_id: string;
  display_name: string | null;
  week_starts_on: 0 | 1;
  morning_start: string;
  afternoon_start: string;
  evening_start: string;
  sound_enabled: boolean;
  theme?: ThemeId;
}

export type ActiveNav =
  | { kind: 'all' }
  | { kind: 'progress' }
  | { kind: 'time_of_day'; value: TimeOfDay }
  | { kind: 'area'; areaId: string }
  | { kind: 'manage_habits' }
  | { kind: 'off_mode' }
  | { kind: 'mood_journal' }
  | { kind: 'settings' };

export type DateRangePreset =
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month'
  | 'specific_month'
  | 'this_year'
  | 'last_year'
  | 'all_time'
  | 'custom';
