import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowTrendingUpIcon,
  ArrowUpRightIcon,
  ChatBubbleLeftEllipsisIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  ClockIcon,
  CodeBracketIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  LightBulbIcon,
  PlusIcon,
  QuestionMarkCircleIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import ReportPDF from '../components/ReportPDF';
import AppShell from '../components/AppShell';
import { CopyButton, EmptyState, FullPageLoader, Meter, PageHeader, ScoreRing, Spinner, StatCard } from '../components/ui';
import { difficultyClasses, personaFor, personaTone, scoreTone, statusClasses, toneClasses } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// A score of 0 means "not scored yet", so it stays neutral instead of red.
const toneForScore = (score) => (!score || score === 0 ? 'neutral' : scoreTone(score));

const CONFIDENCE_TONES = { high: 'good', medium: 'amber', low: 'coral' };
const confidenceTone = (level) => CONFIDENCE_TONES[String(level || '').toLowerCase()] || 'neutral';

// Display-only notes for reports that aren't finished yet.
const STATUS_NOTES = {
  evaluating: {
    icon: ArrowPathIcon,
    spin: true,
    box: 'border-accent/30 bg-accent/[0.06]',
    text: 'text-accent',
    title: 'Still analyzing',
    body: 'AI is analyzing your responses. This should complete shortly.',
  },
  'in-progress': {
    icon: InformationCircleIcon,
    box: 'border-amber/30 bg-amber/[0.06]',
    text: 'text-amber',
    title: 'Interview not finished',
    body: 'This interview is still in progress, so the scores below only cover the answers given so far.',
  },
  failed: {
    icon: ExclamationTriangleIcon,
    box: 'border-coral/30 bg-coral/[0.06]',
    text: 'text-coral',
    title: 'No report for this interview',
    body: 'The call ended before it could be evaluated, so there are no scores to show.',
  },
};

const SubScoreCard = ({ label, score, description, icon }) => {
  const tone = toneForScore(score);
  return (
    <StatCard
      label={label}
      value={`${Math.round(score)}%`}
      icon={icon}
      tone={tone === 'neutral' ? 'accent' : tone}
      valueClassName={toneClasses(tone).text}
    >
      <Meter value={score} tone={tone} className="mt-4" />
      <p className="mt-3 text-sm leading-relaxed text-subtle">{description}</p>
    </StatCard>
  );
};

