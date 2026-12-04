export type NavTab = 'focus' | 'streaks' | 'rankings' | 'settings';

export type ThemePreference = 'light' | 'dark' | 'system';

export type SoundId = 'rain' | 'forest' | 'whitenoise' | 'fireplace' | 'ocean';

export type WidgetId = 'timer' | 'daily_progress' | 'streak' | 'stats';

export type AppCategory = 'Social Media' | 'Entertainment' | 'Communication' | 'Other';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'alltime';

export interface BlockableApp {
  id: string;
  name: string;
  category: AppCategory;
  bundleOrPackage: string;
  accentBg: string;
  accentText: string;
  isCustom?: boolean;
}

export interface FocusSessionRecord {
  id: string;
  completedAt: string;
  dateKey: string; // YYYY-MM-DD in local calendar
  durationMinutes: number;
  mode: 'focus' | 'deep_focus';
  blockedApps: string[];
  label?: string;
}

export interface NotificationSettings {
  sessionCompletion: boolean;
  dailyGoal: boolean;
  streakReminder: boolean;
  leaderboardUpdates: boolean;
}

export interface UserPreferences {
  theme: ThemePreference;
  defaultDurationMinutes: number;
  dailyGoalMinutes: number;
  autoNextSession: boolean;
  breakDurationMinutes: number;
  soundId: SoundId;
  soundMuted: boolean;
  soundVolume: number;
  enabledWidgets: WidgetId[];
  notifications: NotificationSettings;
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  avatarId: string;
  interests: string[];
  preferences: UserPreferences;
  sessions: FocusSessionRecord[];
  customBlockedApps: BlockableApp[];
}

export interface LeaderboardCompetitor {
  id: string;
  username: string;
  displayName: string;
  avatarId: string;
  dailyMinutes: number;
  weeklyMinutes: number;
  allTimeMinutes: number;
  currentStreak: number;
}

export interface LeaderboardEntry extends LeaderboardCompetitor {
  rank: number;
  minutes: number;
  isCurrentUser: boolean;
}

export interface HeatmapCell {
  dateKey: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
  dayOfMonth: number;
  monthIndex: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface NativeCodeFile {
  id: string;
  platform: 'ios' | 'android';
  filename: string;
  framework: string;
  purpose: string;
  code: string;
}
