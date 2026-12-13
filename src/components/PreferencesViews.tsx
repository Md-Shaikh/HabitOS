import React, { useRef, useState } from 'react';
import {
  HabitArea,
  HabitItem,
  HabitLog,
  HabitMoodLog,
  HabitOffMode,
  HabitPreferences,
  ThemeId,
} from '../types/habit';
import { addDays, formatPrettyDate } from '../lib/dateUtils';
import { THEMES } from '../lib/themes';
import { WorkspaceSnapshot } from '../lib/dataService';
import {
  Archive,
  ArchiveRestore,
  Check,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smile,
  Trash2,
  Umbrella,
  Upload,
} from 'lucide-react';

/* 1. MANAGE HABITS VIEW */
export const ManageHabitsView: React.FC<{
  habits: HabitItem[];
  areas: HabitArea[];
  onOpenNewHabit: () => void;
  onEditHabit: (h: HabitItem) => void;
  onToggleArchive: (h: HabitItem) => Promise<void>;
  onEditArea: (a: HabitArea) => void;
  onOpenNewArea: () => void;
}> = ({
  habits,
  areas,
  onOpenNewHabit,
  onEditHabit,
  onToggleArchive,
  onEditArea,
  onOpenNewArea,
}) => {
  const [tab, setTab] = useState<'active' | 'archived' | 'areas'>('active');

  const list = habits.filter((h) =>
    tab === 'archived' ? h.is_archived : !h.is_archived
  );

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 relative z-10">
      <div className="max-w-3xl mx-auto glass-panel rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-base font-semibold text-t-primary tracking-tight">
              Habits & areas
            </h1>
            <p className="text-xs text-t-secondary mt-0.5">
              Edit schedules, archive completed goals, or organize life areas.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenNewArea}
              className="px-3.5 py-2 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-primary transition-colors cursor-pointer"
            >
              New area
            </button>
            <button
              type="button"
              onClick={onOpenNewHabit}
              className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold flex items-center gap-1.5 accent-glow transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New habit
            </button>
          </div>
        </div>

        <div className="inline-flex bg-t-surface border border-t-border rounded-full p-1 mb-5">
          {(['active', 'archived', 'areas'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-1 rounded-full text-xs font-medium capitalize transition-all cursor-pointer ${
                tab === t
                  ? 'bg-t-elevated text-t-primary apple-pill-active'
                  : 'text-t-secondary hover:text-t-primary'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'areas' ? (
          <div className="space-y-2">
            {areas.length === 0 ? (
              <p className="text-xs text-t-muted py-8 text-center">
                No custom areas yet. Create an area to group related habits.
              </p>
            ) : (
              areas.map((area) => (
                <div
                  key={area.id}
                  className="flex items-center justify-between glass-subtle hover:border-t-border-strong transition-colors rounded-xl px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{area.icon}</span>
                    <span className="text-sm font-medium text-t-primary">
                      {area.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditArea(area)}
                    className="px-3 py-1.5 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-t-secondary" /> Edit
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {list.length === 0 ? (
              <p className="text-xs text-t-muted py-8 text-center">
                No {tab} habits yet.
              </p>
            ) : (
              list.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between glass-subtle hover:border-t-border-strong transition-colors rounded-xl px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-t-surface border border-t-border flex items-center justify-center text-base">
                      {h.icon}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-t-primary">
                        {h.name}
                      </div>
                      <div className="text-[11px] text-t-secondary tabular-nums">
                        {h.goal_value} {h.goal_unit}/day · Started {h.start_date}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditHabit(h)}
                      className="px-3 py-1.5 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-t-secondary" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(h)}
                      className="px-3 py-1.5 rounded-lg bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs text-t-secondary hover:text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {h.is_archived ? (
                        <>
                          <ArchiveRestore className="w-3.5 h-3.5 text-t-accent" />{' '}
                          Restore
                        </>
                      ) : (
                        <>
                          <Archive className="w-3.5 h-3.5" /> Archive
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* 2. OFF MODE */
export const OffModeView: React.FC<{
  offModes: HabitOffMode[];
  todayKey: string;
  onCreate: (title: string, startDate: string, endDate: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}> = ({ offModes, todayKey, onCreate, onDelete }) => {
  const [title, setTitle] = useState('Vacation / Rest');
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState(addDays(todayKey, 3));
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) return;
    setSaving(true);
    try {
      await onCreate(title.trim() || 'Off mode', startDate, endDate);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 relative z-10">
      <div className="max-w-2xl mx-auto glass-panel rounded-[24px] p-6 space-y-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-t-accent-soft border border-t-accent-border text-t-accent flex items-center justify-center shrink-0">
            <Umbrella className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-t-primary tracking-tight">
              Off mode
            </h1>
            <p className="text-xs text-t-secondary mt-0.5 leading-relaxed">
              Schedule rest or travel days so unlogged habits protect your active
              streaks and stay excluded from daily score penalties.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAdd}
          className="glass-subtle rounded-xl p-4 space-y-3.5"
        >
          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Label
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                Start date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-t-secondary mb-1.5">
                End date
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2 text-xs tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold flex items-center gap-1.5 accent-glow transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {saving ? 'Saving...' : 'Schedule off mode'}
          </button>
        </form>

        <div className="space-y-2">
          <h3 className="text-xs font-medium text-t-muted">Scheduled periods</h3>
          {offModes.length === 0 ? (
            <p className="text-xs text-t-muted py-4">
              No off-mode periods scheduled.
            </p>
          ) : (
            offModes.map((om) => (
              <div
                key={om.id}
                className="flex items-center justify-between glass-subtle rounded-xl px-4 py-3"
              >
                <div>
                  <div className="text-xs font-semibold text-t-primary">
                    {om.title}
                  </div>
                  <div className="text-[11px] text-t-secondary tabular-nums mt-0.5">
                    {formatPrettyDate(om.start_date)} to {formatPrettyDate(om.end_date)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDelete(om.id)}
                  className="text-t-muted hover:text-rose-500 p-1.5 rounded-lg hover:bg-t-surface-hover transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. MOOD & DAILY JOURNAL VIEW */
const MOOD_EMOJIS = [
  { score: 1, emoji: '😞', label: 'Rough' },
  { score: 2, emoji: '😕', label: 'Low' },
  { score: 3, emoji: '😐', label: 'Steady' },
  { score: 4, emoji: '🙂', label: 'Good' },
  { score: 5, emoji: '🤩', label: 'Great' },
];

export const MoodJournalView: React.FC<{
  moodLogs: HabitMoodLog[];
  todayKey: string;
  onAddMood: (score: number, tags: string[], note: string | null) => Promise<void>;
}> = ({ moodLogs, todayKey, onAddMood }) => {
  const [score, setScore] = useState(4);
  const [note, setNote] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const TAGS = [
    'Productive',
    'Calm',
    'Focused',
    'Tired',
    'Grateful',
    'Stressed',
    'Energized',
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onAddMood(score, selectedTags, note.trim() || null);
      setNote('');
      setSelectedTags([]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 relative z-10">
      <div className="max-w-2xl mx-auto glass-panel rounded-[24px] p-6 space-y-6">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-t-accent-soft border border-t-accent-border text-t-accent flex items-center justify-center">
            <Smile className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-t-primary tracking-tight">
              Mood & reflections
            </h1>
            <p className="text-xs text-t-secondary mt-0.5">
              Log daily energy and notes alongside your habits.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="glass-subtle rounded-xl p-4 space-y-4"
        >
          <div className="text-xs font-medium text-t-primary">
            How are you feeling today ({formatPrettyDate(todayKey)})?
          </div>

          <div className="grid grid-cols-5 gap-2">
            {MOOD_EMOJIS.map((m) => (
              <button
                key={m.score}
                type="button"
                onClick={() => setScore(m.score)}
                className={`py-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  score === m.score
                    ? 'bg-t-accent-soft border-t-accent-border text-t-primary'
                    : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
                }`}
              >
                <span className="text-xl">{m.emoji}</span>
                <span className="text-[11px] font-medium">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setSelectedTags((prev) =>
                      active ? prev.filter((t) => t !== tag) : [...prev, tag]
                    )
                  }
                  className={`px-3 py-1 rounded-full text-[11px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-t-accent-soft border-t-accent-border text-t-accent font-medium'
                      : 'bg-t-surface border-t-border text-t-secondary hover:text-t-primary'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <textarea
            rows={2}
            placeholder="Write a brief daily reflection..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full glass-input rounded-xl p-3 text-xs"
          />

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold accent-glow transition-all cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save mood entry'}
          </button>
        </form>

        <div className="space-y-2">
          <h3 className="text-xs font-medium text-t-muted">Recent entries</h3>
          {moodLogs.length === 0 ? (
            <p className="text-xs text-t-muted py-4">No mood entries recorded yet.</p>
          ) : (
            moodLogs.map((entry) => {
              const meta =
                MOOD_EMOJIS.find((m) => m.score === entry.mood_score) ||
                MOOD_EMOJIS[2];
              return (
                <div
                  key={entry.id}
                  className="glass-subtle rounded-xl p-3.5 flex items-start gap-3"
                >
                  <span className="text-2xl">{meta.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-t-primary">
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-t-muted tabular-nums">
                        {entry.log_date}
                      </span>
                    </div>
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {entry.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-t-surface border border-t-border text-t-secondary"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {entry.note && (
                      <p className="text-xs text-t-secondary mt-1.5 leading-relaxed">
                        {entry.note}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* 4. APP SETTINGS, VISUAL THEME STUDIO & BACKUP TOOLS */
export const AppSettingsView: React.FC<{
  preferences: HabitPreferences;
  currentTheme: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
  habits: HabitItem[];
  logs: HabitLog[];
  fullSnapshot: WorkspaceSnapshot;
  onImportSnapshot: (snap: WorkspaceSnapshot) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onSavePreferences: (prefs: HabitPreferences) => Promise<void>;
}> = ({
  preferences,
  currentTheme,
  onSelectTheme,
  habits,
  logs,
  fullSnapshot,
  onImportSnapshot,
  onResetSampleData,
  onClearAllData,
  onSavePreferences,
}) => {
  const [displayName, setDisplayName] = useState(preferences.display_name || '');
  const [weekStartsOn, setWeekStartsOn] = useState<0 | 1>(preferences.week_starts_on);
  const [morningStart, setMorningStart] = useState(preferences.morning_start);
  const [afternoonStart, setAfternoonStart] = useState(preferences.afternoon_start);
  const [eveningStart, setEveningStart] = useState(preferences.evening_start);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const flashNotice = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 2600);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSavePreferences({
      ...preferences,
      display_name: displayName.trim() || null,
      week_starts_on: weekStartsOn,
      morning_start: morningStart,
      afternoon_start: afternoonStart,
      evening_start: eveningStart,
      theme: currentTheme,
    });
    flashNotice('Changes saved');
  };

  const exportCsv = () => {
    const habitMap = new Map(habits.map((h) => [h.id, h.name]));
    const rows = [
      ['Date', 'Habit', 'Status', 'Value', 'TimeOfDay', 'Note'].join(','),
      ...logs.map((l) =>
        [
          l.log_date,
          `"${(habitMap.get(l.habit_id) || '').replace(/"/g, '""')}"`,
          l.status,
          l.value,
          l.logged_time_of_day || '',
          `"${(l.note || '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ].join('\n');

    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitify-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(fullSnapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitify-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as WorkspaceSnapshot;
        if (Array.isArray(parsed.habits) && Array.isArray(parsed.logs)) {
          onImportSnapshot(parsed);
          flashNotice('Backup restored');
        }
      } catch {
        flashNotice('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 relative z-10">
      <div className="max-w-2xl mx-auto glass-panel rounded-[24px] p-6 space-y-7">
        <div>
          <h1 className="text-base font-semibold text-t-primary tracking-tight">
            Settings
          </h1>
          <p className="text-xs text-t-secondary mt-0.5">
            All habits and multi-month logs save automatically in your browser.
          </p>
        </div>

        {/* APPEARANCE & THEME SWITCHER */}
        <div className="space-y-3 pb-6 border-b border-t-border">
          <div>
            <h2 className="text-sm font-semibold text-t-primary">
              Theme & appearance
            </h2>
            <p className="text-xs text-t-secondary mt-0.5">
              Choose between Apple Liquid Glass, visionOS spatial windows, or
              zero-blur minimalist themes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {THEMES.map((t) => {
              const active = currentTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTheme(t.id)}
                  className={`text-left rounded-xl p-3 border transition-all duration-200 cursor-pointer flex flex-col gap-3 ${
                    active
                      ? 'bg-t-accent-soft border-t-accent ring-1 ring-t-accent'
                      : 'bg-t-surface hover:bg-t-surface-hover border-t-border hover:border-t-border-strong'
                  }`}
                >
                  <div
                    style={{
                      backgroundColor: t.preview.canvas,
                      backgroundImage: t.preview.gradient || 'none',
                    }}
                    className="w-full h-22 rounded-[14px] relative overflow-hidden p-2.5 flex flex-col justify-between border border-black/10"
                  >
                    {t.preview.orb && (
                      <div
                        style={{ backgroundColor: t.preview.orb }}
                        className="absolute -top-4 left-4 w-20 h-14 rounded-full blur-xl pointer-events-none"
                      />
                    )}
                    {t.preview.orb2 && (
                      <div
                        style={{ backgroundColor: t.preview.orb2 }}
                        className="absolute -bottom-4 right-4 w-20 h-14 rounded-full blur-xl pointer-events-none"
                      />
                    )}

                    <div
                      style={{
                        background: t.preview.card,
                        borderColor: t.preview.border,
                        backdropFilter: t.isGlass
                          ? 'blur(14px) saturate(180%)'
                          : 'none',
                        boxShadow: t.isGlass
                          ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 8px 20px -6px rgba(0,0,0,0.22)'
                          : 'none',
                      }}
                      className="relative z-10 w-full h-full rounded-[10px] border px-2.5 py-2 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            style={{ backgroundColor: t.preview.accent }}
                            className="w-2.5 h-2.5 rounded-[3px]"
                          />
                          <span
                            style={{
                              backgroundColor: t.preview.ink,
                              opacity: 0.78,
                            }}
                            className="w-14 h-1.5 rounded-full"
                          />
                        </div>
                        <span
                          style={{ color: t.preview.accent }}
                          className="text-[9px] font-bold"
                        >
                          100%
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {[0.25, 0.5, 1, 1, 0.15, 1, 0.75].map((op, i) => (
                          <span
                            key={i}
                            style={{
                              backgroundColor: t.preview.accent,
                              opacity: op,
                            }}
                            className="h-2.5 flex-1 rounded-[2px]"
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-t-primary">
                        {t.name}
                      </div>
                      <div className="text-[11px] text-t-secondary leading-snug mt-0.5">
                        {t.tagline}
                      </div>
                    </div>
                    {active && (
                      <span className="w-5 h-5 rounded-full bg-t-accent text-t-accent-fg flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* WORKSPACE PREFERENCES */}
        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="text-sm font-semibold text-t-primary">
            Schedule & workspace
          </h2>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              Workspace title
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="My Workspace"
              className="w-full glass-input rounded-xl px-3.5 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-t-secondary mb-1.5">
              First day of week
            </label>
            <select
              value={weekStartsOn}
              onChange={(e) => setWeekStartsOn(Number(e.target.value) as 0 | 1)}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-xs cursor-pointer"
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-t-secondary mb-1">
                Morning starts
              </label>
              <input
                type="time"
                value={morningStart}
                onChange={(e) => setMorningStart(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-t-secondary mb-1">
                Afternoon starts
              </label>
              <input
                type="time"
                value={afternoonStart}
                onChange={(e) => setAfternoonStart(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] text-t-secondary mb-1">
                Evening starts
              </label>
              <input
                type="time"
                value={eveningStart}
                onChange={(e) => setEveningStart(e.target.value)}
                className="w-full glass-input rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-t-accent hover:bg-t-accent-hover text-t-accent-fg text-xs font-semibold accent-glow transition-all cursor-pointer"
            >
              Save changes
            </button>
            {savedMsg && (
              <span className="text-xs text-t-accent font-medium">
                {savedMsg}
              </span>
            )}
          </div>
        </form>

        {/* BACKUP, EXPORT & RESET */}
        <div className="pt-5 border-t border-t-border space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-t-primary">
              Data & backups
            </h2>
            <p className="text-xs text-t-secondary mt-0.5">
              Export your check-ins to CSV/JSON, restore a backup file, or clear
              sample data to start fresh.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="px-3.5 py-2 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-t-accent" /> Export CSV
            </button>

            <button
              type="button"
              onClick={exportJsonBackup}
              className="px-3.5 py-2 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-t-accent" /> Backup JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-t-accent" /> Restore JSON
            </button>

            <button
              type="button"
              onClick={() => {
                onResetSampleData();
                flashNotice('Sample habits loaded');
              }}
              className="px-3.5 py-2 rounded-xl bg-t-surface hover:bg-t-surface-hover border border-t-border text-xs font-medium text-t-secondary hover:text-t-primary flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Load sample data
            </button>

            <button
              type="button"
              onClick={() => {
                onClearAllData();
                flashNotice('Workspace cleared');
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 text-xs font-medium text-rose-400 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Start fresh (clear all)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
