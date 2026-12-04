import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Crown, Flame, RefreshCw, Trophy, X } from 'lucide-react';
import type { LeaderboardCompetitor, LeaderboardEntry, LeaderboardPeriod, UserProfile } from '../types';
import { addDays, calculateStreaks, computeLeaderboard, formatMinutesCompact, toLocalDateKey } from '../utils/focusLogic';
import { AvatarBadge } from './AvatarBadge';

interface RankingsViewProps {
  user: UserProfile;
  competitors: LeaderboardCompetitor[];
  onRefreshLeaderboard: () => Promise<void>;
}

export const RankingsView: React.FC<RankingsViewProps> = ({
  user,
  competitors,
  onRefreshLeaderboard,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('daily');
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const currentUserSummary: LeaderboardCompetitor = useMemo(() => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const weekKeys = new Set<string>();
    for (let i = 0; i < 7; i++) {
      weekKeys.add(toLocalDateKey(addDays(now, -i)));
    }
    let dailyMinutes = 0;
    let weeklyMinutes = 0;
    let allTimeMinutes = 0;
    for (const s of user.sessions) {
      allTimeMinutes += s.durationMinutes;
      if (s.dateKey === todayKey) dailyMinutes += s.durationMinutes;
      if (weekKeys.has(s.dateKey)) weeklyMinutes += s.durationMinutes;
    }
    const { currentStreak } = calculateStreaks(user.sessions, now);

    return {
      id: user.id,
      username: user.username,
      displayName: `${user.firstName} ${user.lastName}`.trim(),
      avatarId: user.avatarId,
      dailyMinutes,
      weeklyMinutes,
      allTimeMinutes,
      currentStreak,
    };
  }, [user]);

  const board = useMemo(
    () => computeLeaderboard(competitors, currentUserSummary, period),
    [competitors, currentUserSummary, period]
  );

  const topThree = board.entries.slice(0, 3);
  const myEntry = board.entries.find((e) => e.isCurrentUser);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshLeaderboard();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            Rankings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
            Global focus leaderboard updated after every completed session
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            aria-label="Refresh leaderboard"
            className="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-700 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* Period Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-zinc-800">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'alltime', label: 'All-Time' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  period === tab.id
                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-50 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Personal Ranking Banner */}
      {myEntry && (
        <section
          aria-label="Your current ranking"
          className="rounded-3xl bg-[#BCE2FA]/60 dark:bg-sky-900/35 border border-sky-200/80 dark:border-sky-800/60 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] flex items-center justify-center font-display font-bold text-lg tabular-nums">
              #{board.currentUserRank}
            </div>
            <div>
              <div className="text-sm font-display font-bold text-slate-900 dark:text-white">
                {myEntry.displayName} (You)
              </div>
              <div className="text-xs text-slate-700 dark:text-sky-200 mt-0.5 tabular-nums">
                {formatMinutesCompact(myEntry.minutes)} focused · {myEntry.currentStreak}d streak
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-sky-100">
            <ArrowUpRight className="w-4 h-4 text-[#165DFC] dark:text-sky-300 shrink-0" />
            {board.nextRankUsername ? (
              <span className="tabular-nums">
                {formatMinutesCompact(board.distanceToNextRankMinutes)} to pass {board.nextRankUsername} for #
                {board.currentUserRank - 1}
              </span>
            ) : (
              <span>You are currently ranked #1</span>
            )}
          </div>
        </section>
      )}

      {/* Top 3 Podium Highlight */}
      <section aria-label="Top three focus leaders" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {topThree.map((entry) => {
          const isFirst = entry.rank === 1;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSelectedEntry(entry)}
              className={`rounded-3xl p-5 border flex items-center sm:flex-col sm:text-center justify-between sm:justify-center gap-4 text-left transition cursor-pointer ${
                isFirst
                  ? 'bg-[#17191C] text-white border-transparent dark:bg-zinc-800 hover:opacity-95'
                  : 'bg-white dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 text-slate-900 dark:text-zinc-50 hover:bg-slate-50 dark:hover:bg-zinc-800/70'
              }`}
            >
              <div className="flex items-center sm:flex-col gap-3">
                <div className="relative">
                  <AvatarBadge avatarId={entry.avatarId} name={entry.displayName} size="lg" />
                  <span
                    className={`absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums ${
                      isFirst
                        ? 'bg-[#BCE2FA] text-[#17191C]'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    }`}
                  >
                    {entry.rank}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-display font-bold flex items-center sm:justify-center gap-1.5">
                    {isFirst && <Crown className="w-3.5 h-3.5 text-[#BCE2FA]" />}
                    <span>{entry.displayName}</span>
                  </div>
                  <div
                    className={`text-xs ${
                      isFirst ? 'text-slate-300' : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    @{entry.username}
                  </div>
                </div>
              </div>

              <div className="text-right sm:text-center">
                <div className="text-xl font-display font-bold tabular-nums">
                  {formatMinutesCompact(entry.minutes)}
                </div>
                <div
                  className={`text-[11px] tabular-nums ${
                    isFirst ? 'text-slate-300' : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {entry.currentStreak}d streak
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Competitor Detail Card */}
      {selectedEntry && (
        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-sky-300 dark:border-sky-700 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AvatarBadge avatarId={selectedEntry.avatarId} name={selectedEntry.displayName} size="md" />
            <div>
              <div className="text-sm font-display font-bold text-slate-900 dark:text-zinc-50">
                #{selectedEntry.rank} {selectedEntry.displayName}
              </div>
              <div className="text-xs text-slate-500 dark:text-zinc-400">
                @{selectedEntry.username} · {selectedEntry.currentStreak}d streak
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs">
            <div>
              <div className="text-slate-500 dark:text-zinc-400">Daily</div>
              <div className="font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {formatMinutesCompact(selectedEntry.dailyMinutes)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-zinc-400">Weekly</div>
              <div className="font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {formatMinutesCompact(selectedEntry.weeklyMinutes)}
              </div>
            </div>
            <div>
              <div className="text-slate-500 dark:text-zinc-400">All-Time</div>
              <div className="font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                {formatMinutesCompact(selectedEntry.allTimeMinutes)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEntry(null)}
              aria-label="Close user breakdown"
              className="min-h-[44px] min-w-[44px] rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Full Global Leaderboard */}
      <section
        aria-label="Global user rankings"
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-display font-bold text-slate-900 dark:text-zinc-50">
            Global Standings
          </h2>
          <Trophy className="w-4 h-4 text-slate-400" />
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-zinc-800">
          {board.entries.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => setSelectedEntry(entry)}
                className={`w-full min-h-[60px] px-6 py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition cursor-pointer ${
                  entry.isCurrentUser ? 'bg-[#BCE2FA]/25 dark:bg-sky-900/20' : ''
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-6 text-sm font-bold tabular-nums text-slate-500 dark:text-zinc-400">
                    {entry.rank}
                  </span>
                  <AvatarBadge avatarId={entry.avatarId} name={entry.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                      {entry.displayName} {entry.isCurrentUser ? '(You)' : ''}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                      @{entry.username}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-500 dark:text-zinc-400 tabular-nums">
                    <Flame className="w-3.5 h-3.5 text-[#165DFC] dark:text-sky-400" />
                    {entry.currentStreak}d
                  </span>
                  <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-zinc-50">
                    {formatMinutesCompact(entry.minutes)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
