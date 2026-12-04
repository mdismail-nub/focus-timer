import type { BlockableApp, SoundId, WidgetId } from '../types';

export const ONBOARDING_INTERESTS: { id: string; label: string; emoji: string }[] = [
  { id: 'deep_work', label: 'Deep Work', emoji: '🎯' },
  { id: 'reading', label: 'Books', emoji: '📚' },
  { id: 'coding', label: 'Coding', emoji: '💻' },
  { id: 'study', label: 'Education', emoji: '🍏' },
  { id: 'design', label: 'Design', emoji: '✏️' },
  { id: 'health', label: 'Health', emoji: '❤️' },
  { id: 'writing', label: 'Writing', emoji: '📝' },
  { id: 'mindfulness', label: 'Mindfulness', emoji: '🌊' },
  { id: 'languages', label: 'Languages', emoji: '🌍' },
  { id: 'math', label: 'Math', emoji: '📐' },
];

export const DEFAULT_BLOCKABLE_APPS: BlockableApp[] = [
  // Social Media
  { id: 'instagram', name: 'Instagram', category: 'Social Media', bundleOrPackage: 'com.burbn.instagram', accentBg: 'bg-rose-50 dark:bg-rose-950/50', accentText: 'text-rose-600 dark:text-rose-300' },
  { id: 'facebook', name: 'Facebook', category: 'Social Media', bundleOrPackage: 'com.facebook.Facebook', accentBg: 'bg-blue-50 dark:bg-blue-950/50', accentText: 'text-blue-600 dark:text-blue-300' },
  { id: 'tiktok', name: 'TikTok', category: 'Social Media', bundleOrPackage: 'com.zhiliaoapp.musically', accentBg: 'bg-slate-100 dark:bg-zinc-800', accentText: 'text-slate-900 dark:text-zinc-100' },
  { id: 'x', name: 'X (Twitter)', category: 'Social Media', bundleOrPackage: 'com.atebits.Tweetie2', accentBg: 'bg-slate-100 dark:bg-zinc-800', accentText: 'text-slate-900 dark:text-zinc-100' },
  { id: 'snapchat', name: 'Snapchat', category: 'Social Media', bundleOrPackage: 'com.toyopagroup.picaboo', accentBg: 'bg-amber-50 dark:bg-amber-950/50', accentText: 'text-amber-700 dark:text-amber-300' },

  // Entertainment
  { id: 'youtube', name: 'YouTube', category: 'Entertainment', bundleOrPackage: 'com.google.ios.youtube', accentBg: 'bg-red-50 dark:bg-red-950/50', accentText: 'text-red-600 dark:text-red-300' },
  { id: 'netflix', name: 'Netflix', category: 'Entertainment', bundleOrPackage: 'com.netflix.Netflix', accentBg: 'bg-red-50 dark:bg-red-950/50', accentText: 'text-red-700 dark:text-red-300' },
  { id: 'twitch', name: 'Twitch', category: 'Entertainment', bundleOrPackage: 'tv.twitch', accentBg: 'bg-indigo-50 dark:bg-indigo-950/50', accentText: 'text-indigo-600 dark:text-indigo-300' },

  // Communication
  { id: 'whatsapp', name: 'WhatsApp', category: 'Communication', bundleOrPackage: 'net.whatsapp.WhatsApp', accentBg: 'bg-emerald-50 dark:bg-emerald-950/50', accentText: 'text-emerald-700 dark:text-emerald-300' },
  { id: 'messenger', name: 'Messenger', category: 'Communication', bundleOrPackage: 'com.facebook.Messenger', accentBg: 'bg-sky-50 dark:bg-sky-950/50', accentText: 'text-sky-600 dark:text-sky-300' },
  { id: 'telegram', name: 'Telegram', category: 'Communication', bundleOrPackage: 'ph.telegra.Telegraph', accentBg: 'bg-sky-50 dark:bg-sky-950/50', accentText: 'text-sky-700 dark:text-sky-300' },

  // Other
  { id: 'games', name: 'Mobile Games', category: 'Other', bundleOrPackage: 'com.apple.GameCenter', accentBg: 'bg-orange-50 dark:bg-orange-950/50', accentText: 'text-orange-600 dark:text-orange-300' },
  { id: 'browsers', name: 'Web Browsers', category: 'Other', bundleOrPackage: 'com.apple.mobilesafari', accentBg: 'bg-slate-100 dark:bg-zinc-800', accentText: 'text-slate-700 dark:text-zinc-300' },
];

export const FOCUS_SOUNDS: { id: SoundId; name: string; description: string }[] = [
  { id: 'rain', name: 'Rain', description: 'Soft steady rainfall' },
  { id: 'forest', name: 'Forest', description: 'Filtered woodland breeze' },
  { id: 'whitenoise', name: 'White noise', description: 'Balanced acoustic masking' },
  { id: 'fireplace', name: 'Fireplace', description: 'Warm low-frequency hearth' },
  { id: 'ocean', name: 'Ocean waves', description: 'Slow rolling tidal swell' },
];

export const WIDGET_OPTIONS: { id: WidgetId; name: string; description: string }[] = [
  { id: 'timer', name: 'Timer Widget', description: 'Quick-start 25m / 50m ring from home screen' },
  { id: 'daily_progress', name: 'Daily Progress Widget', description: 'Live goal ring and minutes remaining' },
  { id: 'streak', name: 'Streak Widget', description: 'Current daily streak flame & best record' },
  { id: 'stats', name: 'Focus Statistics Widget', description: '7-day compact bar chart overview' },
];

export const AVATAR_PRESETS: { id: string; label: string; bg: string; fg: string }[] = [
  { id: 'sky', label: 'Sky Blue', bg: '#BCE2FA', fg: '#17191C' },
  { id: 'ink', label: 'Charcoal', bg: '#17191C', fg: '#FFFFFF' },
  { id: 'cobalt', label: 'Cobalt', bg: '#2563EB', fg: '#FFFFFF' },
  { id: 'sage', label: 'Sage', bg: '#D1FAE5', fg: '#065F46' },
  { id: 'sand', label: 'Sand', bg: '#FEF3C7', fg: '#92400E' },
  { id: 'rose', label: 'Blush', bg: '#FFE4E6', fg: '#9F1239' },
];
