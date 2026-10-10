import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  UserCircleIcon,
  EnvelopeIcon,
  KeyIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  EyeSlashIcon,
  PencilIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import AppShell from '../components/AppShell';
import { PageHeader } from '../components/ui';
import { statusClasses } from '../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Password input with a key icon and a show/hide toggle.
const PasswordField = ({ id, label, name, value, onChange, show, onToggle, placeholder, minLength, autoComplete }) => (
  <div>
    <label htmlFor={id} className="label">
      {label}
    </label>
    <div className="relative">
      <KeyIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
      <input
        id={id}
        type={show ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        className="input min-h-[44px] pl-10 pr-12"
        placeholder={placeholder}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-subtle transition-colors hover:text-foreground"
      >
        {show ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
      </button>
    </div>
  </div>
);

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: '',
    email: ''
  });

  // Password form state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Edit mode
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || ''
      });
    }
  }, [user]);

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.put('/api/auth/update-profile', {
        name: profileData.name,
        email: profileData.email
      });

      if (response.data.success) {
        setSuccess('Profile updated successfully!');
        updateUser(response.data.user);
        setIsEditing(false);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to update profile');
      setTimeout(() => setError(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('New passwords do not match');
      setTimeout(() => setError(null), 3000);
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      setTimeout(() => setError(null), 3000);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await api.put('/api/auth/update-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });

      if (response.data.success) {
        setSuccess('Password updated successfully!');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to update password');
      setTimeout(() => setError(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Display-only values for the summary card
  const isAdmin = user?.role === 'admin';
  const isGoogle = user?.authProvider === 'google';
  const memberSince = user?.createdAt && !Number.isNaN(new Date(user.createdAt).getTime())
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })
    : null;

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="Account"
          title="Profile settings"
          subtitle="Manage your account information and password"
        />
      </motion.div>

      {/* Success/Error Messages */}
      {success && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-good/30 bg-good/[0.08] px-4 py-3 text-sm text-good"
        >
          <CheckCircleIcon className="h-5 w-5 shrink-0" />
          <p>{success}</p>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral"
        >
          <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
          <p>{error}</p>
        </motion.div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Summary */}
        <motion.section {...fadeUp(0.06)} className="card overflow-hidden" aria-label="Account summary">
          <div className="h-20 border-b border-line bg-accent/[0.06]" aria-hidden="true" />
          <div className="-mt-10 flex flex-col items-center px-6 pb-6 text-center">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                referrerPolicy="no-referrer"
                className="relative h-20 w-20 rounded-full object-cover ring-4 ring-surface"
              />
            ) : (
              <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-surface-3 font-display text-3xl font-semibold text-accent ring-4 ring-surface">
                <span className="absolute inset-0 rounded-full bg-accent/10 ring-1 ring-inset ring-accent/30" aria-hidden="true" />
                <span className="relative">{user?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
              </span>
            )}
            <h2 className="mt-4 break-words font-display text-lg font-semibold leading-tight tracking-[-0.01em]">
              {user?.name || 'User'}
            </h2>
            <p className="mt-1 break-all text-sm text-subtle">{user?.email || 'Not set'}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {isAdmin ? (
                <span className="badge-accent">
                  <ShieldCheckIcon className="h-3.5 w-3.5" />
                  Admin
                </span>
              ) : (
                <span className="badge-neutral">User</span>
              )}
              {user?.status && (
                <span className={`${statusClasses(user.status).badge} capitalize`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusClasses(user.status).dot}`} />
                  {user.status}
                </span>
              )}
            </div>
          </div>

          {/* The login response has no createdAt/authProvider, so only show rows we actually know. */}
          {(memberSince || user?.authProvider) && (
            <dl className="divide-y divide-line border-t border-line text-sm">
              {memberSince && (
                <div className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <dt className="text-subtle">Member since</dt>
                  <dd className="text-right font-medium text-foreground">{memberSince}</dd>
                </div>
              )}
              {user?.authProvider && (
                <div className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <dt className="text-subtle">Signs in with</dt>
                  <dd className="text-right font-medium text-foreground">{isGoogle ? 'Google' : 'Email and password'}</dd>
                </div>
              )}
            </dl>
          )}
        </motion.section>

        <div className="space-y-6">
          {/* Profile Information Section */}
          <motion.section {...fadeUp(0.1)} className="card overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
              <div className="min-w-0">
                <h2 className="section-title">Profile information</h2>
                <p className="mt-0.5 text-sm text-subtle">Your name and the email address you sign in with.</p>
              </div>
              {!isEditing && (
                <button onClick={() => setIsEditing(true)} className="btn-secondary btn-sm shrink-0">
                  <PencilIcon className="h-4 w-4" />
                  Edit profile
                </button>
              )}
            </div>

            <div className="p-6">
              {isEditing ? (
                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="profile-name" className="label">
                        Full name
                      </label>
                      <div className="relative">
                        <UserCircleIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
                        <input
                          id="profile-name"
                          type="text"
                          name="name"
                          value={profileData.name}
                          onChange={handleProfileChange}
                          required
                          autoComplete="name"
                          className="input min-h-[44px] pl-10"
                          placeholder="Your name"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="profile-email" className="label">
                        Email address
                      </label>
                      <div className="relative">
                        <EnvelopeIcon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-subtle" />
                        <input
                          id="profile-email"
                          type="email"
                          name="email"
                          value={profileData.email}
                          onChange={handleProfileChange}
                          required
                          autoComplete="email"
                          className="input min-h-[44px] pl-10"
                          placeholder="your@email.com"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row">
                    <button type="submit" disabled={loading} className="btn-primary">
                      {loading ? 'Saving...' : 'Save changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setProfileData({
                          name: user?.name || '',
                          email: user?.email || ''
                        });
                      }}
                      className="btn-ghost"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="panel flex items-center gap-3 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <UserCircleIcon className="h-5 w-5" />
                    </span>
                    <dl className="min-w-0">
                      <dt className="eyebrow">Full name</dt>
                      <dd className="mt-1 break-words font-medium text-foreground">{user?.name || 'Not set'}</dd>
                    </dl>
                  </div>
                  <div className="panel flex items-center gap-3 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                      <EnvelopeIcon className="h-5 w-5" />
                    </span>
                    <dl className="min-w-0">
                      <dt className="eyebrow">Email address</dt>
                      <dd className="mt-1 break-all font-medium text-foreground">
                        {user?.email || 'Not set'}
                      </dd>
                    </dl>
                  </div>
                </div>
              )}
            </div>
          </motion.section>

          {/* Change Password Section - Only show for local auth users */}
          {user?.authProvider !== 'google' && (
            <motion.section {...fadeUp(0.14)} className="card overflow-hidden">
              <div className="border-b border-line px-6 py-4">
                <h2 className="section-title">Change password</h2>
                <p className="mt-0.5 text-sm text-subtle">Enter your current password, then choose a new one.</p>
              </div>

              <form onSubmit={handleUpdatePassword} className="space-y-5 p-6">
                <PasswordField
                  id="current-password"
                  label="Current password"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  show={showCurrentPassword}
                  onToggle={() => setShowCurrentPassword(!showCurrentPassword)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                />

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <PasswordField
                    id="new-password"
                    label="New password"
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    show={showNewPassword}
                    onToggle={() => setShowNewPassword(!showNewPassword)}
                    placeholder="Min 6 characters"
                    minLength={6}
                    autoComplete="new-password"
                  />

                  <PasswordField
                    id="confirm-password"
                    label="Confirm new password"
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    show={showConfirmPassword}
                    onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                  />
                </div>

                <div className="pt-1">
                  <button type="submit" disabled={loading} className="btn-secondary w-full sm:w-auto">
                    <KeyIcon className="h-4 w-4" />
                    {loading ? 'Updating...' : 'Update password'}
                  </button>
                </div>
              </form>
            </motion.section>
          )}

          {/* Message for Google OAuth users */}
          {user?.authProvider === 'google' && (
            <motion.section {...fadeUp(0.14)} className="card flex items-start gap-4 p-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <KeyIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="section-title">Password</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  You signed in with Google. Password management is handled through your Google account.
                </p>
              </div>
            </motion.section>
          )}
        </div>
      </div>
    </AppShell>
  );
};

export default Profile;
