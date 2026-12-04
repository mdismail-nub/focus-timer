import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import { AvatarBadge } from './components/AvatarBadge';
import { DeepFocusFlow } from './components/DeepFocusFlow';
import { FloatingDock } from './components/FloatingDock';
import { FocusView } from './components/FocusView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { RankingsView } from './components/RankingsView';
import { SettingsView } from './components/SettingsView';
import { StreaksView } from './components/StreaksView';
import { ONBOARDING_INTERESTS } from './data/appsCatalog';
import type {
  BlockableApp,
  LeaderboardCompetitor,
  NavTab,
  SoundId,
  UserPreferences,
  UserProfile,
} from './types';
import { formatTimer, toLocalDateKey } from './utils/focusLogic';
import { soundEngine } from './utils/soundEngine';

function deriveDefaultLabel(profile: UserProfile): string {
  const firstInterest = profile.interests[0];
  const matched = ONBOARDING_INTERESTS.find((i) => i.id === firstInterest);
  return matched?.label || 'Deep Work';
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [competitors, setCompetitors] = useState<LeaderboardCompetitor[]>([]);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('focus');

  // Standard Focus Timer state
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [isBreakMode, setIsBreakMode] = useState<boolean>(false);
  const [sessionLabel, setSessionLabel] = useState<string>('Deep Work');
  const [completionSummary, setCompletionSummary] = useState<{
    durationMinutes: number;
    mode: 'focus' | 'deep_focus';
    label?: string;
  } | null>(null);

  // Deep Focus state
  const [deepFocusModalOpen, setDeepFocusModalOpen] = useState<boolean>(false);
  const [deepFocusActive, setDeepFocusActive] = useState<boolean>(false);
  const [deepFocusBlockedIds, setDeepFocusBlockedIds] = useState<string[]>([]);
  const [deepFocusDurationMinutes, setDeepFocusDurationMinutes] = useState<number>(50);
  const [deepFocusRemainingSeconds, setDeepFocusRemainingSeconds] = useState<number>(50 * 60);

  const authHeaders = useCallback(
    (includeJson = false): Record<string, string> => {
      const headers: Record<string, string> = {
        'X-Requested-With': 'MinimalFocus',
      };
      if (includeJson) headers['Content-Type'] = 'application/json';
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      return headers;
    },
    [authToken]
  );

  const applyTheme = useCallback((theme: UserPreferences['theme']) => {
    const root = document.documentElement;
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', useDark);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', useDark ? '#09090B' : '#FFFFFF');
    }
  }, []);

  const handleDemoLogin = useCallback(async () => {
    const res = await fetch('/api/auth/demo', {
      method: 'POST',
      headers: { 'X-Requested-With': 'MinimalFocus' },
    });
    if (!res.ok) throw new Error('Demo login failed');
    const data = await res.json();
    setUser(data.user);
    setCompetitors(data.competitors || []);
    setAuthToken(data.token || null);
    setSessionLabel(deriveDefaultLabel(data.user));
    setDurationMinutes(data.user.preferences.defaultDurationMinutes);
    setRemainingSeconds(data.user.preferences.defaultDurationMinutes * 60);
    applyTheme(data.user.preferences.theme);
  }, [applyTheme]);

  // Initial auth bootstrap + ?autostart=1 support
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    async function bootstrap() {
      try {
        const res = await fetch('/api/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            if (!cancelled) {
              setUser(data.user);
              setCompetitors(data.competitors || []);
              setSessionLabel(deriveDefaultLabel(data.user));
              setDurationMinutes(data.user.preferences.defaultDurationMinutes);
              setRemainingSeconds(data.user.preferences.defaultDurationMinutes * 60);
              applyTheme(data.user.preferences.theme);
            }
            return;
          }
        }
        if (autostart) {
          await handleDemoLogin();
        }
      } catch {
        // Ignore network failure during initial check
      } finally {
        if (!cancelled) setLoadingAuth(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [applyTheme, handleDemoLogin]);

  // Keep system theme listener synced
  useEffect(() => {
    if (!user) return;
    applyTheme(user.preferences.theme);
    if (user.preferences.theme !== 'system') return;

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applyTheme('system');
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [user, applyTheme]);

  const recordCompletedSession = useCallback(
    async (
      minutes: number,
      mode: 'focus' | 'deep_focus',
      blockedApps: string[] = [],
      labelOverride?: string
    ) => {
      const safeMinutes = Math.max(1, Math.round(minutes));
      const resolvedLabel =
        labelOverride || (mode === 'deep_focus' ? 'Deep Focus Block' : sessionLabel);
      soundEngine.stop();
      soundEngine.playCompletionChime();

      if (
        user?.preferences.notifications.sessionCompletion &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        new Notification('Minimal Focus Complete', {
          body: `You completed ${safeMinutes} minutes of ${
            mode === 'deep_focus' ? 'Deep Focus' : resolvedLabel
          }.`,
        });
      }

      try {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: authHeaders(true),
          body: JSON.stringify({
            durationMinutes: safeMinutes,
            mode,
            blockedApps,
            label: resolvedLabel,
            dateKey: toLocalDateKey(new Date()),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          if (Array.isArray(data.competitors)) {
            setCompetitors(data.competitors);
          }
        }
      } catch {
        // Offline resilient fallback: append locally in memory
        setUser((prev) =>
          prev
            ? {
                ...prev,
                sessions: [
                  {
                    id: `local-${Date.now()}`,
                    completedAt: new Date().toISOString(),
                    dateKey: toLocalDateKey(new Date()),
                    durationMinutes: safeMinutes,
                    mode,
                    blockedApps,
                    label: resolvedLabel,
                  },
                  ...prev.sessions,
                ],
              }
            : prev
        );
      }
    },
    [authHeaders, sessionLabel, user?.preferences.notifications.sessionCompletion]
  );

  // Use refs for latest callbacks inside timer intervals
  const recordSessionRef = useRef(recordCompletedSession);
  recordSessionRef.current = recordCompletedSession;

  const userRef = useRef(user);
  userRef.current = user;

  const sessionLabelRef = useRef(sessionLabel);
  sessionLabelRef.current = sessionLabel;

  // Main Focus Timer countdown tick
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setHasStarted(false);
          if (isBreakMode) {
            setIsBreakMode(false);
            const nextDuration = userRef.current?.preferences.defaultDurationMinutes ?? 25;
            setDurationMinutes(nextDuration);
            if (userRef.current?.preferences.autoNextSession) {
              setIsRunning(true);
              setHasStarted(true);
            }
            return nextDuration * 60;
          } else {
            const completedMins = durationMinutes;
            const label = sessionLabelRef.current;
            void recordSessionRef.current(completedMins, 'focus', [], label);
            setCompletionSummary({ durationMinutes: completedMins, mode: 'focus', label });
            return completedMins * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [isRunning, isBreakMode, durationMinutes]);

  // Deep Focus countdown tick
  useEffect(() => {
    if (!deepFocusActive) return;
    const id = window.setInterval(() => {
      setDeepFocusRemainingSeconds((prev) => {
        if (prev <= 1) {
          setDeepFocusActive(false);
          void recordSessionRef.current(
            deepFocusDurationMinutes,
            'deep_focus',
            deepFocusBlockedIds,
            'Deep Focus Block'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [deepFocusActive, deepFocusDurationMinutes, deepFocusBlockedIds]);

  // Ambient sound sync while timer or Deep Focus is running (without interrupting Settings sound previews)
  const wasFocusAudioActiveRef = useRef(false);
  useEffect(() => {
    if (!user) {
      soundEngine.stop();
      wasFocusAudioActiveRef.current = false;
      return;
    }
    const active = (isRunning && !isBreakMode) || deepFocusActive;
    if (active) {
      wasFocusAudioActiveRef.current = true;
      if (user.preferences.soundMuted) {
        soundEngine.stop();
      } else if (soundEngine.getCurrentSound() !== user.preferences.soundId) {
        soundEngine.start(
          user.preferences.soundId,
          user.preferences.soundVolume,
          user.preferences.soundMuted
        );
      } else {
        soundEngine.setVolume(user.preferences.soundVolume, user.preferences.soundMuted);
      }
    } else if (wasFocusAudioActiveRef.current) {
      wasFocusAudioActiveRef.current = false;
      soundEngine.stop();
    }
  }, [
    isRunning,
    isBreakMode,
    deepFocusActive,
    user?.id,
    user?.preferences.soundId,
    user?.preferences.soundVolume,
    user?.preferences.soundMuted,
  ]);

  const updateProfile = async (patch: Partial<UserProfile>) => {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: authHeaders(true),
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not update profile');
    }
    setUser(data.user);
  };

  const updatePreferences = async (patch: Partial<UserPreferences>) => {
    if (!user) return;
    const merged: UserPreferences = {
      ...user.preferences,
      ...patch,
      notifications: {
        ...user.preferences.notifications,
        ...(patch.notifications || {}),
      },
    };
    setUser({ ...user, preferences: merged });
    applyTheme(merged.theme);
    if (!hasStarted && !isRunning && patch.defaultDurationMinutes) {
      setDurationMinutes(patch.defaultDurationMinutes);
      setRemainingSeconds(patch.defaultDurationMinutes * 60);
    }

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: authHeaders(true),
        body: JSON.stringify({ preferences: merged }),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch {
      // Keep optimistic state if offline
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        if (Array.isArray(data.competitors)) {
          setCompetitors(data.competitors);
        }
        return;
      }
    } catch {
      // Fallback to local state removal if offline
    }
    setUser((prev) =>
      prev ? { ...prev, sessions: prev.sessions.filter((s) => s.id !== sessionId) } : prev
    );
  };

  const handleRefreshLeaderboard = async () => {
    const res = await fetch('/api/leaderboard', {
      headers: authHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.competitors)) {
        setCompetitors(data.competitors);
      }
    }
  };

  const handleRemoveCustomApp = async (appId: string) => {
    if (!user) return;
    const next = (user.customBlockedApps || []).filter((a) => a.id !== appId);
    await updateProfile({ customBlockedApps: next });
  };

  const handleToggleMute = () => {
    if (!user) return;
    const nextMuted = !user.preferences.soundMuted;
    void updatePreferences({ soundMuted: nextMuted });
    if (nextMuted) {
      soundEngine.stop();
    } else if (isRunning || deepFocusActive) {
      soundEngine.start(user.preferences.soundId, user.preferences.soundVolume, false);
    }
  };

  const handleLogout = async () => {
    soundEngine.stop();
    setIsRunning(false);
    setDeepFocusActive(false);
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: authHeaders(),
    }).catch(() => {});
    setUser(null);
    setAuthToken(null);
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-white dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-500 dark:text-zinc-400">
          Loading Minimal Focus...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <OnboardingFlow
          onAuthenticated={(signedUser, token) => {
            setUser(signedUser);
            if (token) setAuthToken(token);
            setSessionLabel(deriveDefaultLabel(signedUser));
            setDurationMinutes(signedUser.preferences.defaultDurationMinutes);
            setRemainingSeconds(signedUser.preferences.defaultDurationMinutes * 60);
            applyTheme(signedUser.preferences.theme);
            // Fetch leaderboard competitors cleanly
            fetch('/api/leaderboard')
              .then((r) => r.json())
              .then((d) => {
                if (Array.isArray(d.competitors)) setCompetitors(d.competitors);
              })
              .catch(() => {});
          }}
          onDemoLogin={handleDemoLogin}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 transition-colors">
      <OfflineIndicator />

      {/* Compact Mobile-First Header */}
      <header className="sticky top-0 z-30 bg-[#F7F9FC]/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-slate-200/60 dark:border-zinc-800/70 pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('focus')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span className="w-8 h-8 rounded-xl bg-[#BCE2FA] flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-[#17191C]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C12.8 9.2 14.8 11.2 22 12C14.8 12.8 12.8 14.8 12 22C11.2 14.8 9.2 12.8 2 12C9.2 11.2 11.2 9.2 12 2Z" />
              </svg>
            </span>
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap">
              Minimal Focus
            </span>
          </button>

          <div className="flex items-center gap-2.5">
            {deepFocusActive && (
              <button
                type="button"
                onClick={() => setDeepFocusModalOpen(true)}
                className="min-h-[36px] px-3 rounded-full bg-[#1D6BFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{formatTimer(deepFocusRemainingSeconds)}</span>
              </button>
            )}
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Open settings and profile"
              className="rounded-full hover:opacity-90 transition cursor-pointer"
            >
              <AvatarBadge
                avatarId={user.avatarId}
                name={`${user.firstName} ${user.lastName}`}
                size="sm"
              />
            </button>
          </div>
        </div>
      </header>

      <main>
        {activeTab === 'focus' && (
          <FocusView
            user={user}
            durationMinutes={durationMinutes}
            remainingSeconds={remainingSeconds}
            isRunning={isRunning}
            hasStarted={hasStarted}
            isBreakMode={isBreakMode}
            sessionLabel={sessionLabel}
            completionSummary={completionSummary}
            onChangeSessionLabel={setSessionLabel}
            onSelectPreset={(mins) => {
              setIsBreakMode(false);
              setCompletionSummary(null);
              setDurationMinutes(mins);
              setRemainingSeconds(mins * 60);
              setHasStarted(false);
              setIsRunning(false);
            }}
            onStart={() => {
              setCompletionSummary(null);
              setHasStarted(true);
              setIsRunning(true);
            }}
            onPause={() => setIsRunning(false)}
            onReset={() => {
              setIsRunning(false);
              setHasStarted(false);
              setIsBreakMode(false);
              setRemainingSeconds(durationMinutes * 60);
            }}
            onCompleteEarly={() => {
              setIsRunning(false);
              setHasStarted(false);
              const elapsedMins = Math.max(
                1,
                Math.round((durationMinutes * 60 - remainingSeconds) / 60) || durationMinutes
              );
              const loggedMinutes = elapsedMins >= 1 ? elapsedMins : durationMinutes;
              void recordCompletedSession(loggedMinutes, 'focus', [], sessionLabel);
              setCompletionSummary({
                durationMinutes: loggedMinutes,
                mode: 'focus',
                label: sessionLabel,
              });
              setRemainingSeconds(durationMinutes * 60);
            }}
            onDeleteSession={handleDeleteSession}
            onOpenDeepFocus={() => setDeepFocusModalOpen(true)}
            onNavigateTab={setActiveTab}
            onDismissCompletion={() => setCompletionSummary(null)}
            onStartBreak={() => {
              const breakMins = user.preferences.breakDurationMinutes || 5;
              setCompletionSummary(null);
              setIsBreakMode(true);
              setDurationMinutes(breakMins);
              setRemainingSeconds(breakMins * 60);
              setHasStarted(true);
              setIsRunning(true);
            }}
            onStartAnother={() => {
              const nextMins = user.preferences.defaultDurationMinutes || 25;
              setCompletionSummary(null);
              setIsBreakMode(false);
              setDurationMinutes(nextMins);
              setRemainingSeconds(nextMins * 60);
              setHasStarted(true);
              setIsRunning(true);
            }}
            onChangeSound={(soundId: SoundId) => {
              void updatePreferences({ soundId, soundMuted: false });
              if (isRunning || deepFocusActive) {
                soundEngine.start(soundId, user.preferences.soundVolume, false);
              } else {
                soundEngine.preview(soundId, user.preferences.soundVolume);
              }
            }}
            onToggleMute={handleToggleMute}
          />
        )}

        {activeTab === 'streaks' && (
          <StreaksView user={user} onDeleteSession={handleDeleteSession} />
        )}

        {activeTab === 'rankings' && (
          <RankingsView
            user={user}
            competitors={competitors}
            onRefreshLeaderboard={handleRefreshLeaderboard}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={user}
            onUpdateProfile={updateProfile}
            onUpdatePreferences={updatePreferences}
            onLogout={handleLogout}
          />
        )}
      </main>

      <FloatingDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenDeepFocus={() => setDeepFocusModalOpen(true)}
        isDeepFocusActive={deepFocusActive}
      />

      <DeepFocusFlow
        isOpen={deepFocusModalOpen}
        customApps={user.customBlockedApps || []}
        isActiveSession={deepFocusActive}
        activeBlockedAppIds={deepFocusBlockedIds}
        activeRemainingSeconds={deepFocusRemainingSeconds}
        activeDurationMinutes={deepFocusDurationMinutes}
        soundMuted={user.preferences.soundMuted}
        onClose={() => setDeepFocusModalOpen(false)}
        onAddCustomApp={async (newApp: BlockableApp) => {
          const next = [...(user.customBlockedApps || []), newApp];
          await updateProfile({ customBlockedApps: next });
        }}
        onRemoveCustomApp={handleRemoveCustomApp}
        onStartDeepFocus={(appIds, mins) => {
          setDeepFocusBlockedIds(appIds);
          setDeepFocusDurationMinutes(mins);
          setDeepFocusRemainingSeconds(mins * 60);
          setDeepFocusActive(true);
        }}
        onCompleteDeepFocus={async () => {
          setDeepFocusActive(false);
          const elapsed = Math.max(
            1,
            Math.round((deepFocusDurationMinutes * 60 - deepFocusRemainingSeconds) / 60) ||
              deepFocusDurationMinutes
          );
          const logged = elapsed >= 1 ? elapsed : deepFocusDurationMinutes;
          await recordCompletedSession(logged, 'deep_focus', deepFocusBlockedIds, 'Deep Focus Block');
          return logged;
        }}
        onCancelDeepFocus={() => {
          setDeepFocusActive(false);
          soundEngine.stop();
        }}
        onToggleMute={handleToggleMute}
      />
    </div>
  );
}
