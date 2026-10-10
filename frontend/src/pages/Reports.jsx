import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  ChevronRightIcon,
  CodeBracketIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppShell from '../components/AppShell';
import { EmptyState, FullPageLoader, Meter, PageHeader, StatCard } from '../components/ui';
import { difficultyClasses, personaFor, personaTone, scoreClasses, scoreTone, toneClasses } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

const CONFIDENCE_TONES = { Low: 'coral', Medium: 'amber', High: 'good' };

// Lets the long "Communication" stat label break cleanly in narrow cards.
const SOFT_HYPHEN = String.fromCharCode(173);

// Reserve two lines for the stat label row so the numbers and meters stay aligned
// across a row when a long label wraps in a narrow card.
const STAT_FILL = '[&>div:first-child]:min-h-[2.5rem]';

const BreakdownCard = ({ title, description, children }) => (
  <div className="card p-6">
    <h2 className="section-title">{title}</h2>
    <p className="mb-6 mt-1 text-sm text-subtle">{description}</p>
    {children}
  </div>
);

// One labelled meter row: name on the left, count + average on the right.
const ScoreRow = ({ label, value, count, leading }) => {
  const avg = Math.round(value);
  return (
    <li className="flex items-center gap-3">
      {leading}
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <span className="min-w-0 truncate text-sm font-medium text-foreground">{label}</span>
          <span className="flex shrink-0 items-baseline gap-3">
            <span className="text-xs text-faint">{count}×</span>
            <span className={`font-mono text-sm ${scoreClasses(avg).text}`}>{avg}%</span>
          </span>
        </div>
        <Meter value={value} tone={scoreTone(avg)} />
      </div>
    </li>
  );
};

