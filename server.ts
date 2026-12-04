import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  BlockableApp,
  FocusSessionRecord,
  LeaderboardCompetitor,
  NativeCodeFile,
  UserPreferences,
  UserProfile,
} from './src/types';
import { addDays, calculateStreaks, toLocalDateKey } from './src/utils/focusLogic';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'minimal-focus-db.json');

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  competitors: LeaderboardCompetitor[];
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signSessionToken(userId: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const payload = `${userId}.${exp}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expStr, sigHex] = parts;
  const exp = Number(expStr);
  if (!userId || !Number.isFinite(exp) || Date.now() > exp) return null;
  const payload = `${userId}.${expStr}`;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const sigBuf = Buffer.from(sigHex, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return userId;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `mf_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 14}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = ['mf_session=', 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function defaultPreferences(): UserPreferences {
  return {
    theme: 'light',
    defaultDurationMinutes: 25,
    dailyGoalMinutes: 120,
    autoNextSession: false,
    breakDurationMinutes: 5,
    soundId: 'rain',
    soundMuted: false,
    soundVolume: 0.5,
    enabledWidgets: ['timer', 'daily_progress', 'streak', 'stats'],
    notifications: {
      sessionCompletion: true,
      dailyGoal: true,
      streakReminder: true,
      leaderboardUpdates: false,
    },
  };
}

function buildSeedSessions(): FocusSessionRecord[] {
  const today = new Date();
  const pattern = [
    { offset: -20, mins: 50, mode: 'focus' as const },
    { offset: -19, mins: 25, mode: 'focus' as const },
    { offset: -17, mins: 75, mode: 'deep_focus' as const },
    { offset: -16, mins: 50, mode: 'focus' as const },
    { offset: -15, mins: 50, mode: 'deep_focus' as const },
    { offset: -14, mins: 100, mode: 'deep_focus' as const },
    { offset: -13, mins: 25, mode: 'focus' as const },
    { offset: -11, mins: 50, mode: 'focus' as const },
    { offset: -10, mins: 90, mode: 'deep_focus' as const },
    { offset: -8, mins: 50, mode: 'focus' as const },
    { offset: -7, mins: 60, mode: 'deep_focus' as const },
    { offset: -5, mins: 75, mode: 'focus' as const },
    { offset: -4, mins: 50, mode: 'deep_focus' as const },
    { offset: -3, mins: 90, mode: 'deep_focus' as const },
    { offset: -2, mins: 115, mode: 'deep_focus' as const },
    { offset: -1, mins: 75, mode: 'focus' as const },
    { offset: 0, mins: 50, mode: 'deep_focus' as const },
  ];

  return pattern.map((item, idx) => {
    const dt = addDays(today, item.offset);
    return {
      id: `seed-s-${idx + 1}`,
      completedAt: dt.toISOString(),
      dateKey: toLocalDateKey(dt),
      durationMinutes: item.mins,
      mode: item.mode,
      blockedApps: item.mode === 'deep_focus' ? ['instagram', 'tiktok', 'youtube'] : [],
      label: item.mode === 'deep_focus' ? 'Deep Focus Block' : 'Focus Sprint',
    };
  });
}

function buildSeedCompetitors(): LeaderboardCompetitor[] {
  return [
    { id: 'c1', username: 'maya.lin', displayName: 'Maya Lin', avatarId: 'cobalt', dailyMinutes: 195, weeklyMinutes: 940, allTimeMinutes: 8420, currentStreak: 28 },
    { id: 'c2', username: 'soren.v', displayName: 'Soren Vance', avatarId: 'ink', dailyMinutes: 165, weeklyMinutes: 815, allTimeMinutes: 7190, currentStreak: 19 },
    { id: 'c3', username: 'hana.k', displayName: 'Hana Kim', avatarId: 'sky', dailyMinutes: 140, weeklyMinutes: 720, allTimeMinutes: 6340, currentStreak: 16 },
    { id: 'c4', username: 'liam.p', displayName: 'Liam Park', avatarId: 'sage', dailyMinutes: 95, weeklyMinutes: 560, allTimeMinutes: 4890, currentStreak: 11 },
    { id: 'c5', username: 'noah.m', displayName: 'Noah Patel', avatarId: 'sand', dailyMinutes: 75, weeklyMinutes: 495, allTimeMinutes: 3920, currentStreak: 9 },
    { id: 'c6', username: 'clara.r', displayName: 'Clara Ruiz', avatarId: 'rose', dailyMinutes: 45, weeklyMinutes: 360, allTimeMinutes: 2740, currentStreak: 6 },
    { id: 'c7', username: 'devon.w', displayName: 'Devon Wu', avatarId: 'sky', dailyMinutes: 25, weeklyMinutes: 220, allTimeMinutes: 1680, currentStreak: 4 },
  ];
}

function ensureStore(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const demoUser: StoredUser = {
      id: 'user-demo-alex',
      firstName: 'Alex',
      lastName: 'Rivera',
      username: 'alex.rivera',
      email: 'alex@minimalfocus.app',
      passwordHash: hashPassword('Focus2026!'),
      avatarId: 'sky',
      interests: ['deep_work', 'coding', 'reading'],
      preferences: defaultPreferences(),
      sessions: buildSeedSessions(),
      customBlockedApps: [],
    };
    const initial: DatabaseSchema = {
      users: [demoUser],
      competitors: buildSeedCompetitors(),
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.competitors)) {
      throw new Error('Invalid store schema');
    }
    return parsed;
  } catch {
    fs.rmSync(DB_PATH, { force: true });
    return ensureStore();
  }
}

