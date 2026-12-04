import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FOCUS_SOUNDS, ONBOARDING_INTERESTS } from '../data/appsCatalog';
import type { FocusSessionRecord, NavTab, SoundId, UserProfile } from '../types';
import {
  calculateDailyProgress,
  calculateStreaks,
  computeWeeklyStats,
  formatMinutesCompact,
  formatTimer,
  toLocalDateKey,
} from '../utils/focusLogic';

interface FocusViewProps {
  user: UserProfile;
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  hasStarted: boolean;
  isBreakMode: boolean;
  sessionLabel: string;
  completionSummary: { durationMinutes: number; mode: 'focus' | 'deep_focus'; label?: string } | null;
  onChangeSessionLabel: (label: string) => void;
  onSelectPreset: (minutes: number) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onCompleteEarly: () => void;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onOpenDeepFocus: () => void;
  onNavigateTab: (tab: NavTab) => void;
  onDismissCompletion: () => void;
  onStartBreak: () => void;
  onStartAnother: () => void;
  onChangeSound: (soundId: SoundId) => void;
  onToggleMute: () => void;
}

export const FocusView: React.FC<FocusViewProps> = ({
  user,
  durationMinutes,
  remainingSeconds,
  isRunning,
  hasStarted,
  isBreakMode,
  sessionLabel,
  completionSummary,
  onChangeSessionLabel,
  onSelectPreset,
  onStart,
  onPause,
  onReset,
  onCompleteEarly,
  onDeleteSession,
  onOpenDeepFocus,
  onNavigateTab,
  onDismissCompletion,
  onStartBreak,
  onStartAnother,
  onChangeSound,
  onToggleMute,
}) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customMinutesInput, setCustomMinutesInput] = useState(String(durationMinutes));
  const [customError, setCustomError] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);
  const todaySessions: FocusSessionRecord[] = user.sessions.filter((s) => s.dateKey === todayKey);
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const dailyGoal = user.preferences.dailyGoalMinutes;
  const { percent, remainingMinutes, goalReached } = calculateDailyProgress(todayMinutes, dailyGoal);
  const { currentStreak, bestStreak } = calculateStreaks(user.sessions, today);
  const weeklyStats = computeWeeklyStats(user.sessions, today);

  const interestTags = useMemo(() => {
    const mapped = user.interests
      .map((id) => ONBOARDING_INTERESTS.find((item) => item.id === id)?.label)
      .filter((label): label is string => Boolean(label));
    return mapped.length > 0 ? mapped : ['Deep Work', 'Reading', 'Study'];
  }, [user.interests]);

  const totalSeconds = Math.max(1, durationMinutes * 60);
  const progressFraction = Math.max(0, Math.min(1, (totalSeconds - remainingSeconds) / totalSeconds));
  const radius = 116;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressFraction);

  const enabledWidgets = user.preferences.enabledWidgets;

  const applyCustomDuration = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customMinutesInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 240) {
      setCustomError('Enter 1 to 240 minutes.');
      return;
    }
    setCustomError(null);
    onSelectPreset(Math.round(parsed));
    setShowCustomInput(false);
  };

  if (completionSummary) {
    return (
      <section
        aria-label="Session complete"
        className="w-full max-w-xl mx-auto px-4 pt-6 pb-28 flex flex-col items-center text-center"
      >
        <div className="w-full rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-7 sm:p-9 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-[#BCE2FA] text-[#17191C] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="mt-5 text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Session Complete
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
            You completed {completionSummary.durationMinutes} minutes of{' '}
            {completionSummary.mode === 'deep_focus' ? 'Deep Focus' : completionSummary.label || 'Focus'}.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 text-left">
            <div className="rounded-2xl bg-slate-50 dark:bg-zinc-800/70 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Today</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {formatMinutesCompact(todayMinutes)}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-zinc-800/70 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Daily Goal</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {percent}%
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-zinc-800/70 p-3.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">Streak</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {currentStreak}d
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onStartAnother}
              className="flex-1 min-h-[48px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              Start Next Session
            </button>
            <button
              type="button"
              onClick={onStartBreak}
              className="flex-1 min-h-[48px] rounded-full bg-[#BCE2FA] text-[#17191C] text-sm font-semibold hover:brightness-95 transition cursor-pointer"
            >
              Take {user.preferences.breakDurationMinutes}m Break
            </button>
          </div>
          <button
            type="button"
            onClick={onDismissCompletion}
            className="mt-3 min-h-[44px] px-5 text-sm font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            Back to Timer
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-28">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Timer Focal Column */}
        <section
          aria-label="Focus Timer"
          className="lg:col-span-7 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-8 flex flex-col items-center"
        >
          <div className="w-full flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
                {isBreakMode ? 'Rest Break' : 'Focus Timer'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                {isBreakMode
                  ? 'Step away and recharge before your next sprint'
                  : isRunning
                  ? `Focusing on ${sessionLabel || 'Deep Work'}`
                  : 'Choose a duration and begin'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDeepFocus}
              className="min-h-[44px] px-4 rounded-full bg-[#BCE2FA] text-[#17191C] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:brightness-95 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>Deep Focus</span>
            </button>
          </div>

          {/* Preset selector */}
          {!isBreakMode && (
            <div className="mt-6 flex items-center gap-1 p-1 bg-slate-100 dark:bg-zinc-800 rounded-full">
              {[25, 50].map((preset) => {
                const active = durationMinutes === preset && !showCustomInput;
                return (
                  <button
                    key={preset}
                    type="button"
                    disabled={isRunning}
                    onClick={() => {
                      setShowCustomInput(false);
                      onSelectPreset(preset);
                    }}
                    className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold tabular-nums transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {preset} min
                  </button>
                );
              })}
              <button
                type="button"
                disabled={isRunning}
                onClick={() => {
                  setCustomMinutesInput(String(durationMinutes));
                  setShowCustomInput((prev) => !prev);
                }}
                className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                  showCustomInput || (durationMinutes !== 25 && durationMinutes !== 50)
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  {durationMinutes !== 25 && durationMinutes !== 50 ? `${durationMinutes} min` : 'Custom'}
                </span>
              </button>
            </div>
          )}

          {showCustomInput && !isRunning && (
            <form onSubmit={applyCustomDuration} className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <label htmlFor="custom-timer-minutes" className="sr-only">
                Custom timer minutes
              </label>
              <input
                id="custom-timer-minutes"
                type="number"
                min={1}
                max={240}
                value={customMinutesInput}
                onChange={(e) => setCustomMinutesInput(e.target.value)}
                className="w-24 min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-zinc-800 text-center text-sm font-semibold tabular-nums outline-none border border-transparent focus:border-sky-400"
              />
              <span className="text-xs text-slate-500 dark:text-zinc-400">min</span>
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-xs font-semibold cursor-pointer"
              >
                Set
              </button>
              {customError && <span className="text-xs text-rose-600 w-full text-center">{customError}</span>}
            </form>
          )}

          {/* Focus Intention Tag Selector (synced with Personalisation interests) */}
          {!isBreakMode && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {interestTags.map((tag) => {
                const selected = sessionLabel === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onChangeSessionLabel(tag)}
                    aria-pressed={selected}
                    className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-[#17191C] dark:bg-white text-white dark:text-[#17191C]'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          )}

          {/* Circular Countdown Ring */}
          <div className="relative mt-6 mb-6 w-[256px] h-[256px] sm:w-[264px] sm:h-[264px] flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 264 264" aria-hidden="true">
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-slate-100 dark:text-zinc-800"
              />
              <circle
                cx="132"
                cy="132"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-[stroke-dashoffset] duration-300 ease-out ${
                  isBreakMode ? 'text-emerald-500' : 'text-[#1D6BFF] dark:text-sky-400'
                }`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                data-testid="timer-display"
                className="text-5xl font-mono font-semibold tabular-nums tracking-tight text-slate-900 dark:text-zinc-50"
              >
                {formatTimer(remainingSeconds)}
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
                {isBreakMode ? 'Break Timer' : `${durationMinutes} min · ${sessionLabel || 'Focus'}`}
              </div>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {!isRunning ? (
              <button
                type="button"
                onClick={onStart}
                className="min-h-[52px] px-8 rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{hasStarted ? 'Resume' : 'Start Focus'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPause}
                className="min-h-[52px] px-8 rounded-full bg-[#BCE2FA] text-[#17191C] text-sm font-semibold inline-flex items-center gap-2 hover:brightness-95 active:scale-[0.98] transition cursor-pointer"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause</span>
              </button>
            )}

            {hasStarted && (
              <>
                <button
                  type="button"
                  onClick={onReset}
                  aria-label="Reset timer"
                  className="min-h-[52px] px-5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
                {!isBreakMode && (
                  <button
                    type="button"
                    onClick={onCompleteEarly}
                    className="min-h-[52px] px-5 rounded-full border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer"
                  >
                    Complete Session
                  </button>
                )}
              </>
            )}
          </div>

          {/* Ambient Sound Quick Bar */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-zinc-800 w-full">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Focus Soundscape
              </span>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={user.preferences.soundMuted ? 'Unmute focus sound' : 'Mute focus sound'}
                className="min-h-[44px] px-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {user.preferences.soundMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Audio On</span>
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {FOCUS_SOUNDS.map((sound) => {
                const active = user.preferences.soundId === sound.id && !user.preferences.soundMuted;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => onChangeSound(sound.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-4 rounded-full text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#BCE2FA] text-[#17191C] font-semibold'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {sound.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Daily Progress, Active Widgets & Today's Sessions Column */}
        <aside className="lg:col-span-5 space-y-5">
          {enabledWidgets.includes('daily_progress') && (
            <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                  Today&apos;s Progress
                </h2>
                <span className="text-xs font-semibold tabular-nums text-[#165DFC] dark:text-sky-400">
                  {percent}% of goal
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-3">
                <div>
                  <div className="text-3xl font-display font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                    {formatMinutesCompact(todayMinutes)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                    Daily goal: {formatMinutesCompact(dailyGoal)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                    {goalReached ? 'Goal reached' : `${formatMinutesCompact(remainingMinutes)} left`}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    {todaySessions.length} {todaySessions.length === 1 ? 'session' : 'sessions'} today
                  </div>
                </div>
              </div>

              <div className="mt-4 h-3 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#1D6BFF] dark:bg-sky-400 transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}

          {/* Dynamic Streak & Weekly Stats Widgets controlled by Settings -> Widgets */}
          {(enabledWidgets.includes('streak') || enabledWidgets.includes('stats')) && (
            <div className="grid grid-cols-2 gap-3">
              {enabledWidgets.includes('streak') && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('streaks')}
                  className="rounded-3xl bg-[#BCE2FA]/55 dark:bg-sky-900/35 border border-sky-200/70 dark:border-sky-800/60 p-4 text-left hover:brightness-95 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-sky-200">
                    <span>Streak</span>
                    <Flame className="w-4 h-4 text-[#165DFC] dark:text-sky-300" />
                  </div>
                  <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                    {currentStreak}d
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-sky-200/80 tabular-nums">
                    Best: {bestStreak}d
                  </div>
                </button>
              )}
              {enabledWidgets.includes('stats') && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('streaks')}
                  className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/70 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    <span>7-Day Total</span>
                    <TrendingUp className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatMinutesCompact(weeklyStats.totalMinutes)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                    Avg {formatMinutesCompact(weeklyStats.averageDailyMinutes)}/d
                  </div>
                </button>
              )}
            </div>
          )}

          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Completed Today
              </h2>
              <span className="text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                {todaySessions.length} total
              </span>
            </div>

            {todaySessions.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-zinc-400">
                No completed sessions yet today. Start your timer to build momentum.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-zinc-800">
                {todaySessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                        {s.label || (s.mode === 'deep_focus' ? 'Deep Focus Block' : 'Focus Sprint')}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">
                        {s.blockedApps.length > 0
                          ? `${s.blockedApps.length} apps shielded`
                          : 'Standard timer'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                        {s.durationMinutes} min
                      </span>
                      <button
                        type="button"
                        onClick={() => void onDeleteSession(s.id)}
                        aria-label={`Remove ${s.durationMinutes} minute session`}
                        className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
