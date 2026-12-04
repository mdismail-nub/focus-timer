import React, { useEffect, useState } from 'react';
import {
  Bell,
  Code2,
  Flame,
  LayoutGrid,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Play,
  Sliders,
  Square,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AVATAR_PRESETS, FOCUS_SOUNDS, ONBOARDING_INTERESTS, WIDGET_OPTIONS } from '../data/appsCatalog';
import type {
  NotificationSettings,
  SoundId,
  ThemePreference,
  UserPreferences,
  UserProfile,
  WidgetId,
} from '../types';
import { calculateDailyProgress, calculateStreaks, computeWeeklyStats, formatMinutesCompact, toLocalDateKey } from '../utils/focusLogic';
import { soundEngine } from '../utils/soundEngine';
import { AvatarBadge } from './AvatarBadge';
import { NativeCodeModal } from './NativeCodeModal';
import { PWAInstallButton } from './PWAControls';

interface SettingsViewProps {
  user: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  onLogout: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  onUpdateProfile,
  onUpdatePreferences,
  onLogout,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [username, setUsername] = useState(user.username);
  const [email, setEmail] = useState(user.email);
  const [avatarId, setAvatarId] = useState(user.avatarId);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [showNativeModal, setShowNativeModal] = useState(false);
  const [playingSound, setPlayingSound] = useState<SoundId | null>(soundEngine.getCurrentSound());
  const [testToast, setTestToast] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    return soundEngine.subscribe((active) => setPlayingSound(active));
  }, []);

  const todayKey = toLocalDateKey(new Date());
  const todayMinutes = user.sessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const { percent } = calculateDailyProgress(todayMinutes, user.preferences.dailyGoalMinutes);
  const { currentStreak } = calculateStreaks(user.sessions);
  const weekly = computeWeeklyStats(user.sessions);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!firstName.trim() || !lastName.trim() || !username.trim()) {
      setProfileError('Name and username cannot be empty.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileError('Please enter a valid email address.');
      return;
    }
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        email: email.trim(),
        avatarId,
      });
      setEditingProfile(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleInterest = (interestId: string) => {
    const exists = user.interests.includes(interestId);
    const next = exists
      ? user.interests.filter((id) => id !== interestId)
      : [...user.interests, interestId];
    void onUpdateProfile({ interests: next });
  };

  const toggleWidget = (widgetId: WidgetId) => {
    const current = user.preferences.enabledWidgets;
    const next = current.includes(widgetId)
      ? current.filter((w) => w !== widgetId)
      : [...current, widgetId];
    void onUpdatePreferences({ enabledWidgets: next });
  };

  const toggleNotification = (key: keyof NotificationSettings) => {
    void onUpdatePreferences({
      notifications: {
        ...user.preferences.notifications,
        [key]: !user.preferences.notifications[key],
      },
    });
  };

  const handleTestNotification = async () => {
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'default') {
        const perm = await Notification.requestPermission();
        setNotificationPermission(perm);
      }
      if (Notification.permission === 'granted') {
        new Notification('Minimal Focus Reminder', {
          body: `Current streak: ${currentStreak} days · Daily goal ${percent}% complete.`,
        });
      }
    }
    setTestToast(`Reminder preview sent (${currentStreak}d streak · ${percent}% daily goal).`);
    window.setTimeout(() => setTestToast(null), 3200);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Settings &amp; Personalisation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
            Profile, theme, focus sounds, home-screen widgets, and native mobile modules
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          {/* Profile Section */}
          <section
            aria-label="Profile"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <AvatarBadge
                  avatarId={user.avatarId}
                  name={`${user.firstName} ${user.lastName}`}
                  size="lg"
                />
                <div className="min-w-0">
                  <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 truncate">
                    {user.firstName} {user.lastName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                    @{user.username}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFirstName(user.firstName);
                  setLastName(user.lastName);
                  setUsername(user.username);
                  setEmail(user.email);
                  setAvatarId(user.avatarId);
                  setProfileError(null);
                  setEditingProfile((prev) => !prev);
                }}
                className="min-h-[44px] px-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-xs font-semibold text-slate-800 dark:text-zinc-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editingProfile ? 'Cancel' : 'Edit Profile'}</span>
              </button>
            </div>

            {editingProfile && (
              <form onSubmit={handleSaveProfile} className="mt-5 pt-5 border-t border-slate-100 dark:border-zinc-800 space-y-3.5">
                <div className="flex flex-wrap gap-2">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarId(preset.id)}
                      aria-label={`Select ${preset.label} avatar`}
                      className={`w-11 h-11 rounded-full border-2 transition cursor-pointer ${
                        avatarId === preset.id
                          ? 'border-slate-900 dark:border-white scale-105'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: preset.bg }}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-first" className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                      First Name
                    </label>
                    <input
                      id="edit-first"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-last" className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                      Last Name
                    </label>
                    <input
                      id="edit-last"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-username" className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                      Username
                    </label>
                    <input
                      id="edit-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="edit-email" className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                      Email
                    </label>
                    <input
                      id="edit-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm outline-none"
                    />
                  </div>
                </div>

                {profileError && (
                  <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {profileError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full min-h-[46px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            )}

            {/* Editable Focus Interests */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-2.5">
                Your Focus Interests
              </div>
              <div className="flex flex-wrap gap-2">
                {ONBOARDING_INTERESTS.map((interest) => {
                  const active = user.interests.includes(interest.id);
                  return (
                    <button
                      key={interest.id}
                      type="button"
                      onClick={() => toggleInterest(interest.id)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-[#BCE2FA] text-[#17191C] font-semibold'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                      }`}
                    >
                      <span aria-hidden="true">{interest.emoji}</span>
                      <span>{interest.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <PWAInstallButton variant="compact" />
              <button
                type="button"
                onClick={() => void onLogout()}
                className="min-h-[44px] px-4 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </section>

          {/* Appearance */}
          <section
            aria-label="Appearance"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6"
          >
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50 mb-4">
              Appearance
            </h2>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-zinc-800">
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = user.preferences.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void onUpdatePreferences({ theme: opt.id as ThemePreference })}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Focus Preferences */}
          <section
            aria-label="Focus preferences"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Focus Preferences
              </h2>
              <Sliders className="w-4 h-4 text-slate-400" />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-zinc-400 mb-2">
                <span>Default Timer Duration</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {user.preferences.defaultDurationMinutes} min
                </span>
              </div>
              <div className="flex gap-2">
                {[15, 25, 45, 50, 90].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => void onUpdatePreferences({ defaultDurationMinutes: mins })}
                    className={`flex-1 min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition cursor-pointer ${
                      user.preferences.defaultDurationMinutes === mins
                        ? 'bg-[#BCE2FA] text-[#17191C]'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-zinc-400 mb-2">
                <span>Daily Focus Goal</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatMinutesCompact(user.preferences.dailyGoalMinutes)}
                </span>
              </div>
              <div className="flex gap-2">
                {[30, 60, 120, 180, 240].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => void onUpdatePreferences({ dailyGoalMinutes: mins })}
                    className={`flex-1 min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition cursor-pointer ${
                      user.preferences.dailyGoalMinutes === mins
                        ? 'bg-[#BCE2FA] text-[#17191C]'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    {formatMinutesCompact(mins)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-zinc-400 mb-2">
                <span>Break Duration</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {user.preferences.breakDurationMinutes} min
                </span>
              </div>
              <div className="flex gap-2">
                {[5, 10, 15].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => void onUpdatePreferences({ breakDurationMinutes: mins })}
                    className={`flex-1 min-h-[44px] rounded-xl text-xs font-semibold tabular-nums transition cursor-pointer ${
                      user.preferences.breakDurationMinutes === mins
                        ? 'bg-[#BCE2FA] text-[#17191C]'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                  Automatic Next Session
                </div>
                <div className="text-xs text-slate-500 dark:text-zinc-400">
                  Auto-start next sprint after break ends
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={user.preferences.autoNextSession}
                aria-label="Automatic next session"
                onClick={() =>
                  void onUpdatePreferences({ autoNextSession: !user.preferences.autoNextSession })
                }
                className="min-h-[44px] min-w-[52px] flex items-center justify-end cursor-pointer"
              >
                <span
                  className={`w-12 h-7 rounded-full p-1 transition flex items-center ${
                    user.preferences.autoNextSession ? 'bg-[#1D6BFF]' : 'bg-slate-200 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      user.preferences.autoNextSession ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            </div>
          </section>
        </div>

        <div className="lg:col-span-6 space-y-6">
          {/* Focus Sounds */}
          <section
            aria-label="Focus sounds"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Focus Sounds
              </h2>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !user.preferences.soundMuted;
                  if (nextMuted) soundEngine.stop();
                  void onUpdatePreferences({ soundMuted: nextMuted });
                }}
                className="min-h-[44px] px-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {user.preferences.soundMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Sound Enabled</span>
                  </>
                )}
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {FOCUS_SOUNDS.map((sound) => {
                const selected = user.preferences.soundId === sound.id;
                const isPreviewing = playingSound === sound.id;
                return (
                  <div key={sound.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdatePreferences({
                          soundId: sound.id as SoundId,
                          soundMuted: false,
                        })
                      }
                      className="flex-1 text-left cursor-pointer min-h-[44px] flex flex-col justify-center"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                        {sound.name}
                        {selected && (
                          <span className="ml-2 text-xs font-semibold text-[#165DFC] dark:text-sky-400">
                            Selected
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">
                        {sound.description}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => soundEngine.togglePreview(sound.id, user.preferences.soundVolume)}
                      aria-label={isPreviewing ? `Stop ${sound.name} preview` : `Preview ${sound.name}`}
                      className={`min-h-[44px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                        isPreviewing
                          ? 'bg-[#17191C] dark:bg-white text-white dark:text-[#17191C]'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {isPreviewing ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          <span>Preview</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <label htmlFor="sound-volume" className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 mb-1.5">
                <span>Ambient Volume</span>
                <span className="tabular-nums font-semibold">
                  {Math.round(user.preferences.soundVolume * 100)}%
                </span>
              </label>
              <input
                id="sound-volume"
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={user.preferences.soundVolume}
                onChange={(e) => {
                  const vol = Number(e.target.value);
                  soundEngine.setVolume(vol, user.preferences.soundMuted);
                  void onUpdatePreferences({ soundVolume: vol });
                }}
                className="w-full min-h-[44px] accent-[#1D6BFF]"
              />
            </div>
          </section>

          {/* Home-Screen Widgets Customization & Live Preview */}
          <section
            aria-label="Widgets"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                  Widgets
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Customize live widgets displayed on your Focus screen
                </p>
              </div>
              <LayoutGrid className="w-4 h-4 text-slate-400" />
            </div>

            {/* Live Widget Preview Strip */}
            <div className="grid grid-cols-2 gap-3">
              {user.preferences.enabledWidgets.includes('timer') && (
                <div className="rounded-2xl bg-[#BCE2FA] text-[#17191C] p-4">
                  <div className="text-[11px] font-semibold opacity-75">Timer Widget</div>
                  <div className="mt-2 text-2xl font-mono font-bold tabular-nums">
                    {user.preferences.defaultDurationMinutes}:00
                  </div>
                </div>
              )}
              {user.preferences.enabledWidgets.includes('daily_progress') && (
                <div className="rounded-2xl bg-slate-100 dark:bg-zinc-800 p-4">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                    Daily Progress
                  </div>
                  <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                    {percent}%
                  </div>
                </div>
              )}
              {user.preferences.enabledWidgets.includes('streak') && (
                <div className="rounded-2xl bg-[#17191C] text-white dark:bg-zinc-800 p-4">
                  <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <Flame className="w-3 h-3 text-[#BCE2FA]" /> Streak
                  </div>
                  <div className="mt-2 text-2xl font-display font-bold tabular-nums">
                    {currentStreak}d
                  </div>
                </div>
              )}
              {user.preferences.enabledWidgets.includes('stats') && (
                <div className="rounded-2xl bg-slate-100 dark:bg-zinc-800 p-4">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                    Weekly Total
                  </div>
                  <div className="mt-2 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatMinutesCompact(weekly.totalMinutes)}
                  </div>
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {WIDGET_OPTIONS.map((widget) => {
                const enabled = user.preferences.enabledWidgets.includes(widget.id);
                return (
                  <div key={widget.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                        {widget.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-zinc-400">
                        {widget.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${widget.name}`}
                      onClick={() => toggleWidget(widget.id)}
                      className="min-h-[44px] min-w-[52px] flex items-center justify-end shrink-0 cursor-pointer"
                    >
                      <span
                        className={`w-12 h-7 rounded-full p-1 transition flex items-center ${
                          enabled ? 'bg-[#1D6BFF]' : 'bg-slate-200 dark:bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Notifications */}
          <section
            aria-label="Notifications"
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-2"
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-400" />
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                  Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleTestNotification()}
                className="min-h-[44px] px-4 rounded-full bg-[#BCE2FA] text-[#17191C] text-xs font-semibold cursor-pointer"
              >
                {notificationPermission === 'default' ? 'Enable & Test' : 'Test Alert'}
              </button>
            </div>

            {testToast && (
              <div
                role="status"
                className="rounded-2xl bg-slate-100 dark:bg-zinc-800 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-zinc-100"
              >
                {testToast}
              </div>
            )}

            {(
              [
                { key: 'sessionCompletion', label: 'Session completion reminders' },
                { key: 'dailyGoal', label: 'Daily goal reminders' },
                { key: 'streakReminder', label: 'Streak reminders' },
                { key: 'leaderboardUpdates', label: 'Leaderboard updates' },
              ] as const
            ).map((item) => {
              const checked = user.preferences.notifications[item.key];
              return (
                <div key={item.key} className="py-1 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-800 dark:text-zinc-200">
                    {item.label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={item.label}
                    onClick={() => toggleNotification(item.key)}
                    className="min-h-[44px] min-w-[52px] flex items-center justify-end shrink-0 cursor-pointer"
                  >
                    <span
                      className={`w-12 h-7 rounded-full p-1 transition flex items-center ${
                        checked ? 'bg-[#1D6BFF]' : 'bg-slate-200 dark:bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                          checked ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                </div>
              );
            })}
          </section>

          {/* Native Swift & Kotlin Capabilities Explorer */}
          <section
            aria-label="Native mobile modules"
            className="rounded-3xl bg-[#17191C] text-white dark:bg-zinc-900 dark:border dark:border-zinc-800 p-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <h2 className="text-base font-display font-bold">
                Native Swift &amp; Kotlin Modules
              </h2>
              <p className="mt-1 text-xs text-slate-300 max-w-sm">
                Inspect the native iOS (SwiftUI, FamilyControls, WidgetKit) and Android (Jetpack Compose, AccessibilityService, Glance) source files.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNativeModal(true)}
              className="min-h-[44px] px-4 rounded-full bg-[#BCE2FA] text-[#17191C] text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-95 transition cursor-pointer"
            >
              <Code2 className="w-4 h-4" />
              <span>View Swift &amp; Kotlin</span>
            </button>
          </section>
        </div>
      </div>

      <NativeCodeModal isOpen={showNativeModal} onClose={() => setShowNativeModal(false)} />
    </div>
  );
};