function saveStore(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeUser(user: StoredUser): UserProfile {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

function toCompetitorSummary(user: StoredUser): LeaderboardCompetitor {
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
}

function getAuthenticatedUserId(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const uid = verifySessionToken(auth.slice(7).trim());
    if (uid) return uid;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.mf_session) {
    return verifySessionToken(cookies.mf_session);
  }
  return null;
}

function requireCsrfOrHeader(req: Request, res: Response, next: NextFunction): void {
  const requestedWith = req.headers['x-requested-with'];
  const auth = req.headers.authorization;
  if (requestedWith === 'MinimalFocus' || (auth && auth.startsWith('Bearer '))) {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ error: 'Invalid request origin' });
}

const NATIVE_ALLOWLIST: Omit<NativeCodeFile, 'code'>[] = [
  {
    id: 'ios-app',
    platform: 'ios',
    filename: 'ios/MinimalFocusApp.swift',
    framework: 'SwiftUI',
    purpose: 'Floating capsule bottom navigation bar, Deep Focus action button, and onboarding welcome screen',
  },
  {
    id: 'ios-blocker',
    platform: 'ios',
    filename: 'ios/DeepFocusShieldManager.swift',
    framework: 'FamilyControls + ManagedSettings',
    purpose: 'Native iOS Screen Time API app shielding, DeviceActivity scheduling, and local notifications',
  },
  {
    id: 'ios-widget',
    platform: 'ios',
    filename: 'ios/FocusWidgetKit.swift',
    framework: 'WidgetKit + ActivityKit',
    purpose: 'iOS Home-Screen progress widget and Live Activity / Dynamic Island session attributes',
  },
  {
    id: 'android-nav',
    platform: 'android',
    filename: 'android/MinimalFocusNavDock.kt',
    framework: 'Jetpack Compose + Material 3',
    purpose: 'Floating frosted pill bottom dock with animated active label and circular Deep Focus button',
  },
  {
    id: 'android-blocker',
    platform: 'android',
    filename: 'android/AppBlockerService.kt',
    framework: 'AccessibilityService + Foreground Service',
    purpose: 'Native Android distracting app interceptor and persistent foreground countdown timer service',
  },
  {
    id: 'android-widget',
    platform: 'android',
    filename: 'android/FocusGlanceWidget.kt',
    framework: 'Jetpack Glance',
    purpose: 'Android Home-Screen widget displaying daily focus goal progress and active streak',
  },
];

