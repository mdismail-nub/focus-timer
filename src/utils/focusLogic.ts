import type {
  FocusSessionRecord,
  HeatmapCell,
  LeaderboardCompetitor,
  LeaderboardEntry,
  LeaderboardPeriod,
} from '../types';

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: Date, delta: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatMinutesCompact(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function calculateDailyProgress(
  todayMinutes: number,
  dailyGoalMinutes: number
): { percent: number; remainingMinutes: number; goalReached: boolean } {
  const goal = Math.max(1, dailyGoalMinutes);
  const safeToday = Math.max(0, todayMinutes);
  const percent = Math.min(100, Math.round((safeToday / goal) * 100));
  const remainingMinutes = Math.max(0, goal - safeToday);
  return {
    percent,
    remainingMinutes,
    goalReached: safeToday >= goal,
  };
}

export function aggregateMinutesByDay(sessions: FocusSessionRecord[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const s of sessions) {
    if (!s.dateKey) continue;
    map[s.dateKey] = (map[s.dateKey] ?? 0) + Math.max(0, s.durationMinutes);
  }
  return map;
}

export function calculateStreaks(
  sessions: FocusSessionRecord[],
  referenceDate: Date = new Date()
): { currentStreak: number; bestStreak: number; activeDaysMap: Record<string, number> } {
  const activeDaysMap = aggregateMinutesByDay(sessions);
  const activeKeys = Object.keys(activeDaysMap)
    .filter((k) => activeDaysMap[k] > 0)
    .sort();

  if (activeKeys.length === 0) {
    return { currentStreak: 0, bestStreak: 0, activeDaysMap };
  }

  // Compute best streak across sorted active date keys
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < activeKeys.length; i++) {
    const prev = parseLocalDateKey(activeKeys[i - 1]);
    const curr = parseLocalDateKey(activeKeys[i]);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Current streak: counts consecutive active days ending today OR yesterday
  const todayKey = toLocalDateKey(referenceDate);
  const yesterdayKey = toLocalDateKey(addDays(referenceDate, -1));
  let cursor: Date | null = null;
  if ((activeDaysMap[todayKey] ?? 0) > 0) {
    cursor = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  } else if ((activeDaysMap[yesterdayKey] ?? 0) > 0) {
    cursor = addDays(referenceDate, -1);
  }

  let currentStreak = 0;
  while (cursor) {
    const key = toLocalDateKey(cursor);
    if ((activeDaysMap[key] ?? 0) > 0) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return { currentStreak, bestStreak: Math.max(bestStreak, currentStreak), activeDaysMap };
}

function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getIntensityLevel(minutes: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 1;
  if (minutes < 60) return 2;
  if (minutes < 120) return 3;
  return 4;
}

export function buildHeatmapGrid(
  activeDaysMap: Record<string, number>,
  mode: 'year' | 'month',
  referenceDate: Date = new Date()
): HeatmapCell[] {
  const todayKey = toLocalDateKey(referenceDate);
  const todayMid = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  if (mode === 'month') {
    const year = referenceDate.getFullYear();
    const month = referenceDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: HeatmapCell[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      const dateKey = toLocalDateKey(dt);
      const minutes = activeDaysMap[dateKey] ?? 0;
      cells.push({
        dateKey,
        minutes,
        level: getIntensityLevel(minutes),
        dayOfMonth: d,
        monthIndex: month,
        isToday: dateKey === todayKey,
        isFuture: dt.getTime() > todayMid.getTime(),
      });
    }
    return cells;
  }

  // Year mode: 52 weeks (364 days) ending on the Saturday of referenceDate's week, or 26 weeks on compact view
  const totalDays = 364;
  const start = addDays(todayMid, -(totalDays - 1));
  const cells: HeatmapCell[] = [];
  for (let i = 0; i < totalDays; i++) {
    const dt = addDays(start, i);
    const dateKey = toLocalDateKey(dt);
    const minutes = activeDaysMap[dateKey] ?? 0;
    cells.push({
      dateKey,
      minutes,
      level: getIntensityLevel(minutes),
      dayOfMonth: dt.getDate(),
      monthIndex: dt.getMonth(),
      isToday: dateKey === todayKey,
      isFuture: false,
    });
  }
  return cells;
}

export function computeWeeklyStats(
  sessions: FocusSessionRecord[],
  referenceDate: Date = new Date()
): {
  days: { label: string; fullLabel: string; dateKey: string; minutes: number; isToday: boolean }[];
  totalMinutes: number;
  averageDailyMinutes: number;
  completedSessions: number;
  mostProductiveDay: string;
} {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fullDayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayKey = toLocalDateKey(referenceDate);
  const byDay = aggregateMinutesByDay(sessions);

  const days: { label: string; fullLabel: string; dateKey: string; minutes: number; isToday: boolean }[] = [];
  const weekKeys = new Set<string>();
  for (let offset = 6; offset >= 0; offset--) {
    const dt = addDays(referenceDate, -offset);
    const dateKey = toLocalDateKey(dt);
    weekKeys.add(dateKey);
    days.push({
      label: dayNames[dt.getDay()],
      fullLabel: fullDayNames[dt.getDay()],
      dateKey,
      minutes: byDay[dateKey] ?? 0,
      isToday: dateKey === todayKey,
    });
  }

  const totalMinutes = days.reduce((acc, d) => acc + d.minutes, 0);
  const averageDailyMinutes = Math.round(totalMinutes / 7);
  const completedSessions = sessions.filter((s) => weekKeys.has(s.dateKey)).length;

  let bestDay = days[0];
  for (const d of days) {
    if (d.minutes > bestDay.minutes) {
      bestDay = d;
    }
  }
  const mostProductiveDay = bestDay && bestDay.minutes > 0 ? bestDay.fullLabel : 'No sessions yet';

  return {
    days,
    totalMinutes,
    averageDailyMinutes,
    completedSessions,
    mostProductiveDay,
  };
}

export function computeLeaderboard(
  competitors: LeaderboardCompetitor[],
  currentUser: LeaderboardCompetitor,
  period: LeaderboardPeriod
): {
  entries: LeaderboardEntry[];
  currentUserRank: number;
  distanceToNextRankMinutes: number;
  nextRankUsername: string | null;
} {
  const pickMinutes = (c: LeaderboardCompetitor): number => {
    if (period === 'daily') return c.dailyMinutes;
    if (period === 'weekly') return c.weeklyMinutes;
    return c.allTimeMinutes;
  };

  const combined: LeaderboardEntry[] = competitors
    .filter((c) => c.id !== currentUser.id)
    .map((c) => ({
      ...c,
      rank: 0,
      minutes: pickMinutes(c),
      isCurrentUser: false,
    }));

  combined.push({
    ...currentUser,
    rank: 0,
    minutes: pickMinutes(currentUser),
    isCurrentUser: true,
  });

  combined.sort((a, b) => {
    if (b.minutes !== a.minutes) return b.minutes - a.minutes;
    if (a.isCurrentUser !== b.isCurrentUser) return a.isCurrentUser ? -1 : 1;
    return a.username.localeCompare(b.username);
  });

  combined.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  const userIndex = combined.findIndex((e) => e.isCurrentUser);
  const currentUserRank = userIndex >= 0 ? combined[userIndex].rank : combined.length;
  const above = userIndex > 0 ? combined[userIndex - 1] : null;
  const distanceToNextRankMinutes = above ? Math.max(1, above.minutes - combined[userIndex].minutes + 1) : 0;

  return {
    entries: combined,
    currentUserRank,
    distanceToNextRankMinutes,
    nextRankUsername: above ? above.displayName : null,
  };
}
