import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { Logo, Meter, ScoreRing, Spinner } from '../components/ui';
import { PERSONAS, scoreClasses, scoreTone } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Spinner that stays visible on the cyan primary button.
const ButtonSpinner = () => (
  <svg className="h-4 w-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();
  const { login, handleGoogleCallback } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Handle Google OAuth callback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const error = urlParams.get('error');
    const message = urlParams.get('message');

    if (token) {
      handleGoogleCallback(token, message);
      navigate('/');
    } else if (error) {
      const errorMessages = {
        'no_code': 'Google authentication failed: No authorization code received',
        'no_email': 'Google account has no email address',
        'google_auth_failed': 'Google authentication failed. Please try again.'
      };
      setApiError(errorMessages[error] || 'Authentication failed');
    }
  }, [handleGoogleCallback, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
    // Clear API error when user starts typing
    if (apiError) {
      setApiError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setApiError('');

    try {
      const response = await login({
        email: formData.email,
        password: formData.password
      });

      if (response.success) {
        // Successfully logged in, redirect to home
        navigate('/');
      } else {
        setApiError(response.error || 'Login failed');
      }
    } catch (error) {
      setApiError(error.error || 'An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    setApiError('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/google`);
      const data = await response.json();

      if (data.success && data.data.authUrl) {
        // Redirect to Google OAuth page
        window.location.href = data.data.authUrl;
      } else {
        setApiError('Failed to initiate Google sign-in');
        setIsGoogleLoading(false);
      }
    } catch (error) {
      setApiError('An error occurred with Google sign-in');
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-background text-foreground">
      <div aria-hidden="true" className="page-glow" />
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-8">
        <Link to="/" aria-label="AI Interview Pro home" className="rounded-lg">
          <Logo />
        </Link>
        <Link to="/" className="btn-ghost group -mr-2 px-3">
          <ArrowLeftIcon className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to home
        </Link>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-16 px-4 pb-14 pt-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:px-8 lg:pb-20 xl:gap-24">
        {/* Product panel (desktop only) */}
        <aside className="hidden lg:block">
          <motion.p {...fadeUp(0)} className="kicker">
            Your interview practice
          </motion.p>
          <motion.h2
            {...fadeUp(0.05)}
            className="mt-4 max-w-xl font-display text-[2.75rem] font-semibold leading-[1.1] tracking-[-0.03em] xl:text-5xl xl:leading-[1.08]"
          >
            Talk it through out loud. <span className="text-accent">Read the report after.</span>
          </motion.h2>
          <motion.ul {...fadeUp(0.12)} className="mt-8 space-y-3">
            {[
              'Interviewers that ask follow-up questions like a real one',
              'A score and a note on every answer you give',
              'Your history and progress, saved in one place',
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-[15px] text-muted">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </motion.ul>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
            className="mt-16 max-w-md"
          >
            <ReportMock />
          </motion.div>
        </aside>

        {/* Form */}
        <motion.div {...fadeUp(0.08)} className="mx-auto w-full max-w-md lg:max-w-none">
          <div className="card-raised p-6 sm:p-8">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">Welcome back</h1>
            <p className="mt-2 text-sm text-muted">Sign in to continue your interview practice</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {/* API Error Message */}
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral"
                >
                  <ExclamationTriangleIcon className="mt-px h-5 w-5 shrink-0" />
                  <p>{apiError}</p>
                </motion.div>
              )}

              <div>
                <label htmlFor="login-email" className="label">
                  Email address
                </label>
                <div className="relative">
                  <EnvelopeIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={errors.email ? 'true' : undefined}
                    aria-describedby={errors.email ? 'login-email-error' : undefined}
                    className={`input min-h-[44px] pl-10 ${errors.email ? 'input-error' : ''}`}
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && (
                  <p id="login-email-error" className="mt-1.5 text-sm text-coral">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="label">
                  Password
                </label>
                <div className="relative">
                  <LockClosedIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
                  <input
                    id="login-password"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    aria-invalid={errors.password ? 'true' : undefined}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                    className={`input min-h-[44px] pl-10 ${errors.password ? 'input-error' : ''}`}
                    placeholder="••••••••"
                  />
                </div>
                {errors.password && (
                  <p id="login-password-error" className="mt-1.5 text-sm text-coral">
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="-my-1 flex items-center justify-between gap-4">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-muted transition-colors hover:text-foreground">
                  <input type="checkbox" className="h-4 w-4 rounded border-line-strong accent-accent" />
                  Remember me
                </label>
                <a href="#" className="inline-flex min-h-[44px] items-center text-sm font-medium text-accent transition-colors hover:text-foreground">
                  Forgot password?
                </a>
              </div>

              <button type="submit" disabled={isLoading} className="btn-primary btn-lg w-full">
                {isLoading ? (
                  <>
                    <ButtonSpinner />
                    <span>Signing in...</span>
                  </>
                ) : (
                  'Sign in'
                )}
              </button>

              {/* Divider */}
              <div className="flex items-center gap-4" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
                <span className="text-xs font-medium text-subtle">or</span>
                <span className="h-px flex-1 bg-line" />
              </div>

              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isGoogleLoading}
                className="btn-secondary w-full"
              >
                {isGoogleLoading ? (
                  <>
                    <Spinner className="h-4 w-4" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <p className="mt-7 text-center text-sm text-muted">
              Don't have an account?{' '}
              <Link to="/register" className="font-medium text-accent transition-colors hover:text-foreground">
                Create free account
              </Link>
            </p>

            {/* Demo Credentials */}
            <div className="panel mt-6 px-4 py-3 text-center text-xs text-subtle">
              Demo credentials:{' '}
              <span className="inline-block whitespace-nowrap">
                <span className="font-mono text-muted">demo@example.com</span>
                <span className="text-faint"> / </span>
                <span className="font-mono text-muted">password123</span>
              </span>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

// Static example of a finished report, echoing the landing page's hero cards.
const ReportMock = () => {
  const persona = PERSONAS['Strict Technical'];
  const Icon = persona.icon;
  const rows = [
    { label: 'Communication', value: 86 },
    { label: 'Technical depth', value: 77 },
  ];
  return (
    <div className="relative" aria-hidden="true">
      <div className="card-raised overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky/10 text-sky">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">Backend Developer</p>
              <p className="truncate text-xs text-subtle">{persona.name} · Medium</p>
            </div>
          </div>
          <span className="badge-good">Completed</span>
        </div>
        <div className="flex items-center gap-6 px-5 py-5">
          <ScoreRing score={82} size={92} stroke={7} label="Overall" />
          <div className="min-w-0 flex-1 space-y-4">
            {rows.map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-muted">{row.label}</span>
                  <span className={`font-mono ${scoreClasses(row.value).text}`}>{row.value}%</span>
                </div>
                <Meter value={row.value} tone={scoreTone(row.value)} />
              </div>
            ))}
          </div>
        </div>
        <div className="border-t border-line px-5 py-4">
          <p className="max-w-[60%] text-xs leading-relaxed text-subtle">
            <span className="font-medium text-foreground">To work on:</span> back up claims about impact with one concrete
            number.
          </p>
        </div>
      </div>

      {/* Floating card */}
      <div className="card-raised absolute -bottom-10 -right-6 w-44 animate-float p-4 xl:-right-12">
        <p className="text-xs font-medium text-subtle">Answer clarity</p>
        <p className="mt-1 font-display text-2xl font-semibold text-good">86%</p>
        <Meter value={86} tone="good" className="mt-2" />
      </div>
    </div>
  );
};

export default Login;
