import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  MicrophoneIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { Logo, ScoreRing } from '../components/ui';
import { PERSONAS } from '../constants/theme';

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

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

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

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setApiError('');

    try {
      const response = await register({
        name: formData.name,
        email: formData.email,
        password: formData.password
      });

      if (response.success) {
        // Successfully registered, redirect to login
        navigate('/login');
      } else {
        setApiError(response.error || 'Registration failed');
      }
    } catch (error) {
      setApiError(error.error || error.message || 'An error occurred during registration');
    } finally {
      setIsLoading(false);
    }
  };

  const fields = [
    { name: 'name', label: 'Full name', type: 'text', icon: UserIcon, placeholder: 'John Doe', autoComplete: 'name' },
    { name: 'email', label: 'Email address', type: 'email', icon: EnvelopeIcon, placeholder: 'you@example.com', autoComplete: 'email' },
    { name: 'password', label: 'Password', type: 'password', icon: LockClosedIcon, placeholder: '••••••••', autoComplete: 'new-password' },
    { name: 'confirmPassword', label: 'Confirm password', type: 'password', icon: LockClosedIcon, placeholder: '••••••••', autoComplete: 'new-password' },
  ];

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
            Free to use
          </motion.p>
          <motion.h2
            {...fadeUp(0.05)}
            className="mt-4 max-w-xl font-display text-[2.75rem] font-semibold leading-[1.1] tracking-[-0.03em] xl:text-5xl xl:leading-[1.08]"
          >
            From nervous to ready in <span className="text-accent">three steps.</span>
          </motion.h2>
          <motion.ul {...fadeUp(0.12)} className="mt-8 space-y-3">
            {[
              'Choose a job role, or upload your CV for questions about your own experience',
              'Answer out loud to an interviewer that listens and follows up',
              'Get a scored report on every answer right after the call',
            ].map((item) => (
              <li key={item} className="flex max-w-lg items-start gap-3 text-[15px] text-muted">
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </motion.ul>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: EASE }}
            className="mt-12 max-w-md"
          >
            <CallMock />
          </motion.div>
        </aside>

        {/* Form */}
        <motion.div {...fadeUp(0.08)} className="mx-auto w-full max-w-md lg:max-w-none">
          <div className="card-raised p-6 sm:p-8">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] sm:text-[1.75rem]">Create account</h1>
            <p className="mt-2 text-sm text-muted">Get started with your free account</p>

            <form onSubmit={handleSubmit} className="mt-7">
              {/* API Error Message */}
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral"
                >
                  <ExclamationTriangleIcon className="mt-px h-5 w-5 shrink-0" />
                  <p>{apiError}</p>
                </motion.div>
              )}

              <div className="space-y-5">
                {fields.map((field) => {
                  const Icon = field.icon;
                  const id = `register-${field.name}`;
                  const error = errors[field.name];
                  return (
                    <div key={field.name}>
                      <label htmlFor={id} className="label">
                        {field.label}
                      </label>
                      <div className="relative">
                        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
                        <input
                          id={id}
                          type={field.type}
                          name={field.name}
                          autoComplete={field.autoComplete}
                          value={formData[field.name]}
                          onChange={handleChange}
                          aria-invalid={error ? 'true' : undefined}
                          aria-describedby={error ? `${id}-error` : undefined}
                          className={`input min-h-[44px] pl-10 ${error ? 'input-error' : ''}`}
                          placeholder={field.placeholder}
                        />
                      </div>
                      {error && (
                        <p id={`${id}-error`} className="mt-1.5 text-sm text-coral">
                          {error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <button type="submit" disabled={isLoading} className="btn-primary btn-lg mt-7 w-full">
                {isLoading ? (
                  <>
                    <ButtonSpinner />
                    <span>Creating account...</span>
                  </>
                ) : (
                  'Create account'
                )}
              </button>
            </form>

            {/* Footer */}
            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-accent transition-colors hover:text-foreground">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

// Static example of a live interview call, echoing the landing page's hero.
const CallMock = () => {
  const persona = PERSONAS['Friendly HR'];
  const Icon = persona.icon;
  return (
    <div className="relative" aria-hidden="true">
      <div className="card-raised overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-good/10 text-good">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">{persona.name}</p>
              <p className="truncate text-xs text-subtle">Data Analyst · Easy</p>
            </div>
          </div>
          <span className="badge-coral">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-coral" />
            <span className="font-mono">Live 02:41</span>
          </span>
        </div>

        <div className="flex items-center gap-5 px-5 py-5">
          <div className="relative grid h-16 w-16 shrink-0 place-items-center">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/20" />
            <span className="relative grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#5fe0a8] to-[#1f9e6b] shadow-glow">
              <MicrophoneIcon className="h-5 w-5 text-accent-foreground" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex h-7 items-center gap-1">
              {Array.from({ length: 22 }).map((_, i) => (
                <span
                  key={i}
                  className="w-1 origin-center animate-voice-bar rounded-full bg-accent"
                  style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${i * 60}ms` }}
                />
              ))}
            </div>
            <p className="mt-2 text-xs font-medium text-subtle">Interviewer is speaking…</p>
          </div>
        </div>

        <div className="border-t border-line px-5 py-4">
          <div className="max-w-[68%] rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-4 py-2.5 text-sm text-foreground">
            {persona.sample}
          </div>
        </div>
      </div>

      {/* Floating card */}
      <div className="card-raised absolute -bottom-8 -right-6 flex items-center gap-3 p-3 pr-5 [animation-delay:1.5s] animate-float xl:-right-16">
        <ScoreRing score={84} size={52} stroke={5} />
        <div>
          <p className="text-sm font-semibold">Report ready</p>
          <p className="text-xs text-subtle">5 answers scored</p>
        </div>
      </div>
    </div>
  );
};

export default Register;
