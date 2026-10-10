import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BriefcaseIcon,
  ChartBarIcon,
  ClockIcon,
  DocumentTextIcon,
  HomeIcon,
  MicrophoneIcon,
  PlusIcon,
  UserCircleIcon,
  UserGroupIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { Logo } from './ui';

const USER_NAV = [
  { name: 'Dashboard', path: '/', icon: HomeIcon, exact: true },
  { name: 'History', path: '/history', icon: ClockIcon, also: ['/interview-report'] },
  { name: 'Reports', path: '/reports', icon: ChartBarIcon },
  { name: 'Profile', path: '/profile', icon: UserCircleIcon },
];

const ADMIN_NAV = [
  { name: 'Analytics', path: '/admin', icon: ChartBarIcon, exact: true },
  { name: 'Users', path: '/admin/users', icon: UserGroupIcon },
  { name: 'Interviews', path: '/admin/interviews', icon: DocumentTextIcon },
  { name: 'Job roles', path: '/admin/job-roles', icon: BriefcaseIcon },
  { name: 'Vapi settings', path: '/admin/vapi-settings', icon: MicrophoneIcon },
  { name: 'Profile', path: '/profile', icon: UserCircleIcon },
];

const isActive = (item, pathname) => {
  if (item.exact) return pathname === item.path;
  if (pathname === item.path || pathname.startsWith(`${item.path}/`)) return true;
  return (item.also || []).some((p) => pathname.startsWith(p));
};

const Avatar = ({ user }) =>
  user?.avatar ? (
    <img
      src={user.avatar}
      alt=""
      referrerPolicy="no-referrer"
      className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/15"
    />
  ) : (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-sm font-medium text-foreground">
      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
    </span>
  );

const SidebarContent = ({ user, isAdmin, pathname, onNavigate, onLogout, groupId }) => {
  const items = isAdmin ? ADMIN_NAV : USER_NAV;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 pb-6 pt-6">
        <Link to={isAdmin ? '/admin' : '/'} onClick={onNavigate} className="inline-flex rounded-lg">
          <Logo />
        </Link>
      </div>

      {!isAdmin && (
        <div className="px-4 pb-6">
          <Link to="/interview-config" onClick={onNavigate} className="btn-primary w-full">
            <PlusIcon className="h-4 w-4" />
            New interview
          </Link>
        </div>
      )}

      <p className="eyebrow px-6 pb-2">{isAdmin ? 'Admin' : 'Menu'}</p>
      <LayoutGroup id={groupId}>
        <nav className="custom-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Main">
          {items.map((item) => {
            const active = isActive(item, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-200 ${
                  active ? 'text-foreground' : 'text-muted hover:bg-white/[0.03] hover:text-foreground'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={`${groupId}-active`}
                    className="absolute inset-0 rounded-xl bg-accent/[0.08] ring-1 ring-inset ring-accent/20"
                    transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
                  />
                )}
                <Icon className={`relative h-[18px] w-[18px] shrink-0 ${active ? 'text-accent' : ''}`} />
                <span className="relative">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </LayoutGroup>

      <div className="m-3 rounded-2xl border border-line bg-white/[0.02] p-3">
        <div className="flex items-center gap-3">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user?.name || 'User'}</p>
            <p className="truncate text-xs text-subtle">{user?.email || ''}</p>
          </div>
          <button type="button" onClick={onLogout} className="btn-icon h-9 w-9 min-h-0" aria-label="Log out" title="Log out">
            <ArrowRightOnRectangleIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * App layout for signed-in pages: sidebar on desktop, top bar + drawer on
 * mobile, and a scrolling main area. Navigation items come from the user's
 * role, so pages only pass their content.
 *
 * Props:
 *  - maxWidth: Tailwind max-width class for the content column.
 *  - bare: render children directly in <main> (no padded container).
 *  - onLogout: override the default logout (logout + go to /login).
 */
const AppShell = ({ children, maxWidth = 'max-w-6xl', bare = false, onLogout }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isAdmin = user?.role === 'admin';

  const handleLogout =
    onLogout ||
    (() => {
      logout();
      navigate('/login');
    });

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const sidebarProps = { user, isAdmin, pathname, onLogout: handleLogout };

  return (
    <div className="fixed inset-0 flex overflow-hidden bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-[#0f0f11] md:block">
        <SidebarContent {...sidebarProps} groupId="sidebar" />
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-background/80 px-3 backdrop-blur-xl md:hidden">
        <Link to={isAdmin ? '/admin' : '/'} className="inline-flex rounded-lg px-1">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="btn-icon"
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-[#000000]/70 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              key="drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85%] border-r border-line bg-[#0f0f11] md:hidden"
            >
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="btn-icon absolute right-2 top-4 z-10"
                aria-label="Close navigation menu"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
              <SidebarContent {...sidebarProps} groupId="drawer" onNavigate={() => setDrawerOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="custom-scrollbar relative flex-1 overflow-y-auto pt-14 md:pt-0">
        <div aria-hidden="true" className="page-glow h-[32rem]" />
        {bare ? (
          <div className="relative">{children}</div>
        ) : (
          <div className={`relative mx-auto w-full ${maxWidth} px-4 py-8 sm:px-6 md:px-10 md:py-12`}>{children}</div>
        )}
      </main>
    </div>
  );
};

export default AppShell;
