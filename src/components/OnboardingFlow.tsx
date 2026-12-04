import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { ONBOARDING_INTERESTS } from '../data/appsCatalog';
import type { UserProfile } from '../types';

type OnboardingStep = 'welcome' | 'login' | 'signup' | 'personalisation';

interface OnboardingFlowProps {
  onAuthenticated: (user: UserProfile, token?: string) => void;
  onDemoLogin: () => Promise<void>;
}

const WELCOME_SLIDES = [
  {
    headline: "It's easy to achieve your goals",
    subline: 'with Minimal Focus',
  },
  {
    headline: 'Block noisy apps on demand',
    subline: 'with Deep Focus Shield',
  },
  {
    headline: 'Build daily streaks that stick',
    subline: 'with Heatmaps & Rankings',
  },
];

const GOAL_OPTIONS = [
  { minutes: 30, label: '30 min', subtitle: 'Light daily habit' },
  { minutes: 60, label: '60 min', subtitle: 'Steady daily focus' },
  { minutes: 120, label: '2 hours', subtitle: 'Deep work standard' },
  { minutes: 180, label: '3 hours', subtitle: 'Intensive mastery' },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  onAuthenticated,
  onDemoLogin,
}) => {
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [slideIndex, setSlideIndex] = useState(0);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['deep_work', 'coding']);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(120);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeSlide = WELCOME_SLIDES[slideIndex] ?? WELCOME_SLIDES[0];

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSignupNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setStep('personalisation');
  };

  const handleCompleteSignup = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'MinimalFocus',
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
          interests: selectedInterests,
          dailyGoalMinutes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create your account.');
        return;
      }
      onAuthenticated(data.user, data.token);
    } catch {
      setError('Network error while creating account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'MinimalFocus',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      onAuthenticated(data.user, data.token);
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onDemoLogin();
    } catch {
      setError('Could not load demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-[#17191C] dark:text-zinc-100 flex flex-col items-center justify-center p-0 sm:px-4 sm:py-10">
      <div className="w-full max-w-[420px] min-h-screen sm:min-h-[720px] rounded-none sm:rounded-[36px] bg-white dark:bg-zinc-900 sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-[0_24px_70px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col justify-between">
        {step === 'welcome' && (
          <>
            <div className="p-5 pt-7">
              <div className="relative rounded-[30px] bg-[#C3E4FA] dark:bg-sky-900/50 px-7 pt-10 pb-10 overflow-hidden min-h-[340px] flex flex-col justify-between">
                <svg
                  className="absolute -top-3 right-3 w-20 h-20 text-white/90 dark:text-sky-200/40"
                  viewBox="0 0 100 100"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M50 0C53 35 65 47 100 50C65 53 53 65 50 100C47 65 35 53 0 50C35 47 47 35 50 0Z" />
                </svg>

                <div className="relative z-10">
                  <h1 className="text-[32px] leading-[1.12] font-display font-bold tracking-tight text-[#17191C] dark:text-white text-balance max-w-[260px]">
                    {activeSlide.headline}
                  </h1>
                  <p className="mt-3 text-[15px] font-medium text-[#17191C]/80 dark:text-sky-100/85">
                    {activeSlide.subline}
                  </p>
                </div>

                <div className="relative z-10 mt-6 flex items-end justify-between">
                  <svg
                    className="w-16 h-16 text-[#17191C] dark:text-sky-200"
                    viewBox="0 0 100 100"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M50 4C54 37 63 46 96 50C63 54 54 63 50 96C46 63 37 54 4 50C37 46 46 37 50 4Z" />
                  </svg>
                  <button
                    type="button"
                    onClick={() => setSlideIndex((prev) => (prev + 1) % WELCOME_SLIDES.length)}
                    aria-label="Next feature highlight"
                    className="min-h-[44px] min-w-[44px] rounded-full bg-white/85 dark:bg-zinc-900/80 text-[#17191C] dark:text-white flex items-center justify-center hover:bg-white transition cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Interactive 3-slide indicator */}
              <div className="mt-5 flex items-center justify-center gap-1">
                {WELCOME_SLIDES.map((slide, idx) => {
                  const active = idx === slideIndex;
                  return (
                    <button
                      key={slide.headline}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`View highlight ${idx + 1}`}
                      aria-pressed={active}
                      className="min-h-[44px] min-w-[32px] flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={`h-1.5 rounded-full transition-all ${
                          active
                            ? 'w-6 bg-[#17191C] dark:bg-white'
                            : 'w-2 bg-slate-300 dark:bg-zinc-700'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#D5ECFC] dark:bg-sky-950/60 rounded-t-[32px] px-6 pt-8 pb-8 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('signup');
                }}
                className="w-full min-h-[54px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] font-display font-semibold text-[15px] hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('login');
                }}
                className="min-h-[44px] px-6 text-sm font-semibold text-[#17191C] dark:text-sky-100 hover:underline cursor-pointer"
              >
                Log In
              </button>
            </div>
          </>
        )}

        {step === 'signup' && (
          <form onSubmit={handleSignupNext} className="flex-1 flex flex-col justify-between p-6 pt-5" noValidate>
            <div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('welcome');
                  }}
                  aria-label="Back to welcome"
                  className="w-11 h-11 rounded-full bg-[#F2F4F8] dark:bg-zinc-800 flex items-center justify-center text-[#17191C] dark:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
                  <span className="w-5 h-1.5 rounded-full bg-[#17191C] dark:bg-white" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
                </div>
                <div className="w-11" />
              </div>

              <div className="mt-5 text-center">
                <h1 className="text-[28px] font-display font-bold tracking-tight">Join Us</h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-zinc-400">
                  It&apos;s easy to achieve your focus goals
                </p>
              </div>

              <div className="mt-7 space-y-4">
                <div>
                  <label htmlFor="signup-first" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    First Name
                  </label>
                  <input
                    id="signup-first"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Jane"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="signup-last" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    Last Name
                  </label>
                  <input
                    id="signup-last"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Anniston"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    Email
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    Password
                  </label>
                  <input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-6">
              <button
                type="submit"
                className="w-full min-h-[54px] rounded-full bg-[#BCE2FA] text-[#17191C] font-display font-semibold text-[15px] hover:brightness-95 active:scale-[0.98] transition cursor-pointer"
              >
                Continue
              </button>
            </div>
          </form>
        )}

        {step === 'personalisation' && (
          <div className="flex-1 flex flex-col justify-between p-6 pt-5">
            <div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('signup');
                  }}
                  aria-label="Back to sign up"
                  className="w-11 h-11 rounded-full bg-[#F2F4F8] dark:bg-zinc-800 flex items-center justify-center text-[#17191C] dark:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-zinc-700" />
                  <span className="w-5 h-1.5 rounded-full bg-[#17191C] dark:bg-white" />
                </div>
                <div className="w-11" />
              </div>

              <div className="mt-5 text-center">
                <h1 className="text-[28px] font-display font-bold tracking-tight">Personalisation</h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-zinc-400 text-balance">
                  Select your focus interests and daily target so we can personalize your experience.
                </p>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
                  Focus Interests
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {ONBOARDING_INTERESTS.map((interest) => {
                    const active = selectedInterests.includes(interest.id);
                    return (
                      <button
                        key={interest.id}
                        type="button"
                        onClick={() => toggleInterest(interest.id)}
                        aria-pressed={active}
                        className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm font-medium inline-flex items-center gap-1.5 transition cursor-pointer ${
                          active
                            ? 'bg-[#BCE2FA] text-[#17191C] font-semibold'
                            : 'bg-[#F4F6F9] dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200/70 dark:hover:bg-zinc-700'
                        }`}
                      >
                        <span aria-hidden="true">{interest.emoji}</span>
                        <span>{interest.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-3">
                  Daily Focus Goal
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {GOAL_OPTIONS.map((goal) => {
                    const selected = dailyGoalMinutes === goal.minutes;
                    return (
                      <button
                        key={goal.minutes}
                        type="button"
                        onClick={() => setDailyGoalMinutes(goal.minutes)}
                        aria-pressed={selected}
                        className={`min-h-[56px] p-3 rounded-2xl text-left border transition cursor-pointer flex items-center justify-between ${
                          selected
                            ? 'bg-[#BCE2FA]/50 border-sky-400 text-[#17191C] dark:bg-sky-900/40 dark:border-sky-500 dark:text-white'
                            : 'bg-[#F4F6F9] dark:bg-zinc-800 border-transparent text-slate-700 dark:text-zinc-300'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold tabular-nums">{goal.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400">{goal.subtitle}</div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-[#165DFC] dark:text-sky-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-6">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCompleteSignup()}
                className="w-full min-h-[54px] rounded-full bg-[#BCE2FA] text-[#17191C] font-display font-semibold text-[15px] hover:brightness-95 active:scale-[0.98] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? 'Setting up...' : 'Continue'}
              </button>
            </div>
          </div>
        )}

        {step === 'login' && (
          <form onSubmit={handleLoginSubmit} className="flex-1 flex flex-col justify-between p-6 pt-5" noValidate>
            <div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep('welcome');
                  }}
                  aria-label="Back to welcome"
                  className="w-11 h-11 rounded-full bg-[#F2F4F8] dark:bg-zinc-800 flex items-center justify-center text-[#17191C] dark:text-zinc-100 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="w-11" />
              </div>

              <div className="mt-6 text-center">
                <h1 className="text-[28px] font-display font-bold tracking-tight">Welcome Back</h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-zinc-400">
                  Sign in to sync your streaks and global rank
                </p>
              </div>

              <div className="mt-8 space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@minimalfocus.app"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-[#F4F6F9] dark:bg-zinc-800 border border-transparent focus:border-sky-400 focus:bg-white dark:focus:bg-zinc-900 outline-none text-sm transition"
                    required
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-6">
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[54px] rounded-full bg-[#17191C] dark:bg-white text-white dark:text-[#17191C] font-display font-semibold text-[15px] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Log In'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemo()}
                className="w-full min-h-[48px] rounded-full bg-[#BCE2FA] text-[#17191C] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
              >
                Continue with Demo Account
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
