import React from 'react';
import { Flame, Settings, Shield, Timer, Trophy } from 'lucide-react';
import type { NavTab } from '../types';

interface FloatingDockProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenDeepFocus: () => void;
  isDeepFocusActive?: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'streaks', label: 'Streaks', icon: Flame },
  { id: 'rankings', label: 'Rankings', icon: Trophy },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onSelectTab,
  onOpenDeepFocus,
  isDeepFocusActive = false,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3 pb-safe max-w-full"
    >
      {/* Frosted glass pill dock inspired by reference */}
      <div className="flex items-center gap-1 rounded-full bg-white/92 dark:bg-zinc-900/92 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-[0_12px_36px_rgba(15,23,42,0.10)] p-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex items-center justify-center gap-2 rounded-full transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 px-4'
                  : 'min-w-[44px] px-3 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-[19px] h-[19px] shrink-0" />
              {isActive && (
                <span className="text-[13px] font-semibold tracking-tight">{item.label}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Adjacent circular vibrant blue action button */}
      <button
        type="button"
        onClick={onOpenDeepFocus}
        aria-label={isDeepFocusActive ? 'View active Deep Focus shield' : 'Open Deep Focus Mode'}
        className="w-[54px] h-[54px] rounded-full flex items-center justify-center bg-gradient-to-br from-[#2B7CFF] to-[#165DFC] text-white shadow-[0_10px_28px_rgba(29,107,255,0.36)] hover:brightness-105 active:scale-95 transition-transform shrink-0 cursor-pointer"
      >
        <Shield className="w-[21px] h-[21px]" />
      </button>
    </nav>
  );
};
