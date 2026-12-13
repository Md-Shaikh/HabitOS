import React, { useEffect, useMemo, useState } from 'react';
import {
  ActiveNav,
  HabitArea,
  HabitItem,
  HabitLog,
  HabitMoodLog,
  HabitOffMode,
  HabitPreferences,
  LogStatus,
  ThemeId,
} from './types/habit';
import { getTodayKey } from './lib/dateUtils';
import { applyThemeToDom, getStoredTheme } from './lib/themes';
import {
  WorkspaceSnapshot,
  addMoodEntry,
  clearAllData,
  createOffMode,
  deleteArea,
  deleteHabitItem,
  readSnapshot,
  removeOffMode,
  resetToStarterData,
  saveArea,
  saveHabitItem,
  saveUserPreferences,
  upsertHabitLog,
  writeSnapshot,
} from './lib/dataService';
import { Sidebar } from './components/Sidebar';
import { HabitsBoard } from './components/HabitsBoard';
import { ProgressDashboard } from './components/ProgressDashboard';
import { HabitFormModal } from './components/HabitFormModal';
import { AreaFormModal } from './components/AreaFormModal';
import { HabitDetailDrawer } from './components/HabitDetailDrawer';
import {
  AppSettingsView,
  ManageHabitsView,
  MoodJournalView,
  OffModeView,
} from './components/PreferencesViews';

