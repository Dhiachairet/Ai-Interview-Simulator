import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useConfirm } from '../../context/DialogProvider';
import {
  CheckCircleIcon,
  LockClosedIcon,
  LockOpenIcon,
  MagnifyingGlassIcon,
  NoSymbolIcon,
  PencilSquareIcon,
  PlusIcon,
  ShieldCheckIcon,
  TrashIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import adminService from '../../services/adminService';
import AppShell from '../../components/AppShell';
import { ContinuousTabs, EmptyState, Modal, PageHeader, Spinner, StatCard } from '../../components/ui';
import { statusClasses } from '../../constants/theme';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'user'
};

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Same three values as the original role <select>.
const ROLE_TABS = [
  { id: 'all', label: 'All roles' },
  { id: 'admin', label: 'Admin' },
  { id: 'user', label: 'User' },
];

const roleBadge = (role) => (role === 'admin' ? 'badge-sky' : 'badge-neutral');

const UserAvatar = ({ name }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-sm font-medium text-foreground">
    {name?.charAt(0) || 'U'}
  </span>
);

const StatusBadge = ({ status }) => {
  const s = statusClasses(status || 'active');
  return (
    <span className={`${s.badge} capitalize`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {status || 'active'}
    </span>
  );
};

const AdminUsers = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [formState, setFormState] = useState(emptyForm);
  const [activeUserId, setActiveUserId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchUsers();
  }, [user]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, roleFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await adminService.listUsers({ q: search, role: roleFilter });
      if (response.success) {
        // Filter out admin users from the list
        const filteredUsers = (response.data || []).filter(u => u.role !== 'admin');
        setUsers(filteredUsers);
        setError(null);
      } else {
        setError('Failed to load users');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openCreate = () => {
    setFormState(emptyForm);
    setCreateOpen(true);
  };

  const openEdit = (selectedUser) => {
    setActiveUserId(selectedUser._id);
    setFormState({
      name: selectedUser.name || '',
      email: selectedUser.email || '',
      role: selectedUser.role || 'user',
      password: ''
    });
    setEditOpen(true);
  };

  const closeModal = () => {
    setCreateOpen(false);
    setEditOpen(false);
    setActiveUserId(null);
    setFormState(emptyForm);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      if (createOpen) {
        const response = await adminService.createUser(formState);
        if (!response.success) {
          throw new Error(response.error || 'Failed to create user');
        }
      } else if (editOpen && activeUserId) {
        const payload = { ...formState };
        if (!payload.password) {
          delete payload.password;
        }
        const response = await adminService.updateUser(activeUserId, payload);
        if (!response.success) {
          throw new Error(response.error || 'Failed to update user');
        }
      }
      closeModal();
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ title: 'Delete user?', message: 'This action cannot be undone.', confirmText: 'Delete', tone: 'danger' }))) {
      return;
    }
    try {
      setDeletingId(id);
      const response = await adminService.deleteUser(id);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete user');
      }
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to delete user');
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusToggle = async (targetUser) => {
    try {
      if (targetUser.status === 'suspended') {
        await adminService.activateUser(targetUser._id);
      } else {
        await adminService.suspendUser(targetUser._id);
      }
      fetchUsers();
    } catch (err) {
      setError(err.message || 'Failed to update user status');
    }
  };

  const userStats = {
    total: users.length,
    admins: users.filter((item) => item.role === 'admin').length,
    suspendedUsers: users.filter((item) => item.status === 'suspended').length,
    activeUsers: users.length - users.filter((item) => item.status === 'suspended').length
  };

  if (loading) {
    return (
      <AppShell onLogout={handleLogout}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Spinner className="h-8 w-8" />
          <p className="eyebrow">Loading users…</p>
        </div>
      </AppShell>
    );
  }

  const formatCreated = (item) => (item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Unknown');

  // What the form held when it was opened (same values openCreate / openEdit set).
  const editedUser = editOpen ? users.find((item) => item._id === activeUserId) : null;
  const pristineForm = editOpen
    ? editedUser && { name: editedUser.name || '', email: editedUser.email || '', role: editedUser.role || 'user', password: '' }
    : emptyForm;
  const formDirty = !pristineForm || Object.keys(emptyForm).some((key) => formState[key] !== pristineForm[key]);

  // The shared Modal also closes on Escape and on a backdrop click. The original
  // dialog only closed from its buttons, so those two are ignored while there are
  // unsaved edits (closeModal resets the form). The X and Cancel buttons still close.
  const handleModalClose = (event) => {
    const fromButton = event?.currentTarget?.tagName === 'BUTTON';
    if (!fromButton && formDirty) return;
    closeModal();
  };

  // Row actions, shared by the desktop table and the mobile list.
  const rowActions = (item) => (
    <div className="inline-flex items-center">
      <button
        type="button"
        onClick={() => openEdit(item)}
        title="Edit user"
        aria-label={`Edit ${item.name || 'user'}`}
        className="btn-icon"
      >
        <PencilSquareIcon className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        onClick={() => handleStatusToggle(item)}
        title={item.status === 'suspended' ? 'Activate user' : 'Suspend user'}
        aria-label={`${item.status === 'suspended' ? 'Activate' : 'Suspend'} ${item.name || 'user'}`}
        className="btn-icon"
      >
        {item.status === 'suspended'
          ? <LockOpenIcon className="h-[18px] w-[18px]" />
          : <LockClosedIcon className="h-[18px] w-[18px]" />}
      </button>
      <button
        type="button"
        onClick={() => handleDelete(item._id)}
        disabled={deletingId === item._id}
        title="Delete user"
        aria-label={`Delete ${item.name || 'user'}`}
        className="btn-icon hover:bg-coral/10 hover:text-coral"
      >
        {deletingId === item._id ? <Spinner className="h-4 w-4" /> : <TrashIcon className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="Admin"
          title="Users"
          subtitle="Create, update, and manage access for your users."
          actions={
            <button type="button" onClick={openCreate} className="btn-primary">
              <PlusIcon className="h-4 w-4" />
              New user
            </button>
          }
        />
      </motion.div>

      {/* Headline numbers */}
      <motion.div {...fadeUp(0.06)} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total users" value={userStats.total} hint={`${userStats.activeUsers} active`} icon={UsersIcon} tone="accent" />
        <StatCard label="Admins" value={userStats.admins} icon={ShieldCheckIcon} tone="sky" />
        <StatCard
          label="Active"
          value={userStats.activeUsers}
          hint={`Out of ${userStats.total}`}
          icon={CheckCircleIcon}
          tone="good"
          valueClassName="text-good"
        />
        <StatCard
          label="Suspended"
          value={userStats.suspendedUsers}
          hint={`Out of ${userStats.total}`}
          icon={NoSymbolIcon}
          tone="coral"
          valueClassName={userStats.suspendedUsers > 0 ? 'text-coral' : 'text-foreground'}
        />
      </motion.div>

      {/* Directory */}
      <motion.div {...fadeUp(0.12)} className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="user-search" className="sr-only">Search users</label>
            <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <input
              id="user-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email"
              className="input pl-10"
            />
          </div>
          <ContinuousTabs
            tabs={ROLE_TABS}
            value={roleFilter}
            onChange={setRoleFilter}
            layoutId="admin-users-role"
            ariaLabel="Filter by role"
            className="self-start lg:self-auto"
          />
        </div>

        {error && (
          <div className="mx-4 mt-4 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral sm:mx-6" role="alert">
            {error}
          </div>
        )}

        {users.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No users found." body="Try a different search or role filter." />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="table-head">
                    <th scope="col" className="px-6 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Auth</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Created</th>
                    <th scope="col" className="px-6 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => (
                    <tr key={item._id} className="table-row">
                      <td className="max-w-[280px] px-6 py-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar name={item.name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{item.name}</p>
                            <p className="truncate text-xs text-subtle">{item.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`${roleBadge(item.role)} capitalize`}>{item.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 capitalize text-muted">{item.authProvider || 'local'}</td>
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
              {users.map((item) => (
                <li key={item._id} className="px-4 pb-2 pt-4">
                  <div className="flex items-start gap-3">
                    <UserAvatar name={item.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">{item.name}</p>
                      <p className="truncate text-xs text-subtle">{item.email}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className={`${roleBadge(item.role)} capitalize`}>{item.role}</span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 pl-12">
                    <span className="min-w-0 truncate text-xs text-subtle">
                      <span className="capitalize">{item.authProvider || 'local'}</span>
                      <span className="text-faint"> · </span>
                      <span className="tabular-nums">{formatCreated(item)}</span>
                    </span>
                    <div className="-mr-3 shrink-0">{rowActions(item)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </motion.div>

      {/* Create / edit */}
      <Modal
        open={createOpen || editOpen}
        onClose={handleModalClose}
        title={createOpen ? 'Create user' : 'Edit user'}
        description={createOpen ? 'Add an account and choose its role.' : 'Update account details or set a new password.'}
        footer={
          <>
            <button type="button" onClick={closeModal} className="btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : createOpen ? 'Create user' : 'Save changes'}
            </button>
          </>
        }
      >
        {error && (
          <div className="mb-5 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral" role="alert">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="user-form-name" className="label">Name</label>
            <input
              id="user-form-name"
              value={formState.name}
              onChange={(event) => setFormState({ ...formState, name: event.target.value })}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="user-form-email" className="label">Email</label>
            <input
              id="user-form-email"
              value={formState.email}
              onChange={(event) => setFormState({ ...formState, email: event.target.value })}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="user-form-password" className="label">
              {createOpen ? 'Password' : 'Password (optional)'}
            </label>
            <input
              id="user-form-password"
              type="password"
              value={formState.password}
              onChange={(event) => setFormState({ ...formState, password: event.target.value })}
              className="input"
            />
            {!createOpen && <p className="help-text">Leave blank to keep the current password.</p>}
          </div>
          <div>
            <label htmlFor="user-form-role" className="label">Role</label>
            <select
              id="user-form-role"
              value={formState.role}
              onChange={(event) => setFormState({ ...formState, role: event.target.value })}
              className="input"
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};

export default AdminUsers;