// Card listing strengths or areas to improve, each with a small tone marker.
const FeedbackList = ({ title, items, icon, marker, tone }) => {
  const Icon = icon;
  const Marker = marker;
  const t = toneClasses(tone);
  return (
    <div className="card p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${t.soft} ${t.text}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <h2 className="section-title">{title}</h2>
        <span className="badge-neutral ml-auto font-mono">{items.length}</span>
      </div>
      <ul className="space-y-3.5">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/90">
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${t.soft} ${t.text}`}>
              <Marker className="h-3 w-3" strokeWidth={2.5} />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const MetaItem = ({ icon, label, children }) => {
  const Icon = icon;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-muted">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-subtle">{label}</dt>
        <dd className="truncate text-sm font-medium text-foreground">{children}</dd>
      </div>
    </div>
  );
};

const InterviewReport = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { logout } = useAuth();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const componentRef = useRef();

  useEffect(() => {
    fetchInterviewDetails();
  }, [id]);

  const fetchInterviewDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/interview/${id}`);
      console.log('Interview details:', response.data);

      if (response.data.success) {
        setInterview(response.data.data);
      } else {
        setError('Failed to load interview details');
      }
    } catch (error) {
      console.error('Error fetching interview:', error);
      setError(error.response?.data?.error || 'Failed to load interview details');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Interview_Report_${interview?.jobRole || 'interview'}_${new Date().toISOString().split('T')[0]}`,
    onBeforeGetContent: () => {
      setIsPrinting(true);
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsPrinting(false);
    },
    pageStyle: `
      @media print {
        @page {
          size: A4;
          margin: 1.5cm;
        }
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `
  });

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} min ${secs} sec`;
  };

  // Calculate overall score from questions if not available
  const calculateOverallScore = () => {
    if (!interview) return 0;

    if (interview.report?.overallScore && interview.report.overallScore > 0) {
      return interview.report.overallScore;
    }

    if (interview.questions && interview.questions.length > 0) {
      const scores = interview.questions.filter(q => q.score && q.score > 0).map(q => q.score);
      if (scores.length > 0) {
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        return Math.round(avg);
      }
    }

    return 0;
  };

  if (loading) {
    return <FullPageLoader label="Loading interview report…" />;
  }

  if (error || !interview) {
    return (
      <AppShell onLogout={handleLogout} maxWidth="max-w-5xl">
        <motion.div {...fadeUp(0)} className="card-raised mx-auto mt-6 max-w-lg">
          <EmptyState
            icon={ExclamationTriangleIcon}
            title="We couldn't open this report"
            body={error || 'Interview not found'}
            action={
              <button onClick={() => navigate('/history')} className="btn-primary">
                <ChevronLeftIcon className="h-4 w-4" />
                Back to history
              </button>
            }
          />
        </motion.div>
      </AppShell>
    );
  }

  const overallScore = calculateOverallScore();
  const strengths = interview.report?.strengths || [];
  const improvements = interview.report?.improvements || [];
  const questions = interview.questions || [];
  const communicationScore = interview.report?.communicationScore || overallScore;
  const technicalScore = interview.report?.technicalScore || overallScore;
  const confidenceLevel = interview.report?.confidenceLevel || 'Unknown';
  const summary = interview.report?.summary || 'No summary available';

  const persona = personaFor(interview.personality);
  const PersonaIcon = persona.icon;
  const isCompleted = interview.status === 'completed';
  const statusTone = statusClasses(isCompleted ? 'completed' : 'in-progress');
  const statusNote = STATUS_NOTES[String(interview.status || '').toLowerCase()];
  const hasSummary = summary && summary !== 'No summary available';
  const duration = formatDuration(interview.duration);
  const createdAt = interview.createdAt ? new Date(interview.createdAt) : null;
  const dateLabel = createdAt
    ? `${createdAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}, ${createdAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
    : formatDate(interview.createdAt);
  // Each part stays on one line so a narrow screen wraps between parts, not inside them.
  const eyebrow = ['Interview report', dateLabel, duration !== 'N/A' ? duration : null]
    .filter(Boolean)
    .map((part, i) => (
      <React.Fragment key={part}>
        {i > 0 && ' · '}
        <span className="whitespace-nowrap">{part}</span>
      </React.Fragment>
    ));

  const overallTone = toneForScore(overallScore);
  const hasFeedback = strengths.length > 0 || improvements.length > 0;
  const recommendations = interview.report?.recommendations;

  const printButton = (
    <button onClick={handlePrint} disabled={isPrinting} className="btn-secondary">
      {isPrinting ? (
        <>
          <Spinner className="h-4 w-4" />
          Generating PDF…
        </>
      ) : (
        <>
          <ArrowDownTrayIcon className="h-4 w-4" />
          Download PDF
        </>
      )}
    </button>
  );

  return (
    <AppShell onLogout={handleLogout} maxWidth="max-w-5xl">
      <motion.div {...fadeUp(0)}>
        <button onClick={() => navigate('/history')} className="btn-ghost btn-sm -ml-3 mb-5">
          <ChevronLeftIcon className="h-4 w-4" />
          Back to history
        </button>

        <PageHeader
          className="mb-8 sm:flex-col sm:items-stretch lg:flex-row lg:items-end"
          eyebrow={eyebrow}
          title={interview.jobRole}
          subtitle={
            <span className="flex flex-wrap items-center gap-2">
              <span className={personaTone(interview.personality).badge}>
                <PersonaIcon className="h-3.5 w-3.5" />
                {interview.personality}
              </span>
              {interview.difficulty && (
                <span className={`${difficultyClasses(interview.difficulty).badge} capitalize`}>
                  {interview.difficulty}
                </span>
              )}
              <span className={statusTone.badge}>
                <span className={`h-1.5 w-1.5 rounded-full ${statusTone.dot}`} aria-hidden="true" />
                {isCompleted ? 'Completed' : 'In progress'}
              </span>
            </span>
          }
          actions={
            <>
              {printButton}
              <button onClick={() => navigate('/interview-config')} className="btn-primary">
                <PlusIcon className="h-4 w-4" />
                Practice again
              </button>
            </>
          }
        />
      </motion.div>

      {statusNote && (
        <motion.div
          {...fadeUp(0.04)}
          role="status"
          className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm ${statusNote.box}`}
        >
          <statusNote.icon className={`mt-0.5 h-5 w-5 shrink-0 ${statusNote.text} ${statusNote.spin ? 'animate-spin' : ''}`} />
          <div>
            <p className={`font-medium ${statusNote.text}`}>{statusNote.title}</p>
            <p className="mt-0.5 leading-relaxed text-muted">{statusNote.body}</p>
          </div>
        </motion.div>
      )}

      {/* Overall score + summary */}
      <motion.section {...fadeUp(0.08)} aria-label="Overall result" className="card-raised relative mb-4 overflow-hidden">
        <div aria-hidden="true" className="page-glow" />
        <div className="relative grid gap-8 p-6 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-10">
          <div className="flex flex-col items-center gap-4 md:pr-10 md:border-r md:border-line">
            <ScoreRing score={overallScore} size={176} stroke={11} tone={overallTone} label="Overall score" />
            <span className={toneClasses(confidenceTone(confidenceLevel)).badge}>
              <span className={`h-1.5 w-1.5 rounded-full ${toneClasses(confidenceTone(confidenceLevel)).dot}`} aria-hidden="true" />
              {confidenceLevel === 'Unknown' ? 'Confidence unknown' : `${confidenceLevel} confidence`}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h2 className="section-title">Summary</h2>
              {hasSummary && <CopyButton text={summary} label="Copy summary" copiedLabel="Copied" />}
            </div>
            {hasSummary ? (
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-foreground/90">{summary}</p>
            ) : (
              <p className="mt-3 text-sm text-subtle">No summary available</p>
            )}

            <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
              <MetaItem icon={PersonaIcon} label="Interviewer">{interview.personality}</MetaItem>
              <MetaItem icon={QuestionMarkCircleIcon} label="Questions">
                <span className="font-mono">{questions.length}</span>
              </MetaItem>
              <MetaItem icon={ClockIcon} label="Duration">{duration}</MetaItem>
            </dl>
          </div>
        </div>
      </motion.section>

      {/* Communication & technical */}
      <motion.section {...fadeUp(0.12)} aria-label="Scores" className="mb-4 grid gap-4 sm:grid-cols-2">
        <SubScoreCard
          label="Communication score"
          score={communicationScore}
          description="Clarity, articulation, and professional communication"
          icon={ChatBubbleLeftRightIcon}
        />
        <SubScoreCard
          label="Technical score"
          score={technicalScore}
          description="Technical knowledge and depth of understanding"
          icon={CodeBracketIcon}
        />
      </motion.section>

      {/* Strengths & improvements */}
      {hasFeedback && (
        <motion.section {...fadeUp(0.16)} className="mb-4 grid gap-4 lg:grid-cols-2">
          {strengths.length > 0 && (
            <FeedbackList title="Strengths" items={strengths} icon={TrophyIcon} marker={CheckIcon} tone="good" />
          )}
          {improvements.length > 0 && (
            <FeedbackList
              title="Areas for improvement"
              items={improvements}
              icon={ArrowTrendingUpIcon}
              marker={ArrowUpRightIcon}
              tone="amber"
            />
          )}
        </motion.section>
      )}

      {/* Recommendations */}
      {recommendations && (
        <motion.section
          {...fadeUp(0.2)}
          className="mb-4 flex items-start gap-4 rounded-2xl border border-accent/25 bg-accent/[0.05] p-6"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-inset ring-accent/25">
            <LightBulbIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="section-title">Recommendations</h2>
            <p className="mt-1.5 leading-relaxed text-foreground/90">{recommendations}</p>
          </div>
        </motion.section>
      )}

      {/* Question breakdown */}
      {questions.length > 0 && (
        <motion.section {...fadeUp(0.24)} className="mt-12" aria-labelledby="question-breakdown">
          <div className="mb-5">
            <h2 id="question-breakdown" className="section-title text-xl">
              Question breakdown
            </h2>
            <p className="mt-1 text-sm text-subtle">
              {questions.length} question{questions.length !== 1 ? 's' : ''} · your answer, score and feedback for each
            </p>
          </div>

          <ol className="space-y-4">
            {questions.map((q, idx) => {
              const qTone = toneClasses(toneForScore(q.score));
              return (
                <li
                  key={idx}
                  className="card grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-4 p-5 sm:p-6"
                >
                  {/* Mobile: number + score on top, question and answer full width below.
                      sm+: number | question | score, with the answer under the question. */}
                  <span
                    className="col-start-1 row-start-1 flex h-8 w-8 items-center justify-center rounded-full border border-accent/30 bg-accent/10 font-display text-sm font-semibold text-accent"
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <h3 className="col-span-3 row-start-2 font-display text-base font-semibold leading-snug tracking-[-0.01em] text-foreground sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:pt-1 sm:text-[17px]">
                    {q.question}
                  </h3>
                  {q.score > 0 && (
                    <span
                      className={`col-start-3 row-start-1 justify-self-end whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-sm ${qTone.soft} ${qTone.text}`}
                    >
                      <span className="sr-only">Score </span>
                      {q.score}%
                    </span>
                  )}

                  <div className="col-span-3 row-start-3 sm:col-span-2 sm:col-start-2 sm:row-start-2">
                    {q.userAnswer ? (
                      <figure className="panel px-4 py-3.5">
                        <figcaption className="eyebrow mb-2">Your answer</figcaption>
                        <blockquote className="text-sm leading-relaxed text-muted">{q.userAnswer}</blockquote>
                      </figure>
                    ) : (
                      <p className="panel px-4 py-3 text-sm text-subtle">No answer recorded</p>
                    )}

                    {q.feedback && (
                      <div className="mt-4 flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky/10 text-sky">
                          <ChatBubbleLeftEllipsisIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-sky">Feedback</p>
                          <p className="mt-1 text-sm leading-relaxed text-foreground/90">{q.feedback}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </motion.section>
      )}

      {/* Footer actions */}
      <div className="mt-10 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <button onClick={() => navigate('/history')} className="btn-ghost sm:-ml-4">
          <ChevronLeftIcon className="h-4 w-4" />
          Back to history
        </button>
        <div className="flex flex-col gap-3 sm:flex-row">
          {printButton}
          <button onClick={() => navigate('/interview-config')} className="btn-primary">
            Start new interview
          </button>
        </div>
      </div>

      {/* Hidden PDF component - positioned off-screen to be printable */}
      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px', height: 0, overflow: 'hidden' }}>
        <ReportPDF
          ref={componentRef}
          interview={interview}
          overallScore={overallScore}
          communicationScore={communicationScore}
          technicalScore={technicalScore}
          confidenceLevel={confidenceLevel}
          summary={summary}
          strengths={strengths}
          improvements={improvements}
          questions={questions}
        />
      </div>
    </AppShell>
  );
};

export default InterviewReport;
