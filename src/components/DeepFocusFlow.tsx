import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Lock,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DEFAULT_BLOCKABLE_APPS } from '../data/appsCatalog';
import type { AppCategory, BlockableApp } from '../types';
import { formatTimer } from '../utils/focusLogic';

type DeepFocusStage = 'select' | 'review' | 'active' | 'complete';

interface DeepFocusFlowProps {
  isOpen: boolean;
  customApps: BlockableApp[];
  isActiveSession: boolean;
  activeBlockedAppIds: string[];
  activeRemainingSeconds: number;
  activeDurationMinutes: number;
  soundMuted: boolean;
  onClose: () => void;
  onAddCustomApp: (app: BlockableApp) => Promise<void>;
  onRemoveCustomApp: (appId: string) => Promise<void>;
  onStartDeepFocus: (appIds: string[], durationMinutes: number) => void;
  onCompleteDeepFocus: () => Promise<number>;
  onCancelDeepFocus: () => void;
  onToggleMute: () => void;
}

const CATEGORIES: AppCategory[] = ['Social Media', 'Entertainment', 'Communication', 'Other'];
const PRESET_DURATIONS = [25, 50, 90];

export const DeepFocusFlow: React.FC<DeepFocusFlowProps> = ({
  isOpen,
  customApps,
  isActiveSession,
  activeBlockedAppIds,
  activeRemainingSeconds,
  activeDurationMinutes,
  soundMuted,
  onClose,
  onAddCustomApp,
  onRemoveCustomApp,
  onStartDeepFocus,
  onCompleteDeepFocus,
  onCancelDeepFocus,
  onToggleMute,
}) => {
  const [stage, setStage] = useState<DeepFocusStage>(isActiveSession ? 'active' : 'select');
  const [selectedIds, setSelectedIds] = useState<string[]>(['instagram', 'tiktok', 'youtube']);
  const [durationMinutes, setDurationMinutes] = useState<number>(50);
  const [customDurationText, setCustomDurationText] = useState<string>('50');
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [customAppName, setCustomAppName] = useState('');
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [completedMinutes, setCompletedMinutes] = useState<number>(0);
  const [previewBlockedApp, setPreviewBlockedApp] = useState<BlockableApp | null>(null);

  if (!isOpen) return null;

  const allApps: BlockableApp[] = [...DEFAULT_BLOCKABLE_APPS, ...customApps];
  const currentStage: DeepFocusStage = isActiveSession ? 'active' : stage === 'active' ? 'select' : stage;

  const toggleApp = (id: string) => {
    setSelectionError(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleCategoryAll = (category: AppCategory) => {
    setSelectionError(null);
    const catIds = allApps.filter((a) => a.category === category).map((a) => a.id);
    const allSelected = catIds.length > 0 && catIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !catIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...catIds])));
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customAppName.trim();
    if (!clean) return;
    const newApp: BlockableApp = {
      id: `custom-${clean.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`,
      name: clean.slice(0, 32),
      category: 'Other',
      bundleOrPackage: `custom.${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      accentBg: 'bg-sky-50 dark:bg-sky-950/50',
      accentText: 'text-sky-700 dark:text-sky-300',
      isCustom: true,
    };
    await onAddCustomApp(newApp);
    setSelectedIds((prev) => [...prev, newApp.id]);
    setCustomAppName('');
  };

  const proceedToReview = () => {
    if (selectedIds.length === 0) {
      setSelectionError('Select at least one app to shield during Deep Focus.');
      return;
    }
    if (isCustomDuration) {
      const parsed = Number(customDurationText);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 360) {
        setSelectionError('Enter a custom duration between 1 and 360 minutes.');
        return;
      }
      setDurationMinutes(Math.round(parsed));
    }
    setSelectionError(null);
    setStage('review');
  };

  const handleLaunch = () => {
    setPreviewBlockedApp(null);
    onStartDeepFocus(selectedIds, durationMinutes);
    setStage('active');
  };

  const handleFinishSession = async () => {
    setPreviewBlockedApp(null);
    const logged = await onCompleteDeepFocus();
    setCompletedMinutes(logged);
    setStage('complete');
  };

  const selectedApps = allApps.filter((a) =>
    (currentStage === 'active' ? activeBlockedAppIds : selectedIds).includes(a.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deep-focus-heading"
    >
      <div className="w-full max-w-xl max-h-[92vh] rounded-t-[32px] sm:rounded-[32px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#1D6BFF] text-white flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 id="deep-focus-heading" className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
                Deep Focus Mode
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {currentStage === 'select' && 'Choose distracting apps and duration'}
                {currentStage === 'review' && 'Review shielded apps before locking'}
                {currentStage === 'active' && 'Shield active — distractions blocked'}
                {currentStage === 'complete' && 'Deep Focus session recorded'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Deep Focus"
            className="w-11 h-11 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {currentStage === 'select' && (
            <>
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
                  Blocking Duration
                </h3>
                <div className="flex flex-wrap gap-2">
                  {PRESET_DURATIONS.map((mins) => {
                    const active = !isCustomDuration && durationMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setIsCustomDuration(false);
                          setDurationMinutes(mins);
                        }}
                        className={`min-h-[44px] px-4 rounded-full text-sm font-semibold tabular-nums transition cursor-pointer ${
                          active
                            ? 'bg-[#17191C] dark:bg-white text-white dark:text-[#17191C]'
                            : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        {mins} min
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setIsCustomDuration(true)}
                    className={`min-h-[44px] px-4 rounded-full text-sm font-semibold transition cursor-pointer ${
                      isCustomDuration
                        ? 'bg-[#17191C] dark:bg-white text-white dark:text-[#17191C]'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                    }`}
                  >
                    Custom
                  </button>
                </div>

                {isCustomDuration && (
                  <div className="mt-3 flex items-center gap-2">
                    <label htmlFor="deep-custom-mins" className="text-xs text-slate-600 dark:text-zinc-400">
                      Minutes:
                    </label>
                    <input
                      id="deep-custom-mins"
                      type="number"
                      min={1}
                      max={360}
                      value={customDurationText}
                      onChange={(e) => setCustomDurationText(e.target.value)}
                      className="w-24 min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm font-semibold tabular-nums outline-none"
                    />
                  </div>
                )}
              </div>

              {CATEGORIES.map((category) => {
                const appsInCat = allApps.filter((a) => a.category === category);
                const selectedInCat = appsInCat.filter((a) => selectedIds.includes(a.id)).length;
                const allSelected = appsInCat.length > 0 && selectedInCat === appsInCat.length;
                return (
                  <div key={category}>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                        {category} ({selectedInCat}/{appsInCat.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => toggleCategoryAll(category)}
                        className="min-h-[44px] px-3 text-xs font-semibold text-[#165DFC] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        {allSelected ? 'Clear all' : 'Select all'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {appsInCat.map((app) => {
                        const checked = selectedIds.includes(app.id);
                        return (
                          <div key={app.id} className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleApp(app.id)}
                              aria-pressed={checked}
                              className={`flex-1 min-h-[52px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                                checked
                                  ? 'bg-[#BCE2FA]/45 border-sky-400 dark:bg-sky-900/35 dark:border-sky-500'
                                  : 'bg-slate-50 dark:bg-zinc-800/70 border-transparent hover:bg-slate-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${app.accentBg} ${app.accentText}`}
                                >
                                  {app.name.slice(0, 2).toUpperCase()}
                                </span>
                                <span className="text-sm font-medium text-slate-900 dark:text-zinc-100 truncate">
                                  {app.name}
                                </span>
                              </div>
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-[#1D6BFF] text-white'
                                    : 'bg-slate-200 dark:bg-zinc-700 text-transparent'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            </button>
                            {app.isCustom && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedIds((prev) => prev.filter((id) => id !== app.id));
                                  void onRemoveCustomApp(app.id);
                                }}
                                aria-label={`Remove custom app ${app.name}`}
                                className="min-h-[44px] min-w-[44px] rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Custom app input */}
              <form onSubmit={handleAddCustom} className="pt-2">
                <label htmlFor="custom-app-input" className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-2">
                  Add Custom App
                </label>
                <div className="flex gap-2">
                  <input
                    id="custom-app-input"
                    type="text"
                    value={customAppName}
                    onChange={(e) => setCustomAppName(e.target.value)}
                    placeholder="e.g. Reddit, Discord, Slack"
                    className="flex-1 min-h-[46px] px-4 rounded-2xl bg-slate-100 dark:bg-zinc-800 text-sm outline-none border border-transparent focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="min-h-[46px] px-4 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {selectionError && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {selectionError}
                </p>
              )}
            </>
          )}

          {currentStage === 'review' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#BCE2FA]/45 dark:bg-sky-900/35 p-5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-600 dark:text-sky-200">
                    Deep Focus Duration
                  </div>
                  <div className="mt-1 text-2xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                    {durationMinutes} minutes
                  </div>
                </div>
                <Lock className="w-7 h-7 text-[#165DFC] dark:text-sky-300" />
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
                  Selected Applications ({selectedApps.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-800 px-4">
                  {selectedApps.map((app) => (
                    <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${app.accentBg} ${app.accentText}`}
                        >
                          {app.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-sm font-medium text-slate-900 dark:text-zinc-100">
                            {app.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-zinc-400">
                            {app.category}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                        Shielded
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStage === 'active' && (
            <div className="py-3 flex flex-col items-center text-center">
              {previewBlockedApp ? (
                <div className="w-full rounded-3xl bg-[#17191C] text-white p-6 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#BCE2FA] text-[#17191C] flex items-center justify-center mx-auto">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-display font-bold">
                    {previewBlockedApp.name} is Shielded
                  </h3>
                  <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                    Deep Focus is blocking {previewBlockedApp.name} for the next{' '}
                    <span className="font-mono font-semibold text-white">
                      {formatTimer(activeRemainingSeconds)}
                    </span>
                    . Stay locked in!
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewBlockedApp(null)}
                    className="min-h-[44px] px-6 rounded-full bg-[#BCE2FA] text-[#17191C] text-xs font-semibold cursor-pointer"
                  >
                    Return to Deep Focus
                  </button>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-[#1D6BFF] text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <div className="mt-4 text-xs font-semibold text-[#165DFC] dark:text-sky-400">
                    Blocking Status: Active Shield
                  </div>
                  <div
                    data-testid="deep-focus-timer"
                    className="mt-2 text-5xl font-mono font-semibold tabular-nums text-slate-900 dark:text-zinc-50"
                  >
                    {formatTimer(activeRemainingSeconds)}
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
                    {selectedApps.length} distracting {selectedApps.length === 1 ? 'app' : 'apps'} shielded · tap any app to preview shield
                  </p>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="mt-4 min-h-[44px] px-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {soundMuted ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>Sound Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>Focus Sound Active</span>
                      </>
                    )}
                  </button>

                  <div className="mt-5 w-full grid grid-cols-2 gap-2 text-left">
                    {selectedApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => setPreviewBlockedApp(app)}
                        className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-zinc-200 truncate">
                          {app.name}
                        </span>
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {currentStage === 'complete' && (
            <div className="py-6 flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-full bg-[#BCE2FA] text-[#17191C] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="mt-4 text-2xl font-display font-bold text-slate-900 dark:text-zinc-50">
                Deep Focus Complete
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
                {completedMinutes} distraction-free minutes added to your daily streak and rankings.
              </p>
            </div>
          )}
        </div>

        {/* Sticky footer actions */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0 pb-safe">
          {currentStage === 'select' && (
            <button
              type="button"
              onClick={proceedToReview}
              className="w-full min-h-[50px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold hover:opacity-95 transition cursor-pointer"
            >
              Review {selectedIds.length} Selected ({isCustomDuration ? `${customDurationText}m` : `${durationMinutes}m`})
            </button>
          )}

          {currentStage === 'review' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStage('select')}
                className="min-h-[50px] px-6 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-sm font-semibold cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={handleLaunch}
                className="flex-1 min-h-[50px] rounded-full bg-[#1D6BFF] text-white text-sm font-semibold hover:brightness-105 transition cursor-pointer"
              >
                Activate Deep Focus
              </button>
            </div>
          )}

          {currentStage === 'active' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setPreviewBlockedApp(null);
                  onCancelDeepFocus();
                  setStage('select');
                }}
                className="min-h-[50px] px-6 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-sm font-semibold cursor-pointer"
              >
                End Early
              </button>
              <button
                type="button"
                onClick={() => void handleFinishSession()}
                className="flex-1 min-h-[50px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold cursor-pointer"
              >
                Complete &amp; Log Session
              </button>
            </div>
          )}

          {currentStage === 'complete' && (
            <button
              type="button"
              onClick={() => {
                setStage('select');
                onClose();
              }}
              className="w-full min-h-[50px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] text-sm font-semibold cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