const Reports = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/interview/history');
      if (response.data.success) {
        // Only get completed interviews
        const completed = response.data.data.filter(i => i.status === 'completed');
        setInterviews(completed);
      }
    } catch (error) {
      console.error('Error fetching interviews:', error);
      setError('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Calculate statistics
  const totalInterviews = interviews.length;
  const avgOverallScore = interviews.length > 0
    ? Math.round(interviews.reduce((acc, i) => acc + (i.report?.overallScore || 0), 0) / interviews.length)
    : 0;

  const avgCommunicationScore = interviews.length > 0
    ? Math.round(interviews.reduce((acc, i) => acc + (i.report?.communicationScore || 0), 0) / interviews.length)
    : 0;

  const avgTechnicalScore = interviews.length > 0
    ? Math.round(interviews.reduce((acc, i) => acc + (i.report?.technicalScore || 0), 0) / interviews.length)
    : 0;

  // Scores by job role
  const scoresByRole = {};
  interviews.forEach(i => {
    const role = i.jobRole;
    const score = i.report?.overallScore || 0;
    if (!scoresByRole[role]) {
      scoresByRole[role] = { total: 0, count: 0 };
    }
    scoresByRole[role].total += score;
    scoresByRole[role].count += 1;
  });

  // Scores by personality
  const scoresByPersonality = {};
  interviews.forEach(i => {
    const personality = i.personality;
    const score = i.report?.overallScore || 0;
    if (!scoresByPersonality[personality]) {
      scoresByPersonality[personality] = { total: 0, count: 0 };
    }
    scoresByPersonality[personality].total += score;
    scoresByPersonality[personality].count += 1;
  });

  // Scores by difficulty
  const scoresByDifficulty = {
    easy: { total: 0, count: 0 },
    medium: { total: 0, count: 0 },
    hard: { total: 0, count: 0 }
  };
  interviews.forEach(i => {
    const diff = i.difficulty?.toLowerCase() || 'medium';
    const score = i.report?.overallScore || 0;
    if (scoresByDifficulty[diff]) {
      scoresByDifficulty[diff].total += score;
      scoresByDifficulty[diff].count += 1;
    }
  });

  // Confidence level distribution
  const confidenceLevels = { Low: 0, Medium: 0, High: 0 };
  interviews.forEach(i => {
    const level = i.report?.confidenceLevel || 'Medium';
    confidenceLevels[level] = (confidenceLevels[level] || 0) + 1;
  });

  if (loading) {
    return <FullPageLoader label="Loading reports…" />;
  }

  const scoreValueClass = (score) => (score > 0 ? scoreClasses(score).text : 'text-foreground');
  const confidenceEntries = Object.entries(confidenceLevels);
  const confidenceTone = (level) => toneClasses(CONFIDENCE_TONES[level] || 'neutral');

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow={
            totalInterviews > 0
              ? `Based on ${totalInterviews} completed interview${totalInterviews !== 1 ? 's' : ''}`
              : 'Analytics'
          }
          title={<>Performance <span className="text-accent">reports</span></>}
          subtitle="Track your interview performance and progress over time"
        />
      </motion.div>

      {error && (
        <div
          className="mb-6 flex items-start gap-3 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral"
          role="alert"
        >
          <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {totalInterviews > 0 ? (
        <>
          {/* Stats overview */}
          <motion.div {...fadeUp(0.06)} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total interviews" value={totalInterviews} hint="Completed" icon={DocumentTextIcon} tone="sky" className={STAT_FILL} />
            <StatCard
              label="Overall score"
              value={`${avgOverallScore}%`}
              hint="Average"
              icon={TrophyIcon}
              tone="accent"
              valueClassName={scoreValueClass(avgOverallScore)}
              className={STAT_FILL}
            >
              <Meter value={avgOverallScore} tone={scoreTone(avgOverallScore)} className="mt-4" />
            </StatCard>
            <StatCard
              label={`Communi${SOFT_HYPHEN}cation`}
              value={`${avgCommunicationScore}%`}
              hint="Average"
              icon={ChatBubbleLeftRightIcon}
              tone="good"
              valueClassName={scoreValueClass(avgCommunicationScore)}
              className={STAT_FILL}
            >
              <Meter value={avgCommunicationScore} tone={scoreTone(avgCommunicationScore)} className="mt-4" />
            </StatCard>
            <StatCard
              label="Technical"
              value={`${avgTechnicalScore}%`}
              hint="Average"
              icon={CodeBracketIcon}
              tone="amber"
              valueClassName={scoreValueClass(avgTechnicalScore)}
              className={STAT_FILL}
            >
              <Meter value={avgTechnicalScore} tone={scoreTone(avgTechnicalScore)} className="mt-4" />
            </StatCard>
          </motion.div>

          {/* Scores by category */}
          <motion.div {...fadeUp(0.12)} className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <BreakdownCard title="By job role" description="Average overall score per role">
              <ul className="space-y-5">
                {Object.entries(scoresByRole).map(([role, data]) => (
                  <ScoreRow key={role} label={role} value={data.total / data.count} count={data.count} />
                ))}
              </ul>
            </BreakdownCard>

            <BreakdownCard title="By interviewer" description="Average overall score per personality">
              <ul className="space-y-5">
                {Object.entries(scoresByPersonality).map(([personality, data]) => {
                  const Icon = personaFor(personality).icon;
                  const tone = personaTone(personality);
                  return (
                    <ScoreRow
                      key={personality}
                      label={personality}
                      value={data.total / data.count}
                      count={data.count}
                      leading={
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone.soft} ${tone.text}`}>
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                      }
                    />
                  );
                })}
              </ul>
            </BreakdownCard>
          </motion.div>

          {/* Difficulty & confidence */}
          <motion.div {...fadeUp(0.16)} className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <BreakdownCard title="By difficulty" description="Average overall score per level">
              <ul className="space-y-5">
                {Object.entries(scoresByDifficulty).filter(([, data]) => data.count > 0).map(([difficulty, data]) => (
                  <ScoreRow
                    key={difficulty}
                    label={
                      <span className="inline-flex items-center gap-2 capitalize">
                        <span className={`h-2 w-2 rounded-full ${difficultyClasses(difficulty).dot}`} aria-hidden="true" />
                        {difficulty}
                      </span>
                    }
                    value={data.total / data.count}
                    count={data.count}
                  />
                ))}
              </ul>
            </BreakdownCard>

            <BreakdownCard title="Confidence level" description="How confident you came across">
              <div
                className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.07]"
                role="img"
                aria-label={confidenceEntries.map(([level, count]) => `${level}: ${count} interviews`).join(', ')}
              >
                {confidenceEntries.filter(([, count]) => count > 0).map(([level, count]) => (
                  <div
                    key={level}
                    className={`h-full ${confidenceTone(level).bar}`}
                    style={{ flex: `${count} 1 0%` }}
                    title={`${level}: ${count} interviews`}
                  />
                ))}
              </div>
              <ul className="mt-5 divide-y divide-line">
                {confidenceEntries.map(([level, count]) => (
                  <li key={level} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${confidenceTone(level).dot}`} aria-hidden="true" />
                    <span className="flex-1 text-sm font-medium text-foreground">{level}</span>
                    <span className="text-sm text-subtle">{count} interviews</span>
                    <span className="w-12 text-right font-mono text-sm tabular-nums text-muted">
                      {Math.round((count / totalInterviews) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </BreakdownCard>
          </motion.div>

          {/* Recent interviews */}
          <motion.div {...fadeUp(0.2)} className="card overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
              <h2 className="section-title">Recent interviews</h2>
              <Link to="/history" className="inline-flex items-center gap-1 text-sm font-medium text-accent transition hover:text-foreground">
                View all
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {interviews.slice(0, 5).map((interview) => {
                const score = Math.round(interview.report?.overallScore || 0);
                const sc = scoreClasses(score);
                const Icon = personaFor(interview.personality).icon;
                const tone = personaTone(interview.personality);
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
                          {interview.personality} · {new Date(interview.createdAt).toLocaleDateString()}
                        </span>
                      </span>
                      <span className={`rounded-lg px-2.5 py-1 font-mono text-sm ${sc.soft} ${sc.text}`}>{score}%</span>
                      <ChevronRightIcon className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </>
      ) : (
        <motion.div {...fadeUp(0.06)} className="card">
          <EmptyState
            icon={ChartBarIcon}
            title="No reports yet"
            body="Complete interviews to see your performance analytics here"
            action={
              <button onClick={() => navigate('/interview-config')} className="btn-primary">
                Start your first interview
              </button>
            }
          />
        </motion.div>
      )}
    </AppShell>
  );
};

export default Reports;
