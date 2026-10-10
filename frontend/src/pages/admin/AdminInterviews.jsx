import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useConfirm } from '../../context/DialogProvider';
import {
  ArrowTrendingUpIcon,
  ChatBubbleBottomCenterTextIcon,
  CheckCircleIcon,
  ClockIcon,
  DocumentTextIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  TrashIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import AppShell from '../../components/AppShell';
import { Meter, Modal, PageHeader, ScoreRing, Spinner, StatCard, EmptyState } from '../../components/ui';
import { difficultyClasses, personaFor, personaTone, scoreClasses, scoreTone, statusClasses } from '../../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Score pill; neutral while there is no score yet (in progress, failed...).
const scorePill = (score) =>
  score > 0 ? `${scoreClasses(score).soft} ${scoreClasses(score).text}` : 'bg-white/[0.04] text-subtle';

const PersonaChip = ({ name }) => {
  // The original printed the raw value, so an empty value shows nothing.
  if (!name) return null;
  const Icon = personaFor(name).icon;
  return (
    <span className={`${personaTone(name).badge} max-w-full`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  );
};

const StatusChip = ({ status }) => (
  <span className={`${statusClasses(status).badge} capitalize`}>
    <span className={`h-1.5 w-1.5 rounded-full ${statusClasses(status).dot}`} aria-hidden="true" />
    {status}
  </span>
);

const ScoreBar = ({ label, score }) => (
  <div className="panel p-4">
    <div className="mb-3 flex items-baseline justify-between gap-2">
      <h3 className="text-sm font-medium text-muted">{label}</h3>
      <span className={`font-mono text-sm tabular-nums ${scoreClasses(score).text}`}>{score}%</span>
    </div>
    <Meter value={score} tone={scoreTone(score)} />
  </div>
);

const AdminInterviews = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { user, logout } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [interviewQuery, setInterviewQuery] = useState('');
  const [interviewStatus, setInterviewStatus] = useState('all');
  const [deletingId, setDeletingId] = useState(null);
  const [systemStats, setSystemStats] = useState({
    totalInterviews: 0,
    avgOverallScore: 0,
    totalDuration: 0
  });

  // Report modal state
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [viewingReport, setViewingReport] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchInterviews();
    fetchSystemStats();
  }, [user]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchInterviews();
    }, 300);
    return () => clearTimeout(timeout);
  }, [interviewQuery, interviewStatus]);

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const response = await adminService.listInterviews({ q: interviewQuery, status: interviewStatus });
      if (response.success) {
        setInterviews(response.data || []);
        setError(null);
      } else {
        setError('Failed to load interviews');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load interviews');
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemStats = async () => {
    try {
      const response = await adminService.getSystemStats();
      if (response.success) {
        setSystemStats(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch system stats:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteInterview = async (id) => {
    if (!(await confirm({ title: 'Delete interview?', message: 'This action cannot be undone.', confirmText: 'Delete', tone: 'danger' }))) {
      return;
    }
    try {
      setDeletingId(id);
      await adminService.deleteInterview(id);
      fetchInterviews();
      fetchSystemStats();
    } catch (err) {
      setError(err.message || 'Failed to delete interview');
    } finally {
      setDeletingId(null);
    }
  };

  const handleViewReport = async (interviewId) => {
    try {
      setViewingReport(true);
      const response = await adminService.getInterviewById(interviewId);
      if (response.success) {
        setSelectedInterview(response.data);
        setShowReportModal(true);
      } else {
        setError('Failed to load interview report');
      }
    } catch (err) {
      setError(err.message || 'Failed to load interview report');
    } finally {
      setViewingReport(false);
    }
  };

  const calculateOverallScore = (interview) => {
    if (!interview) return 0;

    if (interview.report?.overallScore && interview.report.overallScore > 0) {
      return interview.report.overallScore;
    }

    if (interview.questions && interview.questions.length > 0) {
      const scores = interview.questions.filter(q => q.score && q.score > 0).map(q => q.score);
      if (scores.length > 0) {
        return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      }
    }

    return 0;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleString();
  };

  const formatCreated = (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Unknown');

  // Row actions, shared by the desktop table and the mobile list.
  const rowActions = (item) => (
    <div className="inline-flex items-center">
      <button
        type="button"
        onClick={() => handleViewReport(item._id)}
        disabled={viewingReport}
        title="View full report"
        aria-label={`View report for ${item.user?.name || 'this interview'}`}
        className="btn-icon hover:text-accent"
      >
        <EyeIcon className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        onClick={() => handleDeleteInterview(item._id)}
        disabled={deletingId === item._id}
        title="Delete interview"
        aria-label={`Delete interview for ${item.user?.name || 'this user'}`}
        className="btn-icon hover:bg-coral/10 hover:text-coral"
      >
        {deletingId === item._id ? <Spinner className="h-4 w-4" /> : <TrashIcon className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );

  const overall = calculateOverallScore(selectedInterview);
  const report = selectedInterview?.report;

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="Admin"
          title="Interviews"
          subtitle="Review and manage all interview sessions across the platform."
        />
      </motion.div>

      {/* Headline numbers */}
      <motion.div {...fadeUp(0.06)} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          label="Total interviews"
          value={systemStats.totalInterviews}
          hint="Across all users"
          icon={DocumentTextIcon}
          tone="good"
        />
        <StatCard
          label="Average score"
          value={`${systemStats.avgOverallScore}%`}
          hint="Across all interviews"
          icon={TrophyIcon}
          tone="amber"
          valueClassName={scoreClasses(systemStats.avgOverallScore).text}
        />
        <StatCard
          label="Total duration"
          value={`${Math.floor(systemStats.totalDuration / 60)} min`}
          hint="Combined call time"
          icon={ClockIcon}
          tone="sky"
          className="col-span-2 lg:col-span-1"
        />
      </motion.div>

      {/* Sessions */}
      <motion.div {...fadeUp(0.12)} className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="relative w-full sm:max-w-sm">
            <label htmlFor="interview-search" className="sr-only">Search interviews</label>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              id="interview-search"
              value={interviewQuery}
              onChange={(event) => setInterviewQuery(event.target.value)}
              placeholder="Search by user or role..."
              className="input pl-10"
            />
          </div>
          {!loading && (
            <p className="text-sm text-subtle">
              <span className="font-mono tabular-nums text-foreground">{interviews.length}</span>{' '}
              {interviews.length === 1 ? 'interview' : 'interviews'}
            </p>
          )}
        </div>

        {error && (
          <div className="mx-4 mt-4 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral sm:mx-6" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16">
            <Spinner className="h-6 w-6" />
            <p className="eyebrow">Loading interviews…</p>
          </div>
        ) : interviews.length === 0 ? (
          <EmptyState icon={DocumentTextIcon} title="No interviews found." body="Try a different search." />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    <th scope="col" className="px-6 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Personality</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Score</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                    <th scope="col" className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {interviews.map((item) => (
                    <tr key={item._id} className="table-row">
                      <td className="max-w-[220px] px-6 py-3">
                        <p className="truncate font-medium text-foreground">{item.user?.name || 'Unknown'}</p>
                        <p className="truncate text-xs text-subtle">{item.user?.email || 'No email'}</p>
                      </td>
                      <td className="px-4 py-3 capitalize text-muted">{item.jobRole}</td>
                      <td className="px-4 py-3">
                        <PersonaChip name={item.personality} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`inline-block rounded-lg px-2 py-0.5 font-mono text-xs tabular-nums ${scorePill(item.overallScore || 0)}`}>
                          {item.overallScore || 0}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusChip status={item.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted">{formatCreated(item)}</td>
                      <td className="px-6 py-1.5 text-right">
                        <div className="-mr-3">{rowActions(item)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-line md:hidden">
              {interviews.map((item) => (
                <li key={item._id} className="px-4 pb-2 pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{item.user?.name || 'Unknown'}</p>
                      <p className="truncate text-xs text-subtle">{item.user?.email || 'No email'}</p>
                    </div>
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 font-mono text-xs tabular-nums ${scorePill(item.overallScore || 0)}`}>
                      {item.overallScore || 0}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm capitalize text-muted">{item.jobRole}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <PersonaChip name={item.personality} />
                    <StatusChip status={item.status} />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <span className="text-xs tabular-nums text-subtle">{formatCreated(item)}</span>
                    <div className="-mr-3">{rowActions(item)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </motion.div>

      {/* Report */}
      <Modal
        open={showReportModal && !!selectedInterview}
        onClose={() => setShowReportModal(false)}
        title="Interview report"
        description={selectedInterview ? `${selectedInterview.user?.name || 'Unknown User'} · ${selectedInterview.jobRole}` : undefined}
        size="max-w-3xl"
        footer={
          <button type="button" onClick={() => setShowReportModal(false)} className="btn-secondary">
            Close
          </button>
        }
      >
        {selectedInterview && (
          <div className="space-y-6">
            {/* Overall score + interview info */}
            <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
              <div className="flex justify-center">
                <ScoreRing score={overall} size={128} label="Overall" />
              </div>
              <dl className="grid grid-cols-2 gap-3">
                {/* Role and personality take a full row on phones so long values fit */}
                <div className="panel col-span-2 min-w-0 p-3 sm:col-span-1">
                  <dt className="eyebrow">Job role</dt>
                  <dd className="mt-1.5 truncate text-sm font-medium text-foreground">{selectedInterview.jobRole}</dd>
                </div>
                <div className="panel col-span-2 min-w-0 p-3 sm:col-span-1">
                  <dt className="eyebrow">Personality</dt>
                  <dd className="mt-1.5">
                    <PersonaChip name={selectedInterview.personality} />
                  </dd>
                </div>
                <div className="panel min-w-0 p-3">
                  <dt className="eyebrow">Difficulty</dt>
                  <dd className="mt-1.5">
                    <span className={`${difficultyClasses(selectedInterview.difficulty).badge} capitalize`}>
                      {selectedInterview.difficulty}
                    </span>
                  </dd>
                </div>
                <div className="panel min-w-0 p-3">
                  <dt className="eyebrow">Date</dt>
                  <dd className="mt-1.5 text-sm tabular-nums text-foreground">{formatDate(selectedInterview.createdAt)}</dd>
                </div>
              </dl>
            </div>

            {/* Communication & technical scores */}
            {(selectedInterview.report?.communicationScore || selectedInterview.report?.technicalScore) && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {selectedInterview.report?.communicationScore && (
                  <ScoreBar label="Communication score" score={report.communicationScore} />
                )}
                {selectedInterview.report?.technicalScore && (
                  <ScoreBar label="Technical score" score={report.technicalScore} />
                )}
              </div>
            )}

            {/* Confidence level */}
            {selectedInterview.report?.confidenceLevel && (
              <div className="panel flex items-center justify-between gap-4 px-4 py-3">
                <h3 className="flex items-center gap-2 text-sm font-medium text-muted">
                  <SparklesIcon className="h-[18px] w-[18px] text-subtle" />
                  Confidence level
                </h3>
                <span className="badge-accent">{report.confidenceLevel}</span>
              </div>
            )}

            {/* Strengths & improvements */}
            {(selectedInterview.report?.strengths?.length > 0 || selectedInterview.report?.improvements?.length > 0) && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {selectedInterview.report?.strengths?.length > 0 && (
                  <div className="panel p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-good">
                      <CheckCircleIcon className="h-[18px] w-[18px]" />
                      Strengths
                    </h3>
                    <ul className="space-y-2">
                      {report.strengths.map((s, i) => (
                        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                          <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-good" aria-hidden="true" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {selectedInterview.report?.improvements?.length > 0 && (
                  <div className="panel p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber">
                      <ArrowTrendingUpIcon className="h-[18px] w-[18px]" />
                      Areas for improvement
                    </h3>
                    <ul className="space-y-2">
                      {report.improvements.map((i, idx) => (
                        <li key={idx} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                          <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-amber" aria-hidden="true" />
                          <span>{i}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Summary */}
            {selectedInterview.report?.summary && (
              <div className="panel p-4">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <ChatBubbleBottomCenterTextIcon className="h-[18px] w-[18px] text-accent" />
                  Summary
                </h3>
                <p className="text-sm leading-relaxed text-muted">{report.summary}</p>
              </div>
            )}

            {/* Duration */}
            {selectedInterview.duration > 0 && (
              <div className="panel flex items-center justify-between gap-4 px-4 py-3">
                <h3 className="flex items-center gap-2 text-sm font-medium text-muted">
                  <ClockIcon className="h-[18px] w-[18px] text-subtle" />
                  Duration
                </h3>
                <p className="font-mono text-sm tabular-nums text-foreground">
                  {Math.floor(selectedInterview.duration / 60)} minutes {selectedInterview.duration % 60} seconds
                </p>
              </div>
            )}

            {/* Question breakdown */}
            {selectedInterview.questions && selectedInterview.questions.length > 0 && (
              <div className="border-t border-line pt-6">
                <h3 className="section-title mb-4">Question breakdown</h3>
                <ol className="space-y-3">
                  {selectedInterview.questions.map((q, idx) => (
                    <li key={idx} className="rounded-xl border border-line bg-white/[0.02] p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="badge-accent font-mono">Q{idx + 1}</span>
                        {q.score > 0 && (
                          <span className={`rounded-lg px-2 py-0.5 font-mono text-xs tabular-nums ${scoreClasses(q.score).soft} ${scoreClasses(q.score).text}`}>
                            Score: {q.score}%
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-foreground">{q.question}</p>
                      {q.userAnswer && (
                        <div className="mt-3 rounded-lg bg-accent/[0.06] p-3 ring-1 ring-inset ring-accent/15">
                          <p className="mb-1 text-xs font-medium text-accent">Candidate's answer</p>
                          <p className="text-sm leading-relaxed text-muted">{q.userAnswer}</p>
                        </div>
                      )}
                      {q.feedback && (
                        <div className="mt-3 rounded-lg border border-line bg-white/[0.02] p-3">
                          <p className="mb-1 text-xs font-medium text-sky">AI feedback</p>
                          <p className="text-sm leading-relaxed text-muted">{q.feedback}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AppShell>
  );
};

export default AdminInterviews;
