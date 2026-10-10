import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRightIcon,
  ArrowTrendingUpIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  FireIcon,
  MicrophoneIcon,
  PhoneXMarkIcon,
  PlusIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppShell from '../components/AppShell';
import {
  ContinuousTabs,
  EmptyState,
  Eyebrow,
  Logo,
  LogoMark,
  Marquee,
  Meter,
  PageHeader,
  Reveal,
  ScoreRing,
  Spinner,
  SpotlightCard,
  StatCard,
} from '../components/ui';
import { PERSONAS, personaFor, personaTone, scoreClasses, scoreTone, toneClasses } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

const Home = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    interviews: [],
    stats: {
      total: 0,
      completed: 0,
      avgScore: 0,
      improving: false,
      streak: 0,
      bestScore: 0,
      bestPersonality: '',
      bestRole: ''
    },
    personalityScores: {},
    roleScores: {},
    recentImprovement: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated]);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/api/interview/history');
      if (response.data.success) {
        const allInterviews = response.data.data;
        // The API returns newest first; work oldest → newest so "recent" and
        // "last 3 vs previous 3" below really use the most recent interviews.
        const completed = allInterviews
          .filter(i => i.status === 'completed')
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

        let streak = 0;
        if (completed.length > 0) {
          const dates = [...new Set(completed.map(i => new Date(i.createdAt).toDateString()))];
          dates.sort((a, b) => new Date(b) - new Date(a));

          let currentStreak = 1;
          for (let i = 0; i < dates.length - 1; i++) {
            const diffDays = Math.ceil((new Date(dates[i]) - new Date(dates[i + 1])) / (1000 * 60 * 60 * 24));
            if (diffDays === 1) {
              currentStreak++;
            } else {
              break;
            }
          }
          streak = currentStreak;
        }

        let bestScore = 0;
        let bestPersonality = '';
        let bestRole = '';

        const personalityScores = {};
        const roleScores = {};

        completed.forEach(i => {
          const score = i.report?.overallScore || 0;

          if (score > bestScore) {
            bestScore = score;
            bestPersonality = i.personality;
            bestRole = i.jobRole;
          }

          if (!personalityScores[i.personality]) {
            personalityScores[i.personality] = { total: 0, count: 0 };
          }
          personalityScores[i.personality].total += score;
          personalityScores[i.personality].count += 1;

          if (!roleScores[i.jobRole]) {
            roleScores[i.jobRole] = { total: 0, count: 0 };
          }
          roleScores[i.jobRole].total += score;
          roleScores[i.jobRole].count += 1;
        });

        let recentImprovement = 0;
        if (completed.length >= 6) {
          const last3 = completed.slice(-3).map(i => i.report?.overallScore || 0);
          const prev3 = completed.slice(-6, -3).map(i => i.report?.overallScore || 0);
          const avgLast3 = last3.reduce((a, b) => a + b, 0) / 3;
          const avgPrev3 = prev3.reduce((a, b) => a + b, 0) / 3;
          recentImprovement = Math.round(avgLast3 - avgPrev3);
        }

        const avgScore = completed.length > 0
          ? Math.round(completed.reduce((acc, i) => acc + (i.report?.overallScore || 0), 0) / completed.length)
          : 0;

        setDashboardData({
          interviews: completed.slice(-5).reverse(),
          stats: {
            total: allInterviews.length,
            completed: completed.length,
            avgScore: avgScore,
            improving: recentImprovement > 0,
            streak: streak,
            bestScore: bestScore,
            bestPersonality: bestPersonality,
            bestRole: bestRole
          },
          personalityScores: personalityScores,
          roleScores: roleScores,
          recentImprovement: recentImprovement
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((startOf(new Date()) - startOf(date)) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  // ========== DASHBOARD FOR LOGGED-IN USERS ==========
  if (isAuthenticated) {
    const { stats, recentImprovement } = dashboardData;
    const firstName = user?.name?.split(' ')[0] || 'there';
    const byAverage = (a, b) => (b[1].total / b[1].count) - (a[1].total / a[1].count);
    const personalityRows = Object.entries(dashboardData.personalityScores).sort(byAverage);
    const roleRows = Object.entries(dashboardData.roleScores).sort(byAverage).slice(0, 5);

    return (
      <AppShell onLogout={handleLogout}>
        <motion.div {...fadeUp(0)}>
          <PageHeader
            eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            title={<>Welcome back, <span className="text-accent">{firstName}</span></>}
            subtitle="Here's how your interview practice is going."
            actions={
              <button onClick={() => navigate('/interview-config')} className="btn-primary">
                <PlusIcon className="h-4 w-4" />
                New interview
              </button>
            }
          />
        </motion.div>

        <motion.div {...fadeUp(0.06)} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Current streak"
            value={`${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`}
            hint="Consecutive days"
            icon={FireIcon}
            tone="amber"
          />
          <StatCard
            label="Best score"
            value={`${stats.bestScore}%`}
            hint={stats.bestRole ? `${stats.bestRole} · ${stats.bestPersonality}` : 'No interviews yet'}
            icon={TrophyIcon}
            tone="good"
          />
          <StatCard
            label="Improvement"
            value={`${recentImprovement >= 0 ? '+' : ''}${recentImprovement}%`}
            hint="Last 3 vs previous 3"
            icon={ArrowTrendingUpIcon}
            tone="accent"
            valueClassName={recentImprovement > 0 ? 'text-good' : recentImprovement < 0 ? 'text-coral' : 'text-foreground'}
          />
          <StatCard
            label="Completed"
            value={stats.completed}
            hint={`Out of ${stats.total} started`}
            icon={ClipboardDocumentListIcon}
            tone="sky"
          />
        </motion.div>

        {/* Performance breakdowns */}
        <motion.div {...fadeUp(0.12)} className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-6">
            <h2 className="section-title">By interviewer</h2>
            <p className="mb-6 mt-1 text-sm text-subtle">Average score with each personality</p>
            {personalityRows.length === 0 ? (
              <p className="text-sm text-faint">Finish an interview to see this.</p>
            ) : (
              <ul className="space-y-5">
                {personalityRows.map(([personality, data]) => {
                  const avg = Math.round(data.total / data.count);
                  const persona = personaFor(personality);
                  const tone = personaTone(personality);
                  const Icon = persona.icon;
                  return (
                    <li key={personality} className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone.soft} ${tone.text}`}>
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">{personality}</span>
                          <span className={`font-mono text-sm ${scoreClasses(avg).text}`}>{avg}%</span>
                        </div>
                        <Meter value={avg} tone={scoreTone(avg)} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h2 className="section-title">By role</h2>
            <p className="mb-6 mt-1 text-sm text-subtle">Your five strongest job roles</p>
            {roleRows.length === 0 ? (
              <p className="text-sm text-faint">Finish an interview to see this.</p>
            ) : (
              <ul className="space-y-5">
                {roleRows.map(([role, data]) => {
                  const avg = Math.round(data.total / data.count);
                  return (
                    <li key={role}>
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium">{role}</span>
                        <span className="flex items-baseline gap-3">
                          <span className="text-xs text-faint">{data.count}×</span>
                          <span className={`font-mono text-sm ${scoreClasses(avg).text}`}>{avg}%</span>
                        </span>
                      </div>
                      <Meter value={avg} tone={scoreTone(avg)} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </motion.div>

        {/* Recent interviews */}
        <motion.div {...fadeUp(0.18)} className="card overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
            <h2 className="section-title">Recent interviews</h2>
            <Link to="/history" className="inline-flex items-center gap-1 text-sm font-medium text-accent transition hover:text-foreground">
              View all
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center py-14">
              <Spinner className="h-6 w-6" />
            </div>
          ) : dashboardData.interviews.length === 0 ? (
            <EmptyState
              icon={MicrophoneIcon}
              title="No interviews yet"
              body="Pick a role and an interviewer, then talk it through out loud. Your report shows up here."
              action={
                <button onClick={() => navigate('/interview-config')} className="btn-primary">
                  Start your first interview
                </button>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {dashboardData.interviews.map((interview) => {
                const score = Math.round(interview.report?.overallScore || 0);
                const persona = personaFor(interview.personality);
                const tone = personaTone(interview.personality);
                const sc = scoreClasses(score);
                const Icon = persona.icon;
                return (
                  <li key={interview._id}>
                    <button
                      onClick={() => navigate(`/interview-report/${interview._id}`)}
                      className="group flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-white/[0.02]"
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone.soft} ${tone.text}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-foreground">{interview.jobRole}</span>
                        <span className="mt-0.5 block truncate text-sm text-subtle">
                          {interview.personality} · {formatDate(interview.createdAt)}
                        </span>
                      </span>
                      <span className={`rounded-lg px-2.5 py-1 font-mono text-sm ${sc.soft} ${sc.text}`}>{score}%</span>
                      <ChevronRightIcon className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </motion.div>
      </AppShell>
    );
  }

  // ========== MARKETING PAGE FOR NON-LOGGED-IN USERS ==========
  return <Landing />;
};

// ---------------------------------------------------------------------------
// Public landing page
// ---------------------------------------------------------------------------

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#interviewers', label: 'Interviewers' },
  { href: '#faq', label: 'FAQ' },
];

const ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Data Analyst',
  'DevOps Engineer',
  'Product Manager',
  'Data Scientist',
  'Mobile Developer',
  'HR Manager',
];

const FAQS = [
  {
    q: 'Is it free?',
    a: "Yes. Create an account and start practicing right away — there's no paid plan.",
  },
  {
    q: 'Do I need a microphone?',
    a: "Yes. Interviews are spoken, so you'll need a working microphone and a modern browser such as Chrome or Edge. A live transcript follows the conversation on screen.",
  },
  {
    q: 'What happens to my CV?',
    a: 'When you upload a PDF or DOCX, your skills, experience and projects are extracted so the interviewer can ask about them. You can remove it at any time.',
  },
  {
    q: 'How are my answers scored?',
    a: 'After the call, the full transcript is reviewed by AI. You get an overall score, communication and technical scores, and feedback on each answer — based only on what you actually said.',
  },
  {
    q: 'Which roles can I practice for?',
    a: 'Pick one of the job roles in the app — frontend, backend, data, product and more — or upload your CV and let the questions follow your own background.',
  },
  {
    q: 'Can I keep my results?',
    a: 'Every report can be downloaded as a PDF, and your history keeps all past interviews so you can see how you improve.',
  },
];

const SectionIntro = ({ kicker, title, body, center = false }) => (
  <Reveal className={`mb-12 max-w-2xl ${center ? 'mx-auto text-center' : ''}`}>
    <p className="kicker">{kicker}</p>
    <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] sm:text-[2.6rem] sm:leading-[1.15]">{title}</h2>
    {body && <p className="mt-4 text-lg leading-relaxed text-muted">{body}</p>}
  </Reveal>
);

const TopNav = () => {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        scrolled ? 'border-line bg-background/80 backdrop-blur-xl' : 'border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-ghost hidden sm:inline-flex">
            Log in
          </Link>
          <Link to="/register" className="btn-primary">
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
};

const Landing = () => {
  const [feature, setFeature] = useState('voice');

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <TopNav />

      {/* Hero */}
      <section className="relative">
        <div aria-hidden="true" className="page-glow" />
        <div aria-hidden="true" className="bg-grid absolute inset-x-0 top-0 h-[40rem]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pb-20 pt-32 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-28 lg:pt-40">
          <div>
            <motion.span {...fadeUp(0)} className="badge-accent mb-6 inline-flex px-2.5 py-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              Voice interviews, tailored to your CV
            </motion.span>
            <motion.h1
              {...fadeUp(0.05)}
              className="font-display text-[clamp(2.4rem,5.2vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.03em]"
            >
              Practice real interviews with an AI that <span className="text-accent">actually listens.</span>
            </motion.h1>
            <motion.p {...fadeUp(0.12)} className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Answer out loud to an AI interviewer that asks follow-up questions like a real one. When you hang up, you get a
              scored report on every answer.
            </motion.p>
            <motion.div {...fadeUp(0.18)} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary btn-lg">
                Start a free interview
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a href="#how" className="btn-secondary btn-lg">
                See how it works
              </a>
            </motion.div>
            <motion.ul {...fadeUp(0.24)} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              {['Free to use', 'Runs in your browser', 'Report right after the call'].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <CheckCircleIcon className="h-4 w-4 text-accent" />
                  {item}
                </li>
              ))}
            </motion.ul>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
          >
            <HeroVisual />
          </motion.div>
        </div>
      </section>

      {/* Roles strip */}
      <section aria-label="Roles you can practice for" className="border-y border-line bg-surface/40">
        <p className="pt-6 text-center text-sm text-subtle">Practice for the role you're applying to</p>
        <Marquee items={ROLES} className="border-0 py-5" />
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* How it works */}
        <section id="how" className="scroll-mt-24 pt-24 sm:pt-32">
          <SectionIntro
            kicker="How it works"
            title="From nervous to ready in three steps"
            body="No scheduling and no awkward small talk with a stranger. Just you, a microphone and an interviewer who doesn't get tired."
          />
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              { title: 'Set it up', body: 'Choose a job role, or upload your CV so the questions are about your own projects and experience.', visual: <StepSetup /> },
              { title: 'Talk it through', body: 'Your interviewer speaks, listens and asks follow-ups. You answer out loud with a live transcript on screen.', visual: <StepTalk /> },
              { title: 'Read your report', body: 'See your scores, what went well and what to fix, answer by answer. Download it or track it over time.', visual: <StepReview /> },
            ].map((step, i) => (
              <Reveal key={step.title} delay={i * 0.06} className="h-full">
                <li className="card flex h-full flex-col p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-accent/30 bg-accent/10 font-display text-sm font-semibold text-accent">
                      {i + 1}
                    </span>
                    <h3 className="font-display text-lg font-semibold">{step.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{step.body}</p>
                  <div className="mt-6 flex-1">{step.visual}</div>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 pt-24 sm:pt-32">
          <SectionIntro
            kicker="Features"
            title="Everything a real interview has, minus the pressure"
            body="Built around the parts of an interview that are hardest to practice alone."
          />
          <Reveal>
            <ContinuousTabs
              layoutId="landing-features"
              ariaLabel="Features"
              value={feature}
              onChange={setFeature}
              tabs={[
                { id: 'voice', label: 'Voice interview' },
                { id: 'cv', label: 'CV-tailored questions' },
                { id: 'report', label: 'Scored report' },
                { id: 'progress', label: 'Progress tracking' },
              ]}
            />
            <FeaturePanel id={feature} />
          </Reveal>
        </section>

        {/* Interviewers */}
        <section id="interviewers" className="scroll-mt-24 pt-24 sm:pt-32">
          <SectionIntro
            kicker="Interviewers"
            title="Choose who sits across the table"
            body="Four personalities, each with a different way of questioning you."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(PERSONAS).map((persona, i) => {
              const t = toneClasses(persona.tone);
              const Icon = persona.icon;
              return (
                <Reveal key={persona.id} delay={i * 0.05} className="h-full">
                  <SpotlightCard className="h-full p-6">
                    <div className="flex items-start justify-between">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${t.soft} ${t.text}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className={t.badge}>{persona.role}</span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold">{persona.name}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{persona.blurb}</p>
                    <blockquote className="panel mt-5 px-4 py-3 text-sm italic text-foreground/90">“{persona.sample}”</blockquote>
                  </SpotlightCard>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 pt-24 sm:pt-32">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <SectionIntro kicker="FAQ" title="Questions, answered" body="Anything else? Create an account and try a short interview — it takes a couple of minutes." />
            <Reveal className="space-y-3">
              {FAQS.map((item) => (
                <details key={item.q} className="card group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-foreground">
                    {item.q}
                    <ChevronDownIcon className="h-5 w-5 shrink-0 text-subtle transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        {/* CTA */}
        <section className="pb-24 pt-24 sm:pb-32 sm:pt-32">
          <Reveal className="relative overflow-hidden rounded-3xl border border-accent/20 bg-surface px-6 py-16 text-center sm:px-12 sm:py-20">
            <div aria-hidden="true" className="page-glow" />
            <div aria-hidden="true" className="bg-grid absolute inset-0" />
            <div className="relative">
              <LogoMark className="mx-auto h-12 w-12" />
              <h2 className="mx-auto mt-6 max-w-2xl font-display text-3xl font-semibold tracking-[-0.02em] sm:text-5xl sm:leading-[1.1]">
                Your next interview starts with a <span className="text-accent">practice run</span>
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-lg text-muted">Set up your first interview in a couple of minutes.</p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to="/register" className="btn-primary btn-lg">
                  Create a free account
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary btn-lg">
                  Log in
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </div>

      <footer className="border-t border-line bg-[#080809]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Practice job interviews out loud with an AI interviewer, then read an honest, scored report.
            </p>
          </div>
          <nav aria-label="Product">
            <p className="eyebrow">Product</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="text-muted transition-colors hover:text-foreground">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="eyebrow">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/login" className="text-muted transition-colors hover:text-foreground">Log in</Link></li>
              <li><Link to="/register" className="text-muted transition-colors hover:text-foreground">Create an account</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} AI Interview Pro</span>
            <span>Built with React, Node.js, MongoDB, Vapi and Gemini</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

// ---------- Landing illustrations (static, decorative) ----------

const VoiceBars = ({ count = 18, className = '' }) => (
  <div className={`flex items-center gap-1 ${className}`} aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => (
      <span
        key={i}
        className="w-1 origin-center animate-voice-bar rounded-full bg-accent"
        style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${i * 60}ms` }}
      />
    ))}
  </div>
);

const Bubble = ({ from = 'ai', children, faded = false }) =>
  from === 'ai' ? (
    <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-line bg-white/[0.03] px-4 py-2.5 text-sm text-foreground">{children}</div>
  ) : (
    <div
      className={`ml-auto max-w-[88%] rounded-2xl rounded-tr-md px-4 py-2.5 text-sm ring-1 ring-inset ${
        faded ? 'text-subtle ring-line' : 'bg-accent/10 text-foreground ring-accent/25'
      }`}
    >
      {children}
    </div>
  );

const HeroVisual = () => {
  const persona = PERSONAS['Strict Technical'];
  const Icon = persona.icon;
  return (
    <div className="relative mx-auto max-w-lg lg:max-w-none">
      <div className="card-raised overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky/10 text-sky">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">{persona.name}</p>
              <p className="text-xs text-subtle">Frontend Developer · Medium</p>
            </div>
          </div>
          <span className="badge-coral">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-coral" />
            <span className="font-mono">Live 04:12</span>
          </span>
        </div>

        <div className="flex flex-col items-center px-6 pb-6 pt-8">
          <div className="relative grid h-32 w-32 place-items-center">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/20" />
            <span className="absolute inset-3 rounded-full border border-accent/20" />
            <span className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-[#5fe0a8] to-[#1f9e6b] shadow-glow">
              <MicrophoneIcon className="h-8 w-8 text-accent-foreground" />
            </span>
          </div>
          <VoiceBars className="mt-6 h-8" />
          <p className="mt-2 text-xs font-medium text-subtle">Interviewer is speaking…</p>
        </div>

        <div className="space-y-3 border-t border-line px-5 py-5">
          <Bubble>Walk me through how React decides when to re-render a component.</Bubble>
          <Bubble from="me">When its state or props change, or when its parent re-renders, unless it's memoized…</Bubble>
          <Bubble from="me" faded>
            And with context…
          </Bubble>
        </div>

        <div className="flex items-center justify-center gap-3 border-t border-line px-5 py-4">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-surface-3 text-foreground">
            <MicrophoneIcon className="h-5 w-5" />
          </span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-coral text-background">
            <PhoneXMarkIcon className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Floating cards */}
      <div className="card-raised absolute -right-3 top-24 hidden w-52 animate-float p-4 sm:block lg:-right-8">
        <p className="text-xs font-medium text-subtle">Answer clarity</p>
        <p className="mt-1 font-display text-2xl font-semibold text-good">86%</p>
        <Meter value={86} tone="good" className="mt-2" />
      </div>
      <div className="card-raised absolute -bottom-8 -left-3 flex items-center gap-3 p-3 pr-5 [animation-delay:1.5s] sm:animate-float lg:-left-10">
        <ScoreRing score={82} size={56} stroke={5} />
        <div>
          <p className="text-sm font-semibold">Report ready</p>
          <p className="text-xs text-subtle">8 answers scored</p>
        </div>
      </div>
    </div>
  );
};

const StepSetup = () => (
  <div className="panel space-y-3 p-4">
    <div className="flex items-center gap-3 rounded-lg border border-accent/25 bg-accent/[0.06] px-3 py-2">
      <DocumentTextIcon className="h-5 w-5 text-accent" />
      <span className="truncate text-sm">resume_sara.pdf</span>
      <CheckCircleIcon className="ml-auto h-4 w-4 text-good" />
    </div>
    <div className="flex flex-wrap gap-1.5">
      {['React', 'TypeScript', 'Node.js', 'REST APIs'].map((s) => (
        <span key={s} className="badge-neutral">{s}</span>
      ))}
    </div>
  </div>
);

const StepTalk = () => (
  <div className="panel flex flex-col items-center gap-3 p-4">
    <VoiceBars count={22} className="h-10" />
    <span className="text-xs font-medium text-subtle">Question 3 of 5 · 02:41</span>
  </div>
);

const StepReview = () => (
  <div className="panel space-y-3 p-4">
    {[
      { label: 'Communication', value: 86 },
      { label: 'Technical depth', value: 74 },
      { label: 'Confidence', value: 58 },
    ].map((m) => (
      <div key={m.label}>
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted">{m.label}</span>
          <span className={`font-mono ${scoreClasses(m.value).text}`}>{m.value}%</span>
        </div>
        <Meter value={m.value} tone={scoreTone(m.value)} />
      </div>
    ))}
  </div>
);

const FEATURES = {
  voice: {
    title: 'A real conversation, not a quiz',
    body: 'Your interviewer speaks, waits for your answer and follows up on what you said. You see a live transcript of both sides as you go.',
    points: ['Natural back-and-forth with follow-up questions', 'Live transcript of the whole call', 'Mute, pause or end whenever you need'],
  },
  cv: {
    title: 'Questions about your own experience',
    body: 'Upload your CV and the interviewer asks about the projects, skills and roles on it — just like a real recruiter would.',
    points: ['PDF and DOCX supported', 'Skills, projects and experience detected automatically', 'Or skip it and pick any job role'],
  },
  report: {
    title: 'Know exactly what to fix',
    body: 'When you hang up, the transcript is reviewed and scored. Feedback is based only on what you actually said.',
    points: ['Overall, communication and technical scores', 'Every question with your answer, a score and a note', 'Download the full report as a PDF'],
  },
  progress: {
    title: 'See yourself get better',
    body: 'Every interview is saved, so you can compare scores across roles and interviewers and spot what to practice next.',
    points: ['History of every interview', 'Averages by role and by interviewer', 'Streaks and improvement over time'],
  },
};

const FeaturePanel = ({ id }) => {
  const f = FEATURES[id] || FEATURES.voice;
  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="card mt-6 grid gap-10 p-6 sm:p-10 lg:grid-cols-2 lg:items-center"
    >
      <div>
        <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">{f.title}</h3>
        <p className="mt-3 leading-relaxed text-muted">{f.body}</p>
        <ul className="mt-6 space-y-3">
          {f.points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-sm text-foreground">
              <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div>{id === 'cv' ? <CvVisual /> : id === 'report' ? <ReportVisual /> : id === 'progress' ? <ProgressVisual /> : <VoiceVisual />}</div>
    </motion.div>
  );
};

const VoiceVisual = () => (
  <div className="panel space-y-3 p-5">
    <div className="flex items-center justify-between">
      <Eyebrow>Live transcript</Eyebrow>
      <span className="font-mono text-xs text-subtle">03:27</span>
    </div>
    <Bubble>Tell me about a time a project didn't go to plan.</Bubble>
    <Bubble from="me">On my last internship, a supplier API changed a week before launch…</Bubble>
    <Bubble>What did you do first?</Bubble>
    <VoiceBars count={26} className="h-7 pt-2" />
  </div>
);

const CvVisual = () => (
  <div className="panel p-5">
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
        <DocumentTextIcon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">Sara Ben Ali</p>
        <p className="text-xs text-subtle">Detected role · Frontend Developer</p>
      </div>
      <span className="badge-good ml-auto">Parsed</span>
    </div>
    <p className="eyebrow mt-5">Key skills</p>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js', 'Jest'].map((s) => (
        <span key={s} className="badge-neutral">{s}</span>
      ))}
    </div>
    <p className="eyebrow mt-5">The interviewer will ask about</p>
    <p className="mt-2 rounded-lg border border-line bg-white/[0.02] px-3 py-2 text-sm text-foreground/90">
      “You rebuilt the checkout flow at Medina Labs — what was the hardest trade-off?”
    </p>
  </div>
);

const ReportVisual = () => (
  <div className="panel p-5">
    <div className="flex items-center gap-5">
      <ScoreRing score={82} size={96} stroke={7} label="Overall" />
      <div className="flex-1 space-y-3">
        {[
          { label: 'Communication', value: 86 },
          { label: 'Technical', value: 77 },
        ].map((m) => (
          <div key={m.label}>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-muted">{m.label}</span>
              <span className={`font-mono ${scoreClasses(m.value).text}`}>{m.value}%</span>
            </div>
            <Meter value={m.value} tone={scoreTone(m.value)} />
          </div>
        ))}
      </div>
    </div>
    <div className="mt-5 rounded-lg border border-line bg-white/[0.02] p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium">How would you find a memory leak in a Node.js service?</p>
        <span className="badge-amber font-mono">68%</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-subtle">Good start with heap snapshots. Name the tool you'd use and how you'd confirm the fix.</p>
    </div>
  </div>
);

const ProgressVisual = () => {
  const scores = [52, 61, 58, 66, 71, 69, 78, 84];
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <Eyebrow>Last 8 interviews</Eyebrow>
        <span className="badge-good">+15% improvement</span>
      </div>
      <div className="mt-6 flex h-36 items-end gap-2">
        {scores.map((s, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <div
              className={`w-full rounded-t-md ${i === scores.length - 1 ? 'bg-accent' : 'bg-accent/25'}`}
              style={{ height: `${s}%` }}
            />
            <span className="font-mono text-[10px] text-faint">{s}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