async function startServer() {
  ensureStore();
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/signup', requireCsrfOrHeader, (req, res) => {
    const { firstName, lastName, email, password, interests, dailyGoalMinutes } = req.body ?? {};
    if (
      typeof firstName !== 'string' ||
      typeof lastName !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      res.status(400).json({ error: 'First name, last name, email, and password are required.' });
      return;
    }

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanFirst || !cleanLast) {
      res.status(400).json({ error: 'Please enter both your first and last name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const db = ensureStore();
    if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const baseUsername = `${cleanFirst}.${cleanLast}`
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '')
      .slice(0, 20) || 'focususer';

    const prefs = defaultPreferences();
    if (typeof dailyGoalMinutes === 'number' && dailyGoalMinutes >= 15 && dailyGoalMinutes <= 480) {
      prefs.dailyGoalMinutes = Math.round(dailyGoalMinutes);
    }

    const cleanInterests = Array.isArray(interests)
      ? interests.filter((i): i is string => typeof i === 'string').slice(0, 12)
      : [];

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID()}`,
      firstName: cleanFirst,
      lastName: cleanLast,
      username: baseUsername,
      email: cleanEmail,
      passwordHash: hashPassword(password),
      avatarId: 'sky',
      interests: cleanInterests,
      preferences: prefs,
      sessions: [],
      customBlockedApps: [],
    };

    db.users.push(newUser);
    saveStore(db);

    const token = signSessionToken(newUser.id);
    setSessionCookie(req, res, token);
    res.status(201).json({
      user: sanitizeUser(newUser),
      competitors: db.competitors,
      token,
    });
  });

  app.post('/api/auth/login', requireCsrfOrHeader, (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const db = ensureStore();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({
      user: sanitizeUser(user),
      competitors: db.competitors,
      token,
    });
  });

  app.post('/api/auth/demo', requireCsrfOrHeader, (req, res) => {
    const db = ensureStore();
    const demo = db.users.find((u) => u.id === 'user-demo-alex') || db.users[0];
    if (!demo) {
      res.status(404).json({ error: 'Demo profile unavailable.' });
      return;
    }
    const token = signSessionToken(demo.id);
    setSessionCookie(req, res, token);
    res.json({
      user: sanitizeUser(demo),
      competitors: db.competitors,
      token,
    });
  });

  app.post('/api/auth/logout', requireCsrfOrHeader, (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const db = ensureStore();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({
      authenticated: true,
      user: sanitizeUser(user),
      competitors: db.competitors,
    });
  });

  app.patch('/api/profile', requireCsrfOrHeader, (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const db = ensureStore();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { firstName, lastName, username, email, avatarId, interests, preferences, customBlockedApps } = req.body ?? {};
    if (typeof firstName === 'string' && firstName.trim()) user.firstName = firstName.trim().slice(0, 40);
    if (typeof lastName === 'string' && lastName.trim()) user.lastName = lastName.trim().slice(0, 40);
    if (typeof username === 'string' && username.trim()) {
      user.username = username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 28) || user.username;
    }
    if (typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      const nextEmail = email.trim().toLowerCase();
      const taken = db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === nextEmail);
      if (taken) {
        res.status(409).json({ error: 'That email is already in use.' });
        return;
      }
      user.email = nextEmail;
    }
    if (typeof avatarId === 'string' && avatarId.trim()) user.avatarId = avatarId.trim();
    if (Array.isArray(interests)) {
      user.interests = interests.filter((i): i is string => typeof i === 'string').slice(0, 12);
    }
    if (preferences && typeof preferences === 'object') {
      user.preferences = {
        ...user.preferences,
        ...preferences,
        notifications: {
          ...user.preferences.notifications,
          ...(preferences.notifications || {}),
        },
      };
    }
    if (Array.isArray(customBlockedApps)) {
      user.customBlockedApps = customBlockedApps.slice(0, 20).filter(
        (item): item is BlockableApp =>
          Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
      );
    }

    saveStore(db);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/sessions', requireCsrfOrHeader, (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const { durationMinutes, mode, blockedApps, label, dateKey } = req.body ?? {};
    if (typeof durationMinutes !== 'number' || !Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 480) {
      res.status(400).json({ error: 'Duration must be between 1 and 480 minutes.' });
      return;
    }

    const db = ensureStore();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const now = new Date();
    const safeDateKey =
      typeof dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : toLocalDateKey(now);

    const record: FocusSessionRecord = {
      id: `sess-${crypto.randomUUID()}`,
      completedAt: now.toISOString(),
      dateKey: safeDateKey,
      durationMinutes: Math.round(durationMinutes),
      mode: mode === 'deep_focus' ? 'deep_focus' : 'focus',
      blockedApps: Array.isArray(blockedApps)
        ? blockedApps.filter((a): a is string => typeof a === 'string').slice(0, 30)
        : [],
      label: typeof label === 'string' && label.trim() ? label.trim().slice(0, 60) : undefined,
    };

    user.sessions.unshift(record);
    saveStore(db);

    res.status(201).json({
      session: record,
      user: sanitizeUser(user),
      competitors: db.competitors,
    });
  });

  app.delete('/api/sessions/:id', requireCsrfOrHeader, (req, res) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const sessionId = req.params.id;
    const db = ensureStore();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const before = user.sessions.length;
    user.sessions = user.sessions.filter((s) => s.id !== sessionId);
    if (user.sessions.length === before) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    saveStore(db);
    res.json({
      user: sanitizeUser(user),
      competitors: db.competitors,
    });
  });

  app.get('/api/leaderboard', (req, res) => {
    const db = ensureStore();
    const userId = getAuthenticatedUserId(req);
    const current = userId ? db.users.find((u) => u.id === userId) : null;
    res.json({
      competitors: db.competitors,
      currentUserSummary: current ? toCompetitorSummary(current) : null,
    });
  });

  app.get('/api/native-code', (_req, res) => {
    const nativeRoot = path.resolve(process.cwd(), 'native');
    const files: NativeCodeFile[] = NATIVE_ALLOWLIST.map((entry) => {
      const target = path.resolve(nativeRoot, entry.filename);
      if (!target.startsWith(nativeRoot + path.sep) || !fs.existsSync(target)) {
        return { ...entry, code: '// File unavailable' };
      }
      return {
        ...entry,
        code: fs.readFileSync(target, 'utf8'),
      };
    });
    res.json({ files });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Minimal Focus server running at http://localhost:${PORT}`);
  });
}

void startServer();
