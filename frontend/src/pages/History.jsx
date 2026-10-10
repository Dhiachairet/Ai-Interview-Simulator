import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useConfirm, useToast } from '../context/DialogProvider';
import { useNavigate } from 'react-router-dom';
import {
  ArrowPathIcon,
  ChartBarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  TrashIcon,
  TrophyIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppShell from '../components/AppShell';
import { EmptyState, FullPageLoader, PageHeader, Spinner, StatCard } from '../components/ui';
import { difficultyClasses, personaFor, personaTone, scoreClasses, statusClasses } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

const DATE_RANGE_LABELS = { today: 'Today', week: 'Last 7 days', month: 'Last 30 days' };

// Reserve two lines for the stat label row so the numbers stay aligned
// across a row when a long label wraps in a narrow card.
const STAT_FILL = '[&>div:first-child]:min-h-[2.5rem]';

const formatTime = (dateString) =>
  new Date(dateString).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

const formatMinutes = (seconds) => (seconds > 0 ? `${Math.max(1, Math.round(seconds / 60))} min` : null);

const PersonaTile = ({ personality }) => {
  const Icon = personaFor(personality).icon;
  const tone = personaTone(personality);
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone.soft} ${tone.text}`}>
      <Icon className="h-5 w-5" />
    </span>
  );
};

const InterviewChips = ({ interview, children }) => (
  <div className="mt-2 flex flex-wrap items-center gap-1.5">
    <span className={personaTone(interview.personality).badge}>{interview.personality}</span>
    {interview.difficulty && (
      <span className={`${difficultyClasses(interview.difficulty).badge} capitalize`}>{interview.difficulty}</span>
    )}
    {children}
  </div>
);

// "Today · 14:20 · 18 min · 6 answers"
const MetaLine = ({ parts }) => (
  <p className="mt-2 text-sm text-subtle">
    {parts.filter(Boolean).map((part, i) => (
      <React.Fragment key={i}>
        {i > 0 && <span className="mx-1.5 text-faint" aria-hidden="true">·</span>}
        <span className="whitespace-nowrap">{part}</span>
      </React.Fragment>
    ))}
  </p>
);

const FilterChip = ({ label, onRemove, removeLabel }) => (
  <button
    type="button"
    onClick={onRemove}
    aria-label={removeLabel}
    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent/25 bg-accent/[0.08] px-3 text-sm font-medium text-accent transition-colors hover:border-accent/50 hover:bg-accent/[0.14]"
  >
    {label}
    <XMarkIcon className="h-4 w-4" />
  </button>
);

const SectionHeader = ({ icon, iconClassName, title, count, countClassName }) => {
  const Icon = icon;
  return (
    <div className="flex items-center gap-3 border-b border-line px-5 py-4 sm:px-6">
      <Icon className={`h-5 w-5 ${iconClassName}`} />
      <h2 className="section-title">{title}</h2>
      <span className={`${countClassName} font-mono`}>{count}</span>
    </div>
  );
};

const History = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const toast = useToast();
  const { user, logout } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [filteredInterviews, setFilteredInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedJobRole, setSelectedJobRole] = useState('all');
  const [selectedPersonality, setSelectedPersonality] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [jobRoles, setJobRoles] = useState([]);
  const [personalities, setPersonalities] = useState([]);

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, selectedJobRole, selectedPersonality, dateRange, interviews]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/interview/history');

      if (response.data.success) {
        const formattedInterviews = response.data.data.map(interview => {
          let score = 0;
          if (interview.report?.overallScore && interview.report.overallScore > 0) {
            score = interview.report.overallScore;
          } else if (interview.overallScore && interview.overallScore > 0) {
            score = interview.overallScore;
          } else if (interview.questions?.length > 0) {
            const scores = interview.questions.filter(q => q.score && q.score > 0).map(q => q.score);
            if (scores.length > 0) {
              score = scores.reduce((a, b) => a + b, 0) / scores.length;
            }
          }

          let displayStatus = 'other';
          if (interview.status === 'evaluating') {
            displayStatus = 'evaluating';
          } else if (interview.status === 'completed') {
            displayStatus = 'completed';
          } else {
            return null;
          }

          return {
            ...interview,
            displayScore: Math.round(score),
            displayStatus: displayStatus,
            questionCount: interview.questions?.length || 0,
            answeredCount: interview.questions?.filter(q => q.userAnswer).length || 0,
            formattedDate: new Date(interview.createdAt),
            dateString: new Date(interview.createdAt).toISOString().split('T')[0]
          };
        }).filter(interview => interview !== null);

        formattedInterviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setInterviews(formattedInterviews);

        const uniqueRoles = [...new Set(formattedInterviews.map(i => i.jobRole))];
        const uniquePersonalities = [...new Set(formattedInterviews.map(i => i.personality))];
        setJobRoles(uniqueRoles);
        setPersonalities(uniquePersonalities);

        setError(null);
      } else {
        setError('Failed to load interview history');
      }
    } catch (error) {
      console.error('Error fetching history:', error);
      setError(error.response?.data?.error || 'Failed to load interview history');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...interviews];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(i =>
        i.jobRole?.toLowerCase().includes(term) ||
        i.personality?.toLowerCase().includes(term) ||
        i.difficulty?.toLowerCase().includes(term)
      );
    }

    if (selectedJobRole !== 'all') {
      filtered = filtered.filter(i => i.jobRole === selectedJobRole);
    }

    if (selectedPersonality !== 'all') {
      filtered = filtered.filter(i => i.personality === selectedPersonality);
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(now.setDate(now.getDate() - 7));
    const thisMonth = new Date(now.setMonth(now.getMonth() - 1));

    switch (dateRange) {
      case 'today':
        filtered = filtered.filter(i => new Date(i.createdAt) >= today);
        break;
      case 'week':
        filtered = filtered.filter(i => new Date(i.createdAt) >= thisWeek);
        break;
      case 'month':
        filtered = filtered.filter(i => new Date(i.createdAt) >= thisMonth);
        break;
      default:
        break;
    }

    setFilteredInterviews(filtered);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedJobRole('all');
    setSelectedPersonality('all');
    setDateRange('all');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    const date = new Date(dateString);
    // Compare calendar days so an interview from this morning reads "Today".
    const startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((startOf(new Date()) - startOf(date)) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const handleViewReport = (interviewId) => {
    navigate(`/interview-report/${interviewId}`);
  };

  const handleDeleteInterview = async (interviewId, e) => {
    e.stopPropagation();
    if (await confirm({ title: 'Delete interview?', message: 'This action cannot be undone.', confirmText: 'Delete', tone: 'danger' })) {
      setDeletingId(interviewId);
      try {
        await api.delete(`/api/interview/${interviewId}`);
        await fetchHistory();
      } catch (error) {
        console.error('Error deleting interview:', error);
        toast.error('Failed to delete interview');
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleStartNewInterview = () => {
    navigate('/interview-config');
  };

  const completedInterviews = filteredInterviews.filter(i => i.displayStatus === 'completed');
  const evaluatingInterviews = filteredInterviews.filter(i => i.displayStatus === 'evaluating');
  const avgScore = completedInterviews.length > 0
    ? Math.round(completedInterviews.reduce((acc, i) => acc + (i.displayScore || 0), 0) / completedInterviews.length)
    : 0;

  const hasActiveFilters = searchTerm !== '' || selectedJobRole !== 'all' || selectedPersonality !== 'all' || dateRange !== 'all';

  if (loading) {
    return <FullPageLoader label="Loading your interview history…" />;
  }

  if (error) {
    return (
      <AppShell onLogout={handleLogout}>
        <motion.div {...fadeUp(0)} className="card-raised mx-auto mt-6 max-w-lg">
          <EmptyState
            icon={ExclamationTriangleIcon}
            title="We couldn't load your history"
            body={error}
            action={
              <button onClick={fetchHistory} className="btn-primary">
                <ArrowPathIcon className="h-4 w-4" />
                Try again
              </button>
            }
          />
        </motion.div>
      </AppShell>
    );
  }

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow={`${interviews.length} interview${interviews.length !== 1 ? 's' : ''}`}
          title={<>Interview <span className="text-accent">history</span></>}
          subtitle="Review your completed interviews and track your progress"
          actions={
            <button onClick={handleStartNewInterview} className="btn-primary">
              <PlusIcon className="h-4 w-4" />
              New interview
            </button>
          }
        />
      </motion.div>

      {/* Stats summary */}
      {interviews.length > 0 && (
        <motion.div {...fadeUp(0.06)} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total interviews" value={interviews.length} icon={DocumentTextIcon} tone="sky" className={STAT_FILL} />
          <StatCard label="Completed" value={completedInterviews.length} icon={TrophyIcon} tone="good" className={STAT_FILL} />
          <StatCard
            label="Avg. score"
            value={`${avgScore}%`}
            icon={ChartBarIcon}
            tone="accent"
            valueClassName={avgScore > 0 ? scoreClasses(avgScore).text : 'text-foreground'}
            className={STAT_FILL}
          />
          <StatCard label="Showing" value={filteredInterviews.length} icon={FunnelIcon} tone="neutral" className={STAT_FILL} />
        </motion.div>
      )}

      {/* Search and filter bar */}
      <motion.div {...fadeUp(0.1)} className="card mb-6 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="history-search" className="sr-only">Search interviews</label>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
            <input
              id="history-search"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by job role, personality, or difficulty..."
              className="input min-h-[44px] pl-11"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="history-filters"
            className={`btn-secondary ${showFilters || hasActiveFilters ? 'border-accent/40 text-accent hover:border-accent/50' : ''}`}
          >
            <FunnelIcon className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <>
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                <span className="sr-only">(active)</span>
              </>
            )}
            <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Filter panel */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              id="history-filters"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="overflow-hidden"
            >
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-line pt-4 md:grid-cols-3">
                <div>
                  <label htmlFor="filter-role" className="label">Job role</label>
                  <select
                    id="filter-role"
                    value={selectedJobRole}
                    onChange={(e) => setSelectedJobRole(e.target.value)}
                    className="input min-h-[44px] cursor-pointer"
                  >
                    <option value="all">All roles</option>
                    {jobRoles.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-personality" className="label">Interviewer style</label>
                  <select
                    id="filter-personality"
                    value={selectedPersonality}
                    onChange={(e) => setSelectedPersonality(e.target.value)}
                    className="input min-h-[44px] cursor-pointer"
                  >
                    <option value="all">All personalities</option>
                    {personalities.map(personality => (
                      <option key={personality} value={personality}>{personality}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-date" className="label">Date range</label>
                  <select
                    id="filter-date"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="input min-h-[44px] cursor-pointer"
                  >
                    <option value="all">All time</option>
                    <option value="today">Today</option>
                    <option value="week">Last 7 days</option>
                    <option value="month">Last 30 days</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                  <div className="flex flex-wrap gap-2">
                    {searchTerm && (
                      <FilterChip label={`Search: ${searchTerm}`} onRemove={() => setSearchTerm('')} removeLabel="Remove search filter" />
                    )}
                    {selectedJobRole !== 'all' && (
                      <FilterChip label={`Role: ${selectedJobRole}`} onRemove={() => setSelectedJobRole('all')} removeLabel="Remove role filter" />
                    )}
                    {selectedPersonality !== 'all' && (
                      <FilterChip label={`Style: ${selectedPersonality}`} onRemove={() => setSelectedPersonality('all')} removeLabel="Remove interviewer style filter" />
                    )}
                    {dateRange !== 'all' && (
                      <FilterChip label={`Date: ${DATE_RANGE_LABELS[dateRange]}`} onRemove={() => setDateRange('all')} removeLabel="Remove date filter" />
                    )}
                  </div>
                  <button type="button" onClick={clearFilters} className="btn-ghost btn-sm">
                    Clear all
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div {...fadeUp(0.14)}>
        {/* Results count */}
        {filteredInterviews.length > 0 && (
          <p className="mb-3 text-sm text-subtle">
            Found {filteredInterviews.length} interview{filteredInterviews.length !== 1 ? 's' : ''}
          </p>
        )}

        {/* Evaluating */}
        {evaluatingInterviews.length > 0 && (
          <section className="card mb-6 overflow-hidden">
            <SectionHeader
              icon={ArrowPathIcon}
              iconClassName="animate-spin text-accent"
              title="Processing"
              count={evaluatingInterviews.length}
              countClassName="badge-accent"
            />
            <ul className="divide-y divide-line">
              {evaluatingInterviews.map((interview) => (
                <li key={interview._id} className="flex items-start gap-4 px-5 py-4 sm:px-6">
                  <PersonaTile personality={interview.personality} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-foreground">{interview.jobRole}</h3>
                    <InterviewChips interview={interview}>
                      <span className={statusClasses('evaluating').badge}>
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                        Analyzing…
                      </span>
                    </InterviewChips>
                    <MetaLine parts={[formatDate(interview.createdAt), formatTime(interview.createdAt)]} />
                    <p className="mt-1 text-xs text-subtle">AI is analyzing your responses. This should complete shortly.</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Completed */}
        {completedInterviews.length > 0 && (
          <section className="card overflow-hidden">
            <SectionHeader
              icon={TrophyIcon}
              iconClassName="text-good"
              title="Completed"
              count={completedInterviews.length}
              countClassName="badge-good"
            />
            <ul className="divide-y divide-line">
              {completedInterviews.map((interview) => {
                const score = interview.displayScore;
                const sc = scoreClasses(score);
                const duration = formatMinutes(interview.duration);
                return (
                  <li
                    key={interview._id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02] sm:px-6 md:flex-row md:items-center md:gap-6"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <PersonaTile personality={interview.personality} />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-medium text-foreground">{interview.jobRole}</h3>
                        <InterviewChips interview={interview}>
                          <span className={statusClasses('completed').badge}>Completed</span>
                        </InterviewChips>
                        <MetaLine
                          parts={[
                            formatDate(interview.createdAt),
                            formatTime(interview.createdAt),
                            duration,
                            interview.answeredCount > 0 ? `${interview.answeredCount} answers` : null,
                          ]}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pl-14 md:justify-end md:pl-0">
                      {score > 0 ? (
                        <span className={`rounded-lg px-2.5 py-1 font-mono text-sm ${sc.soft} ${sc.text}`}>
                          <span className="sr-only">Score </span>
                          {score}%
                        </span>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-1.5">
                        {/* Delete button - ONLY for admins */}
                        {isAdmin && (
                          <button
                            onClick={(e) => handleDeleteInterview(interview._id, e)}
                            disabled={deletingId === interview._id}
                            className="btn-icon hover:bg-coral/10 hover:text-coral"
                            aria-label="Delete interview"
                            title="Delete interview"
                          >
                            {deletingId === interview._id ? <Spinner className="h-4 w-4" /> : <TrashIcon className="h-5 w-5" />}
                          </button>
                        )}
                        <button onClick={() => handleViewReport(interview._id)} className="btn-secondary btn-sm group">
                          View report
                          <ChevronRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Empty state - no matching filters */}
        {filteredInterviews.length === 0 && interviews.length > 0 && (
          <div className="card">
            <EmptyState
              icon={FunnelIcon}
              title="No matching interviews"
              body="Try adjusting your filters to see more results"
              action={
                <button onClick={clearFilters} className="btn-secondary">
                  Clear filters
                </button>
              }
            />
          </div>
        )}

        {/* Empty state - no interviews */}
        {interviews.length === 0 && (
          <div className="card">
            <EmptyState
              icon={ClockIcon}
              title="No completed interviews yet"
              body="Complete your first interview to see your history here"
              action={
                <button onClick={handleStartNewInterview} className="btn-primary">
                  Start your first interview
                </button>
              }
            />
          </div>
        )}
      </motion.div>
    </AppShell>
  );
};

export default History;
