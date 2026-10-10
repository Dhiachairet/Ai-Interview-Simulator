import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useConfirm } from '../../context/DialogProvider';
import { useNavigate } from 'react-router-dom';
import {
  BriefcaseIcon, CheckIcon, MagnifyingGlassIcon, PencilSquareIcon, PlusIcon, TrashIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { iconComponents, AVAILABLE_ICONS } from '../../constants/iconMap';
import AppShell from '../../components/AppShell';
import { EmptyState, Modal, PageHeader, Spinner } from '../../components/ui';
import { GRADIENT_FOR_TONE, toneClasses, toneFromGradient } from '../../constants/theme';

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

// Colour choices for a role. Picking one saves the matching gradient string,
// so the stored value stays compatible with the backend and existing data.
const COLOUR_TONES = [
  { tone: 'accent', label: 'Cyan' },
  { tone: 'sky', label: 'Blue' },
  { tone: 'good', label: 'Green' },
  { tone: 'coral', label: 'Red' },
  { tone: 'amber', label: 'Amber' },
];

const AdminJobRoles = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const { user, logout } = useAuth();
  const [jobRoles, setJobRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // GRADIENT_FOR_TONE.sky is the same string as the original default gradient.
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    iconName: 'BriefcaseIcon',
    gradient: GRADIENT_FOR_TONE.sky,
  });

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchJobRoles();
  }, [user]);

  const fetchJobRoles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/admin/job-roles');
      if (response.data.success) {
        setJobRoles(response.data.data);
      }
    } catch (err) {
      setError('Failed to load job roles');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openCreateModal = () => {
    setEditingRole(null);
    setFormData({
      name: '',
      description: '',
      iconName: 'BriefcaseIcon',
      gradient: GRADIENT_FOR_TONE.sky,
    });
    setShowModal(true);
  };

  const openEditModal = (role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description,
      iconName: role.iconName,
      gradient: role.gradient,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.description.trim()) {
      setError('Name and description are required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      if (editingRole) {
        await api.put(`/api/admin/job-roles/${editingRole._id}`, formData);
      } else {
        await api.post('/api/admin/job-roles', formData);  // Same, no change
      }
      await fetchJobRoles();
      setShowModal(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save job role');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ title: 'Delete job role?', message: 'This will affect existing interviews.', confirmText: 'Delete', tone: 'danger' }))) return;

    setDeletingId(id);
    try {
      await api.delete(`/api/admin/job-roles/${id}`);
      await fetchJobRoles();
    } catch (err) {
      setError('Failed to delete job role');
    } finally {
      setDeletingId(null);
    }
  };

  const getIconComponent = (iconName, className = "h-6 w-6") => {
    const Icon = iconComponents[iconName];
    return Icon ? <Icon className={className} /> : <BriefcaseIcon className={className} />;
  };

  const filteredRoles = jobRoles.filter(role =>
    role.name.toLowerCase().includes(search.toLowerCase()) ||
    role.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <AppShell onLogout={handleLogout}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Spinner className="h-8 w-8" />
          <p className="eyebrow">Loading job roles…</p>
        </div>
      </AppShell>
    );
  }

  const formTone = toneFromGradient(formData.gradient);
  const formToneClasses = toneClasses(formTone);
  const closeModal = () => setShowModal(false);

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="Admin"
          title="Job roles"
          subtitle="Manage job roles displayed to users during interview setup"
          actions={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <PlusIcon className="h-4 w-4" />
              Add job role
            </button>
          }
        />
      </motion.div>

      {/* Search */}
      <motion.div {...fadeUp(0.06)} className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <label htmlFor="job-role-search" className="sr-only">Search job roles</label>
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            id="job-role-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job roles..."
            className="input pl-10"
          />
        </div>
        <p className="text-sm text-subtle">
          <span className="font-mono tabular-nums text-foreground">{filteredRoles.length}</span>{' '}
          {filteredRoles.length === 1 ? 'role' : 'roles'}
        </p>
      </motion.div>

      {error && (
        <div className="mb-4 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral" role="alert">
          {error}
        </div>
      )}

      {/* Role cards */}
      {filteredRoles.length > 0 && (
        <motion.div {...fadeUp(0.12)} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRoles.map((role) => {
            const t = toneClasses(toneFromGradient(role.gradient));
            return (
              <div key={role._id} className="card card-hover flex flex-col p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.soft} ${t.text}`}>
                    {getIconComponent(role.iconName, 'h-5 w-5')}
                  </span>
                  <div className="-mr-2 -mt-2 flex">
                    <button
                      type="button"
                      onClick={() => openEditModal(role)}
                      className="btn-icon"
                      aria-label={`Edit ${role.name}`}
                      title="Edit job role"
                    >
                      <PencilSquareIcon className="h-[18px] w-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(role._id)}
                      disabled={deletingId === role._id}
                      className="btn-icon hover:bg-coral/10 hover:text-coral"
                      aria-label={`Delete ${role.name}`}
                      title="Delete job role"
                    >
                      {deletingId === role._id ? <Spinner className="h-4 w-4" /> : <TrashIcon className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>
                <h3 className="text-base font-semibold text-foreground">{role.name}</h3>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{role.description}</p>
                <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-xs text-subtle">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${t.dot}`} aria-hidden="true" />
                  <span className="truncate font-mono">Icon: {role.iconName}</span>
                </div>
              </div>
            );
          })}
        </motion.div>
      )}

      {filteredRoles.length === 0 && (
        <div className="card">
          <EmptyState
            icon={BriefcaseIcon}
            title="No job roles found"
            action={
              <button type="button" onClick={openCreateModal} className="btn-secondary">
                <PlusIcon className="h-4 w-4" />
                Add your first job role
              </button>
            }
          />
        </div>
      )}

      {/* Create / edit */}
      <Modal
        open={showModal}
        onClose={closeModal}
        title={editingRole ? 'Edit job role' : 'Create new job role'}
        description="Displayed to users during interview setup."
        size="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={closeModal} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !formData.name.trim() || !formData.description.trim()}
              className="btn-primary"
            >
              {saving ? (editingRole ? 'Saving…' : 'Creating…') : editingRole ? 'Update role' : 'Create role'}
            </button>
          </>
        }
      >
        <div className="space-y-6">
          {/* Name & description */}
          <div className="space-y-4">
            <div>
              <label htmlFor="job-role-name" className="label">
                Role name <span className="text-coral" aria-hidden="true">*</span>
              </label>
              <input
                id="job-role-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input"
                placeholder="e.g., DevOps Engineer"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="job-role-description" className="label">
                Description <span className="text-coral" aria-hidden="true">*</span>
              </label>
              <textarea
                id="job-role-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={2}
                className="input resize-none"
                placeholder="Brief description of the role"
              />
            </div>
          </div>

          {/* Icon */}
          <fieldset>
            <legend className="label">Icon</legend>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
              {AVAILABLE_ICONS.map((icon) => {
                const selected = formData.iconName === icon.name;
                return (
                  <button
                    key={icon.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, iconName: icon.name })}
                    aria-label={icon.label}
                    aria-pressed={selected}
                    title={icon.label}
                    className={`flex aspect-square min-h-[44px] items-center justify-center rounded-xl border transition-colors ${
                      selected
                        ? 'border-accent/50 bg-accent/[0.08] text-accent ring-1 ring-accent/30'
                        : 'border-line bg-white/[0.02] text-muted hover:border-line-strong hover:text-foreground'
                    }`}
                  >
                    {getIconComponent(icon.name, 'h-5 w-5')}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Colour */}
          <fieldset>
            <legend className="label">Colour</legend>
            <div className="flex flex-wrap gap-x-5 gap-y-3">
              {COLOUR_TONES.map(({ tone, label }) => {
                const selected = formTone === tone;
                return (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setFormData({ ...formData, gradient: GRADIENT_FOR_TONE[tone] })}
                    aria-pressed={selected}
                    className="group flex min-w-[44px] flex-col items-center gap-1.5 rounded-xl"
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition ${toneClasses(tone).solid} ${
                        selected
                          ? 'ring-2 ring-foreground/80 ring-offset-2 ring-offset-surface-2'
                          : 'group-hover:ring-2 group-hover:ring-line-strong group-hover:ring-offset-2 group-hover:ring-offset-surface-2'
                      }`}
                    >
                      {selected && <CheckIcon className="h-4 w-4" strokeWidth={2.5} />}
                    </span>
                    <span className={`text-xs ${selected ? 'font-medium text-foreground' : 'text-subtle'}`}>{label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Live preview */}
          <div>
            <p className="eyebrow mb-2">Live preview</p>
            <div className="panel flex items-center gap-4 p-4">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${formToneClasses.soft} ${formToneClasses.text}`}>
                {getIconComponent(formData.iconName, 'h-5 w-5')}
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-foreground">
                  {formData.name || "Role Name"}
                </h3>
                <p className="text-sm text-muted">
                  {formData.description || "Description will appear here"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};

export default AdminJobRoles;
