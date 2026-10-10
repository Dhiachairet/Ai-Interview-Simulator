import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BriefcaseIcon,
  ClockIcon,
  DocumentTextIcon,
  FireIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import AppShell from '../../components/AppShell';
import { EmptyState, Meter, PageHeader, Spinner, StatCard } from '../../components/ui';
import { personaFor, personaTone, scoreClasses } from '../../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Share of a whole as a 0-100 number (same "|| 1" guard as the original bars).
const pct = (part, whole) => (part / (whole || 1)) * 100;

const AdminAnalytics = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [systemStats, setSystemStats] = useState({
    totalInterviews: 0,
    avgOverallScore: 0,
    totalDuration: 0,
    activeUsers30d: 0,
    interviewsByPersonality: {},
    interviewsByRole: {},
    recentActivity: []
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [userStats, setUserStats] = useState({ total: 0, activeUsers: 0, admins: 0 });

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchSystemStats();
    fetchUserStats();
  }, [user]);

  const fetchSystemStats = async () => {
    try {
      setStatsLoading(true);
      const response = await adminService.getSystemStats();
      if (response.success) {
        setSystemStats(response.data);
      }
    } catch (err) {
      console.error('Failed to fetch system stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchUserStats = async () => {
    try {
      const response = await adminService.listUsers({});
      if (response.success) {
        const users = response.data || [];
        const admins = users.filter((item) => item.role === 'admin').length;
        const suspendedUsers = users.filter((item) => item.status === 'suspended').length;
        const activeUsers = users.length - suspendedUsers;
        setUserStats({ total: users.length, activeUsers, admins });
      }
    } catch (err) {
      console.error('Failed to fetch user stats:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getTopPerformer = () => {
    const entries = Object.entries(systemStats.interviewsByPersonality || {});
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b[1] - a[1])[0];
  };

  const getTopRole = () => {
    const entries = Object.entries(systemStats.interviewsByRole || {});
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b[1] - a[1])[0];
  };

  const topPerformer = getTopPerformer();
  const topRole = getTopRole();

  // Display only: the same breakdowns, largest first.
  const byCount = (a, b) => b[1] - a[1];
  const personalityRows = Object.entries(systemStats.interviewsByPersonality || {}).sort(byCount);
  const roleRows = Object.entries(systemStats.interviewsByRole || {}).sort(byCount);
  // Falls back to the generic interviewer icon when there is no data yet.
  const topPersona = personaFor(topPerformer ? topPerformer[0] : null);
  const loadingValue = <Spinner className="h-6 w-6 align-middle" />;
  const noData = 'font-sans text-sm font-normal tracking-normal text-faint';

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="Admin"
          title="Platform analytics"
          subtitle="View system-wide performance and usage statistics"
        />
      </motion.div>

      {/* Headline numbers */}
      <motion.div {...fadeUp(0.06)} className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={statsLoading ? loadingValue : userStats.total}
          hint={`${userStats.activeUsers} active accounts`}
          icon={UsersIcon}
          tone="accent"
          className="flex flex-col"
        >
          <div className="mt-auto pt-4">
            <Meter value={pct(userStats.activeUsers, userStats.total)} tone="accent" />
          </div>
        </StatCard>
        <StatCard
          label={
            <>
              {/* The long word does not fit beside the icon in a half-width phone card */}
              <span className="sm:hidden">Admins</span>
              <span className="hidden sm:inline">Administrators</span>
            </>
          }
          value={statsLoading ? loadingValue : userStats.admins}
          hint={`${((userStats.admins / (userStats.total || 1)) * 100).toFixed(0)}% of total users`}
          icon={ShieldCheckIcon}
          tone="sky"
        />
        <StatCard
          label="Total interviews"
          value={statsLoading ? loadingValue : systemStats.totalInterviews}
          hint={`Avg ${(systemStats.totalInterviews / (userStats.total || 1)).toFixed(1)} per user`}
          icon={DocumentTextIcon}
          tone="good"
        />
        <StatCard
          label="Average score"
          value={statsLoading ? loadingValue : `${systemStats.avgOverallScore}%`}
          hint="Across all interviews"
          icon={TrophyIcon}
          tone="amber"
          valueClassName={statsLoading ? 'text-foreground' : scoreClasses(systemStats.avgOverallScore).text}
        />
      </motion.div>

      {/* Highlights */}
      <motion.div {...fadeUp(0.12)} className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3">
        <StatCard
          label="Active users (30 days)"
          value={systemStats.activeUsers30d}
          hint={`${((systemStats.activeUsers30d / (userStats.total || 1)) * 100).toFixed(0)}% of total users`}
          icon={FireIcon}
          tone="amber"
          className="flex flex-col"
        >
          <div className="mt-auto pt-4">
            <Meter value={pct(systemStats.activeUsers30d, userStats.total)} tone="amber" />
          </div>
        </StatCard>
        <StatCard
          label="Most popular interviewer"
          value={topPerformer ? topPerformer[0] : 'No data available'}
          valueClassName={topPerformer ? 'truncate text-xl' : noData}
          hint={topPerformer ? `${topPerformer[1]} interviews conducted` : undefined}
          icon={topPersona.icon}
          tone={topPersona.tone}
          className="flex flex-col"
        >
          {topPerformer && (
            <div className="mt-auto pt-4">
              <Meter value={pct(topPerformer[1], systemStats.totalInterviews)} tone={topPersona.tone} />
            </div>
          )}
        </StatCard>
        <StatCard
          label="Most popular job role"
          value={topRole ? topRole[0] : 'No data available'}
          valueClassName={topRole ? 'truncate text-xl' : noData}
          hint={topRole ? `${topRole[1]} interviews conducted` : undefined}
          icon={BriefcaseIcon}
          tone="accent"
          className="flex flex-col"
        >
          {topRole && (
            <div className="mt-auto pt-4">
              <Meter value={pct(topRole[1], systemStats.totalInterviews)} tone="accent" />
            </div>
          )}
        </StatCard>
      </motion.div>

      {/* Breakdowns */}
      <motion.div {...fadeUp(0.18)} className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-[2fr_3fr]">
        <div className="card p-6">
          <h2 className="section-title">By interviewer</h2>
          <p className="mb-6 mt-1 text-sm text-subtle">Interviews run with each personality</p>
          {personalityRows.length === 0 ? (
            <p className="text-sm text-faint">No data available</p>
          ) : (
            <ul className="space-y-5">
              {personalityRows.map(([personality, count]) => {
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
                        <span className="truncate text-sm font-medium text-foreground">{personality}</span>
                        <span className="flex shrink-0 items-baseline gap-3 font-mono tabular-nums">
                          <span className="text-xs text-faint">{pct(count, systemStats.totalInterviews).toFixed(0)}%</span>
                          <span className="w-6 text-right text-sm text-foreground">{count}</span>
                        </span>
                      </div>
                      <Meter value={pct(count, systemStats.totalInterviews)} tone={persona.tone} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h2 className="section-title">By role</h2>
          <p className="mb-6 mt-1 text-sm text-subtle">Interviews run for each job role</p>
          {roleRows.length === 0 ? (
            <p className="text-sm text-faint">No data available</p>
          ) : (
            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {roleRows.map(([role, count]) => (
                <li key={role} className="min-w-0">
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">{role}</span>
                    <span className="flex shrink-0 items-baseline gap-3 font-mono tabular-nums">
                      <span className="text-xs text-faint">{pct(count, systemStats.totalInterviews).toFixed(0)}%</span>
                      <span className="w-6 text-right text-sm text-foreground">{count}</span>
                    </span>
                  </div>
                  <Meter value={pct(count, systemStats.totalInterviews)} tone="accent" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </motion.div>

      {/* Recent activity - only last 5 */}
      <motion.div {...fadeUp(0.24)} className="card overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 className="section-title">Recent activity</h2>
          <span className="badge-neutral">Last 5</span>
        </div>
        {systemStats.recentActivity && systemStats.recentActivity.length > 0 ? (
          <ul className="divide-y divide-line">
            {systemStats.recentActivity.slice(0, 5).map((activity, idx) => (
              <li
                key={idx}
                className="flex flex-col gap-1.5 px-6 py-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:gap-6"
              >
                <span className="flex min-w-0 flex-1 items-start gap-3 text-sm text-foreground">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-good" aria-hidden="true" />
                  <span className="min-w-0">{activity.message}</span>
                </span>
                <span className="shrink-0 pl-[18px] text-xs tabular-nums text-subtle sm:pl-0">{activity.time}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={ClockIcon}
            title="No recent activity"
            body="Activities will appear here once users complete interviews"
          />
        )}
      </motion.div>
    </AppShell>
  );
};

export default AdminAnalytics;