export const App: React.FC = () => {
  const initial = useMemo(() => readSnapshot(), []);

  const [currentTheme, setCurrentTheme] = useState<ThemeId>(
    () => initial.preferences.theme || getStoredTheme()
  );
  const [areas, setAreas] = useState<HabitArea[]>(initial.areas);
  const [habits, setHabits] = useState<HabitItem[]>(initial.habits);
  const [logs, setLogs] = useState<HabitLog[]>(initial.logs);
  const [offModes, setOffModes] = useState<HabitOffMode[]>(initial.offModes);
  const [moodLogs, setMoodLogs] = useState<HabitMoodLog[]>(initial.moodLogs);
  const [preferences, setPreferences] = useState<HabitPreferences>(
    initial.preferences
  );

  const [activeNav, setActiveNav] = useState<ActiveNav>({ kind: 'all' });
  const [progressHabitFilter, setProgressHabitFilter] = useState<string>('all');

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitItem | null>(null);
  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<HabitArea | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayKey());

  const todayKey = getTodayKey();

  useEffect(() => {
    applyThemeToDom(currentTheme);
  }, [currentTheme]);

  const applyFullSnapshot = (snap: WorkspaceSnapshot) => {
    writeSnapshot(snap);
    setAreas(snap.areas);
    setHabits(snap.habits);
    setLogs(snap.logs);
    setOffModes(snap.offModes);
    setMoodLogs(snap.moodLogs);
    setPreferences(snap.preferences);
    if (snap.preferences.theme) {
      setCurrentTheme(snap.preferences.theme);
      applyThemeToDom(snap.preferences.theme);
    }
  };

  const handleSelectTheme = async (themeId: ThemeId) => {
    setCurrentTheme(themeId);
    applyThemeToDom(themeId);
    const updatedPrefs: HabitPreferences = {
      ...preferences,
      theme: themeId,
    };
    setPreferences(updatedPrefs);
    await saveUserPreferences(updatedPrefs);
  };

  const displayName = preferences.display_name || 'My Workspace';

  const handleUpdateLog = async (params: {
    habit: HabitItem;
    logDate: string;
    status: LogStatus | null;
    value?: number;
    note?: string | null;
    checklistState?: string[];
  }) => {
    const updated = await upsertHabitLog({
      habit: params.habit,
      logDate: params.logDate,
      status: params.status,
      value: params.value,
      note: params.note,
      checklistState: params.checklistState,
    });

    setLogs((prev) => {
      const without = prev.filter(
        (l) => !(l.habit_id === params.habit.id && l.log_date === params.logDate)
      );
      return updated ? [...without, updated] : without;
    });
  };

  const handleSaveHabit = async (
    input: Omit<HabitItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
    habitId?: string
  ) => {
    const saved = await saveHabitItem({ habitId, input });
    setHabits((prev) => {
      const idx = prev.findIndex((h) => h.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  const handleDeleteHabit = async (habitId: string) => {
    await deleteHabitItem(habitId);
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    setLogs((prev) => prev.filter((l) => l.habit_id !== habitId));
    if (selectedHabitId === habitId) setSelectedHabitId(null);
  };

  const handleSaveArea = async (params: {
    areaId?: string;
    name: string;
    icon: string;
    color: string;
    sortOrder: number;
  }) => {
    const saved = await saveArea(params);
    setAreas((prev) => {
      const idx = prev.findIndex((a) => a.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  const handleDeleteArea = async (areaId: string) => {
    await deleteArea(areaId);
    setAreas((prev) => prev.filter((a) => a.id !== areaId));
    setHabits((prev) =>
      prev.map((h) => (h.area_id === areaId ? { ...h, area_id: null } : h))
    );
    if (activeNav.kind === 'area' && activeNav.areaId === areaId) {
      setActiveNav({ kind: 'all' });
    }
  };

  const { boardTitle, visibleHabits } = useMemo(() => {
    if (activeNav.kind === 'time_of_day') {
      const cap =
        activeNav.value.charAt(0).toUpperCase() + activeNav.value.slice(1);
      return {
        boardTitle: cap,
        visibleHabits: habits.filter(
          (h) => !h.is_archived && h.time_of_day?.includes(activeNav.value)
        ),
      };
    }
    if (activeNav.kind === 'area') {
      const area = areas.find((a) => a.id === activeNav.areaId);
      return {
        boardTitle: area ? `${area.icon} ${area.name}` : 'Area',
        visibleHabits: habits.filter(
          (h) => !h.is_archived && h.area_id === activeNav.areaId
        ),
      };
    }
    return {
      boardTitle: 'All habits',
      visibleHabits: habits.filter((h) => !h.is_archived),
    };
  }, [activeNav, habits, areas]);

  const selectedHabit = useMemo(
    () => habits.find((h) => h.id === selectedHabitId) || null,
    [habits, selectedHabitId]
  );

  const selectedHabitLogsByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    if (!selectedHabitId) return map;
    for (const l of logs) {
      if (l.habit_id === selectedHabitId) map.set(l.log_date, l);
    }
    return map;
  }, [logs, selectedHabitId]);

  return (
    <div className="min-h-screen apple-canvas-bg text-t-primary flex overflow-hidden relative">
      {/* Ambient background glow pools for Liquid Glass refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-28 left-[16%] w-[620px] h-[460px] rounded-full ambient-orb-1 blur-[120px]" />
        <div className="absolute bottom-[-120px] right-[6%] w-[560px] h-[440px] rounded-full ambient-orb-2 blur-[130px]" />
        <div className="absolute top-[34%] left-[42%] w-[420px] h-[380px] rounded-full ambient-orb-3 blur-[120px]" />
      </div>

      <Sidebar
        displayName={displayName}
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          if (nav.kind === 'progress') {
            setProgressHabitFilter('all');
            setSelectedHabitId(null);
          }
        }}
        areas={areas}
        onOpenNewArea={() => {
          setEditingArea(null);
          setAreaModalOpen(true);
        }}
        preferences={preferences}
      />

      {activeNav.kind === 'progress' ? (
        <ProgressDashboard
          habits={habits}
          areas={areas}
          logs={logs}
          offModes={offModes}
          todayKey={todayKey}
          weekStartsOn={preferences.week_starts_on}
          initialHabitFilter={progressHabitFilter}
        />
      ) : activeNav.kind === 'manage_habits' ? (
        <ManageHabitsView
          habits={habits}
          areas={areas}
          onOpenNewHabit={() => {
            setEditingHabit(null);
            setHabitModalOpen(true);
          }}
          onEditHabit={(h) => {
            setEditingHabit(h);
            setHabitModalOpen(true);
          }}
          onToggleArchive={async (h) => {
            const { id, user_id, created_at, updated_at, ...rest } = h;
            await handleSaveHabit({ ...rest, is_archived: !h.is_archived }, id);
          }}
          onEditArea={(a) => {
            setEditingArea(a);
            setAreaModalOpen(true);
          }}
          onOpenNewArea={() => {
            setEditingArea(null);
            setAreaModalOpen(true);
          }}
        />
      ) : activeNav.kind === 'off_mode' ? (
        <OffModeView
          offModes={offModes}
          todayKey={todayKey}
          onCreate={async (title, startDate, endDate) => {
            const created = await createOffMode({ title, startDate, endDate });
            setOffModes((prev) => [created, ...prev]);
          }}
          onDelete={async (id) => {
            await removeOffMode(id);
            setOffModes((prev) => prev.filter((o) => o.id !== id));
          }}
        />
      ) : activeNav.kind === 'mood_journal' ? (
        <MoodJournalView
          moodLogs={moodLogs}
          todayKey={todayKey}
          onAddMood={async (moodScore, tags, note) => {
            const created = await addMoodEntry({
              logDate: todayKey,
              moodScore,
              tags,
              note,
            });
            setMoodLogs((prev) => [created, ...prev]);
          }}
        />
      ) : activeNav.kind === 'settings' ? (
        <AppSettingsView
          preferences={preferences}
          currentTheme={currentTheme}
          onSelectTheme={handleSelectTheme}
          habits={habits}
          logs={logs}
          fullSnapshot={{
            areas,
            habits,
            logs,
            offModes,
            moodLogs,
            preferences,
          }}
          onImportSnapshot={applyFullSnapshot}
          onResetSampleData={() => applyFullSnapshot(resetToStarterData())}
          onClearAllData={() => applyFullSnapshot(clearAllData())}
          onSavePreferences={async (prefs) => {
            const saved = await saveUserPreferences({
              ...prefs,
              theme: currentTheme,
            });
            setPreferences(saved);
          }}
        />
      ) : (
        <>
          <HabitsBoard
            title={boardTitle}
            habits={visibleHabits}
            areas={areas}
            logs={logs}
            offModes={offModes}
            todayKey={todayKey}
            selectedHabitId={selectedHabitId}
            onSelectHabit={(habit, dk) => {
              setSelectedHabitId(habit.id);
              setSelectedDateKey(dk);
            }}
            onOpenCreateHabit={() => {
              setEditingHabit(null);
              setHabitModalOpen(true);
            }}
            onUpdateLog={handleUpdateLog}
            isCloudEmpty={habits.length === 0}
            onSeedStarter={async () => {
              applyFullSnapshot(resetToStarterData());
            }}
          />

          {selectedHabit && (
            <HabitDetailDrawer
              habit={selectedHabit}
              selectedDate={selectedDateKey}
              todayKey={todayKey}
              logsByDate={selectedHabitLogsByDate}
              offModes={offModes}
              onClose={() => setSelectedHabitId(null)}
              onEditHabit={(h) => {
                setEditingHabit(h);
                setHabitModalOpen(true);
              }}
              onOpenHabitProgress={(habitId) => {
                setProgressHabitFilter(habitId);
                setSelectedHabitId(null);
                setActiveNav({ kind: 'progress' });
              }}
              onUpdateLog={handleUpdateLog}
            />
          )}
        </>
      )}

      <HabitFormModal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        initialHabit={editingHabit}
        areas={areas}
        defaultAreaId={activeNav.kind === 'area' ? activeNav.areaId : null}
        defaultTimeOfDay={
          activeNav.kind === 'time_of_day' ? activeNav.value : 'morning'
        }
        nextSortOrder={habits.length}
        onSave={handleSaveHabit}
        onDelete={handleDeleteHabit}
      />

      <AreaFormModal
        open={areaModalOpen}
        onClose={() => setAreaModalOpen(false)}
        initialArea={editingArea}
        nextSortOrder={areas.length}
        onSave={handleSaveArea}
        onDelete={handleDeleteArea}
      />
    </div>
  );
};
export default App;
