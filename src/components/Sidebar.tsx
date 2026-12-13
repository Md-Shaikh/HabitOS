import React, { useState } from 'react';
import {
  ActiveNav,
  HabitArea,
  HabitPreferences,
  TimeOfDay,
} from '../types/habit';
import { getCurrentTimeOfDay } from '../lib/dateUtils';
import {
  BarChart2,
  ChevronDown,
  ChevronRight,
  CloudSun,
  Infinity as InfinityIcon,
  Inbox,
  Moon,
  Palette,
  Plus,
  Settings,
  Smile,
  Sun,
  Umbrella,
} from 'lucide-react';

interface SidebarProps {
  displayName: string;
  activeNav: ActiveNav;
  onSelectNav: (nav: ActiveNav) => void;
  areas: HabitArea[];
  onOpenNewArea: () => void;
  preferences: HabitPreferences;
}

export const Sidebar: React.FC<SidebarProps> = ({
  displayName,
  activeNav,
  onSelectNav,
  areas,
  onOpenNewArea,
  preferences,
}) => {
  const [showTimeOfDay, setShowTimeOfDay] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showPrefs, setShowPrefs] = useState(true);

  const currentTod: TimeOfDay = getCurrentTimeOfDay(
    preferences.morning_start,
    preferences.afternoon_start,
    preferences.evening_start
  );

  const initial = (displayName || 'H').trim().charAt(0).toUpperCase();

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-3 px-3.5 py-2 rounded-[14px] text-[13px] transition-all duration-200 cursor-pointer border active:scale-[0.985] ${
      active
        ? 'bg-t-elevated border-t-border-strong text-t-primary font-medium apple-pill-active'
        : 'border-transparent text-t-secondary hover:bg-t-surface-hover hover:text-t-primary'
    }`;

  return (
    <aside className="w-[238px] shrink-0 glass-sidebar relative z-10 flex flex-col select-none overflow-y-auto px-3.5 py-4">
      {/* Workspace Header Card */}
      <div className="glass-subtle hover:border-t-border-strong transition-colors rounded-[16px] px-3 py-2.5 flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full bg-t-accent-soft border border-t-accent-border text-t-accent font-semibold text-xs flex items-center justify-center shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-t-primary truncate">
              {displayName}
            </div>
            <div className="text-[11px] text-t-muted truncate">
              Habit tracker
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onSelectNav({ kind: 'settings' })}
          title="Themes & settings"
          className="text-t-muted hover:text-t-accent p-1.5 rounded-lg hover:bg-t-surface-hover transition-colors cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="space-y-1 mb-6">
        <button
          type="button"
          onClick={() => onSelectNav({ kind: 'all' })}
          className={navItemClass(activeNav.kind === 'all')}
        >
          <Inbox
            className={`w-4 h-4 shrink-0 ${
              activeNav.kind === 'all' ? 'text-t-accent' : ''
            }`}
          />
          <span>All habits</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectNav({ kind: 'progress' })}
          className={navItemClass(activeNav.kind === 'progress')}
        >
          <BarChart2
            className={`w-4 h-4 shrink-0 ${
              activeNav.kind === 'progress' ? 'text-t-accent' : ''
            }`}
          />
          <span>Progress</span>
        </button>
      </div>

      {/* Time of day */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowTimeOfDay((v) => !v)}
          className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-t-muted hover:text-t-secondary transition-colors cursor-pointer"
        >
          {showTimeOfDay ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <span>Time of day</span>
        </button>

        {showTimeOfDay && (
          <div className="mt-1 space-y-0.5">
            {(
              [
                { id: 'morning', label: 'Morning', Icon: CloudSun },
                { id: 'afternoon', label: 'Afternoon', Icon: Sun },
                { id: 'evening', label: 'Evening', Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active =
                activeNav.kind === 'time_of_day' && activeNav.value === id;
              const isNow = currentTod === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectNav({ kind: 'time_of_day', value: id })}
                  className={`${navItemClass(active)} justify-between`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-t-accent' : ''
                      }`}
                    />
                    <span>{label}</span>
                  </span>
                  {isNow && (
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-t-accent">
                      <span className="w-1.5 h-1.5 rounded-full bg-t-accent" />
                      now
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Life Areas */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowAreas((v) => !v)}
          className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-t-muted hover:text-t-secondary transition-colors cursor-pointer"
        >
          {showAreas ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <span>Areas</span>
        </button>

        {showAreas && (
          <div className="mt-1 space-y-0.5">
            {areas.map((area) => {
              const active =
                activeNav.kind === 'area' && activeNav.areaId === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => onSelectNav({ kind: 'area', areaId: area.id })}
                  className={navItemClass(active)}
                >
                  <span className="text-sm leading-none">{area.icon}</span>
                  <span className="truncate">{area.name}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenNewArea}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-t-muted hover:bg-t-surface-hover hover:text-t-primary transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>New area</span>
            </button>
          </div>
        )}
      </div>

      {/* Workspace Preferences */}
      <div className="mt-auto pt-2 border-t border-t-border-subtle">
        <button
          type="button"
          onClick={() => setShowPrefs((v) => !v)}
          className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-t-muted hover:text-t-secondary transition-colors cursor-pointer"
        >
          {showPrefs ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          <span>Preferences</span>
        </button>

        {showPrefs && (
          <div className="mt-1 space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectNav({ kind: 'manage_habits' })}
              className={navItemClass(activeNav.kind === 'manage_habits')}
            >
              <InfinityIcon
                className={`w-4 h-4 shrink-0 ${
                  activeNav.kind === 'manage_habits' ? 'text-t-accent' : ''
                }`}
              />
              <span>Habits</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectNav({ kind: 'off_mode' })}
              className={navItemClass(activeNav.kind === 'off_mode')}
            >
              <Umbrella
                className={`w-4 h-4 shrink-0 ${
                  activeNav.kind === 'off_mode' ? 'text-t-accent' : ''
                }`}
              />
              <span>Off mode</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectNav({ kind: 'mood_journal' })}
              className={navItemClass(activeNav.kind === 'mood_journal')}
            >
              <Smile
                className={`w-4 h-4 shrink-0 ${
                  activeNav.kind === 'mood_journal' ? 'text-t-accent' : ''
                }`}
              />
              <span>Mood & notes</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectNav({ kind: 'settings' })}
              className={navItemClass(activeNav.kind === 'settings')}
            >
              <Settings
                className={`w-4 h-4 shrink-0 ${
                  activeNav.kind === 'settings' ? 'text-t-accent' : ''
                }`}
              />
              <span>Settings</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
