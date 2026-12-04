import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Calendar, ChevronLeft, ChevronRight, Clock, Flame, Trash2, TrendingUp } from 'lucide-react';
import type { UserProfile } from '../types';
import {
  buildHeatmapGrid,
  calculateStreaks,
  computeWeeklyStats,
  formatMinutesCompact,
  toLocalDateKey,
} from '../utils/focusLogic';

interface StreaksViewProps {
  user: UserProfile;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

const INTENSITY_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 dark:bg-zinc-800',
  1: 'bg-[#D6EEFC] dark:bg-sky-900/50',
  2: 'bg-[#94CFF9] dark:bg-sky-700/75',
  3: 'bg-[#3B82F6] dark:bg-sky-500',
  4: 'bg-[#165DFC] dark:bg-sky-300',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const StreaksView: React.FC<StreaksViewProps> = ({ user, onDeleteSession }) => {
  const [viewMode, setViewMode] = useState<'year' | 'month'>('year');
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ dateKey: string; minutes: number } | null>(null);
  const [selectedBarDate, setSelectedBarDate] = useState<string | null>(null);
  const yearScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (viewMode === 'year' && yearScrollRef.current) {
      yearScrollRef.current.scrollLeft = yearScrollRef.current.scrollWidth;
    }
  }, [viewMode]);

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const monthReference = useMemo(
    () => new Date(today.getFullYear(), today.getMonth() + monthOffset, 1),
    [today, monthOffset]
  );

  const { currentStreak, bestStreak, activeDaysMap } = useMemo(
    () => calculateStreaks(user.sessions, today),
    [user.sessions, today]
  );

  const heatmapCells = useMemo(
    () => buildHeatmapGrid(activeDaysMap, viewMode, viewMode === 'month' ? monthReference : today),
    [activeDaysMap, viewMode, monthReference, today]
  );

  const weeklyStats = useMemo(
    () => computeWeeklyStats(user.sessions, today),
    [user.sessions, today]
  );

  const todayMinutes = activeDaysMap[todayKey] ?? 0;
  const maxWeeklyDayMinutes = Math.max(30, ...weeklyStats.days.map((d) => d.minutes));

  const yearWeeks = useMemo(() => {
    if (viewMode !== 'year') return [];
    const cols: typeof heatmapCells[] = [];
    for (let i = 0; i < heatmapCells.length; i += 7) {
      cols.push(heatmapCells.slice(i, i + 7));
    }
    return cols;
  }, [heatmapCells, viewMode]);

  const inspectedDateKey = selectedCell?.dateKey ?? selectedBarDate;
  const inspectedSessions = useMemo(
    () => (inspectedDateKey ? user.sessions.filter((s) => s.dateKey === inspectedDateKey) : []),
    [inspectedDateKey, user.sessions]
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Streaks &amp; Statistics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
            Consistency heatmap, weekly output, and session history
          </p>
        </div>
      </div>

      {/* Key Streak & Focus Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl bg-[#BCE2FA]/55 dark:bg-sky-900/35 border border-sky-200/70 dark:border-sky-800/60 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-sky-200">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-[#165DFC] dark:text-sky-300" />
          </div>
          <div
            data-testid="current-streak-value"
            className="mt-2.5 text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-white"
          >
            {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <span>Best Record</span>
            <Award className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-zinc-50">
            {bestStreak} {bestStreak === 1 ? 'day' : 'days'}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <span>Daily Average</span>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-zinc-50">
            {formatMinutesCompact(weeklyStats.averageDailyMinutes)}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
            <span>Completed Sessions</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-zinc-50">
            {user.sessions.length}
          </div>
        </div>
      </div>

      {/* Calendar Heatmap */}
      <section
        aria-label="Focus activity heatmap"
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
              {viewMode === 'year'
                ? 'Yearly Activity Heatmap'
                : `${MONTH_NAMES[monthReference.getMonth()]} ${monthReference.getFullYear()}`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              {selectedCell
                ? `${selectedCell.dateKey} · ${formatMinutesCompact(selectedCell.minutes)} focused`
                : `Today (${todayKey}) · ${formatMinutesCompact(todayMinutes)} focused`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'month' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMonthOffset((m) => m - 1)}
                  aria-label="Previous month"
                  className="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-200 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={monthOffset >= 0}
                  onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
                  aria-label="Next month"
                  className="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setViewMode('year')}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'year'
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Yearly
              </button>
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'year' ? (
          <div ref={yearScrollRef} className="overflow-x-auto pb-2">
            <div className="inline-flex gap-1 min-w-max">
              {yearWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1">
                  {week.map((cell) => (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => setSelectedCell({ dateKey: cell.dateKey, minutes: cell.minutes })}
                      aria-label={`${cell.dateKey}: ${cell.minutes} minutes`}
                      title={`${cell.dateKey}: ${cell.minutes} min`}
                      className={`w-3 h-3 rounded-[3px] transition-transform hover:scale-125 cursor-pointer ${
                        INTENSITY_CLASSES[cell.level]
                      } ${
                        selectedCell?.dateKey === cell.dateKey
                          ? 'ring-2 ring-[#165DFC] dark:ring-sky-300'
                          : cell.isToday
                          ? 'ring-1 ring-slate-900 dark:ring-white'
                          : ''
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {heatmapCells.map((cell) => (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedCell({ dateKey: cell.dateKey, minutes: cell.minutes })}
                className={`min-h-[48px] rounded-xl p-1.5 flex flex-col items-center justify-center transition cursor-pointer ${
                  INTENSITY_CLASSES[cell.level]
                } ${
                  selectedCell?.dateKey === cell.dateKey
                    ? 'ring-2 ring-[#165DFC] dark:ring-sky-300'
                    : cell.isToday
                    ? 'ring-2 ring-[#17191C] dark:ring-white'
                    : ''
                }`}
              >
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    cell.level >= 3
                      ? 'text-white dark:text-zinc-950'
                      : 'text-slate-800 dark:text-zinc-200'
                  }`}
                >
                  {cell.dayOfMonth}
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    cell.level >= 3
                      ? 'text-white/85 dark:text-zinc-900'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {cell.minutes > 0 ? `${cell.minutes}m` : '–'}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Intensity legend & inspected day details */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {inspectedDateKey ? (
            <div className="text-xs text-slate-600 dark:text-zinc-300">
              <span className="font-semibold">{inspectedDateKey}</span>:{' '}
              {inspectedSessions.length} {inspectedSessions.length === 1 ? 'session' : 'sessions'}
              {inspectedSessions.length > 0 &&
                ` (${inspectedSessions.map((s) => `${s.durationMinutes}m`).join(', ')})`}
              <button
                type="button"
                onClick={() => {
                  setSelectedCell(null);
                  setSelectedBarDate(null);
                }}
                className="ml-2 text-[#165DFC] dark:text-sky-400 font-semibold hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-400">Tap any day to inspect sessions</span>
          )}

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span key={lvl} className={`w-3 h-3 rounded-[3px] ${INTENSITY_CLASSES[lvl]}`} />
            ))}
            <span>More</span>
          </div>
        </div>
      </section>

      {/* Weekly Activity Bar Chart + Summary & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-label="Weekly focus statistics"
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Weekly Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                {formatMinutesCompact(weeklyStats.totalMinutes)} focused · {weeklyStats.completedSessions} sessions
              </p>
            </div>
            <div className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              Best day:{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {weeklyStats.mostProductiveDay}
              </span>
            </div>
          </div>

          <div className="mt-8 h-48 flex items-end justify-between gap-1.5 sm:gap-3">
            {weeklyStats.days.map((day) => {
              const heightPct =
                day.minutes > 0 ? Math.max(10, Math.round((day.minutes / maxWeeklyDayMinutes) * 100)) : 5;
              const isSelected = selectedBarDate === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedCell(null);
                    setSelectedBarDate(isSelected ? null : day.dateKey);
                  }}
                  aria-label={`${day.fullLabel}: ${day.minutes} minutes`}
                  aria-pressed={isSelected}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end cursor-pointer group"
                >
                  <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-zinc-400">
                    {day.minutes > 0 ? `${day.minutes}m` : ''}
                  </span>
                  <div className="w-full max-w-[38px] h-32 flex items-end">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        isSelected
                          ? 'bg-[#17191C] dark:bg-white'
                          : day.isToday
                          ? 'bg-[#1D6BFF] dark:bg-sky-400'
                          : day.minutes > 0
                          ? 'bg-[#BCE2FA] dark:bg-sky-800 group-hover:brightness-95'
                          : 'bg-slate-100 dark:bg-zinc-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isSelected || day.isToday
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {day.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Recent session history"
          className="lg:col-span-5 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
              Session History
            </h2>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>

          {user.sessions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              Complete your first focus sprint to start recording history.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-zinc-800 max-h-72 overflow-y-auto pr-1">
              {user.sessions.slice(0, 15).map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                      {s.label || (s.mode === 'deep_focus' ? 'Deep Focus' : 'Focus Timer')}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400">
                      {s.dateKey}
                      {s.blockedApps.length > 0 ? ` · ${s.blockedApps.length} blocked` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                      {s.durationMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => void onDeleteSession(s.id)}
                      aria-label={`Delete ${s.durationMinutes} minute session on ${s.dateKey}`}
                      className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
