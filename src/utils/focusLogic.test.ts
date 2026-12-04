import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHeatmapGrid,
  calculateDailyProgress,
  calculateStreaks,
  computeLeaderboard,
  computeWeeklyStats,
  formatMinutesCompact,
  formatTimer,
} from './focusLogic';
import type { FocusSessionRecord, LeaderboardCompetitor } from '../types';

test('formatTimer renders MM:SS and HH:MM:SS cleanly', () => {
  assert.equal(formatTimer(1500), '25:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(3661), '01:01:01');
  assert.equal(formatTimer(-5), '00:00');
});

test('formatMinutesCompact formats minutes and hours', () => {
  assert.equal(formatMinutesCompact(45), '45m');
  assert.equal(formatMinutesCompact(120), '2h');
  assert.equal(formatMinutesCompact(135), '2h 15m');
});

test('calculateDailyProgress computes percentage and goal reached flag', () => {
  const half = calculateDailyProgress(60, 120);
  assert.equal(half.percent, 50);
  assert.equal(half.remainingMinutes, 60);
  assert.equal(half.goalReached, false);

  const done = calculateDailyProgress(140, 120);
  assert.equal(done.percent, 100);
  assert.equal(done.remainingMinutes, 0);
  assert.equal(done.goalReached, true);
});

test('calculateStreaks computes current and best streak accurately', () => {
  const ref = new Date(2026, 11, 4); // 2026-12-04
  const sessions: FocusSessionRecord[] = [
    { id: '1', completedAt: '', dateKey: '2026-11-20', durationMinutes: 25, mode: 'focus', blockedApps: [] },
    { id: '2', completedAt: '', dateKey: '2026-11-21', durationMinutes: 50, mode: 'focus', blockedApps: [] },
    { id: '3', completedAt: '', dateKey: '2026-11-22', durationMinutes: 25, mode: 'focus', blockedApps: [] },
    { id: '4', completedAt: '', dateKey: '2026-11-23', durationMinutes: 25, mode: 'focus', blockedApps: [] },
    { id: '5', completedAt: '', dateKey: '2026-12-02', durationMinutes: 30, mode: 'focus', blockedApps: [] },
    { id: '6', completedAt: '', dateKey: '2026-12-03', durationMinutes: 45, mode: 'deep_focus', blockedApps: ['instagram'] },
    { id: '7', completedAt: '', dateKey: '2026-12-04', durationMinutes: 50, mode: 'focus', blockedApps: [] },
  ];

  const result = calculateStreaks(sessions, ref);
  assert.equal(result.currentStreak, 3);
  assert.equal(result.bestStreak, 4);
  assert.equal(result.activeDaysMap['2026-12-03'], 45);
});

test('buildHeatmapGrid generates 364 yearly cells and exact month cells', () => {
  const ref = new Date(2026, 11, 4);
  const yearCells = buildHeatmapGrid({ '2026-12-04': 90 }, 'year', ref);
  assert.equal(yearCells.length, 364);
  assert.equal(yearCells[yearCells.length - 1].dateKey, '2026-12-04');
  assert.equal(yearCells[yearCells.length - 1].level, 3);

  const monthCells = buildHeatmapGrid({ '2026-12-01': 125 }, 'month', ref);
  assert.equal(monthCells.length, 31);
  assert.equal(monthCells[0].level, 4);
});

test('computeWeeklyStats calculates 7-day totals, average, and best day', () => {
  const ref = new Date(2026, 11, 4); // Friday
  const sessions: FocusSessionRecord[] = [
    { id: '1', completedAt: '', dateKey: '2026-12-02', durationMinutes: 70, mode: 'focus', blockedApps: [] }, // Wed
    { id: '2', completedAt: '', dateKey: '2026-12-04', durationMinutes: 35, mode: 'focus', blockedApps: [] }, // Fri
    { id: '3', completedAt: '', dateKey: '2026-12-04', durationMinutes: 35, mode: 'focus', blockedApps: [] }, // Fri
  ];
  const stats = computeWeeklyStats(sessions, ref);
  assert.equal(stats.days.length, 7);
  assert.equal(stats.totalMinutes, 140);
  assert.equal(stats.averageDailyMinutes, 20);
  assert.equal(stats.completedSessions, 3);
});

test('computeLeaderboard ranks users and measures distance to next rank', () => {
  const competitors: LeaderboardCompetitor[] = [
    { id: 'u1', username: 'maya', displayName: 'Maya Lin', avatarId: 'av1', dailyMinutes: 120, weeklyMinutes: 600, allTimeMinutes: 3000, currentStreak: 12 },
    { id: 'u2', username: 'liam', displayName: 'Liam Park', avatarId: 'av2', dailyMinutes: 75, weeklyMinutes: 400, allTimeMinutes: 1800, currentStreak: 5 },
  ];
  const me: LeaderboardCompetitor = {
    id: 'me',
    username: 'alex',
    displayName: 'Alex Rivera',
    avatarId: 'av3',
    dailyMinutes: 50,
    weeklyMinutes: 300,
    allTimeMinutes: 1000,
    currentStreak: 3,
  };

  const board = computeLeaderboard(competitors, me, 'daily');
  assert.equal(board.currentUserRank, 3);
  assert.equal(board.nextRankUsername, 'Liam Park');
  assert.equal(board.distanceToNextRankMinutes, 26); // 75 - 50 + 1 to overtake
});
