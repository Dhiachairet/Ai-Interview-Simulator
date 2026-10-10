import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  CodeBracketIcon,
  ComputerDesktopIcon,
  DocumentArrowDownIcon,
  ExclamationTriangleIcon,
  MicrophoneIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import AppShell from '../../components/AppShell';
import { CopyButton, EmptyState, PageHeader, Spinner } from '../../components/ui';
import { personaFor, personaTone } from '../../constants/theme';

// Available voices from Vapi (Native + Legacy)
const AVAILABLE_VOICES = [
  { id: 'elliot', name: 'Elliot', gender: 'Male', type: 'Native' },
  { id: 'savannah', name: 'Savannah', gender: 'Female', type: 'Native' },
  { id: 'rohan', name: 'Rohan', gender: 'Male', type: 'Native' },
  { id: 'emma', name: 'Emma', gender: 'Female', type: 'Native' },
  { id: 'clara', name: 'Clara', gender: 'Female', type: 'Native' },
  { id: 'nico', name: 'Nico', gender: 'Male', type: 'Native' },
  { id: 'kai', name: 'Kai', gender: 'Male', type: 'Native' },
  { id: 'sagar', name: 'Sagar', gender: 'Male', type: 'Native' },
  { id: 'godfrey', name: 'Godfrey', gender: 'Male', type: 'Native' },
  { id: 'neil', name: 'Neil', gender: 'Male', type: 'Native' },
  { id: 'leo', name: 'Leo', gender: 'Male', type: 'Legacy' },
  { id: 'zoe', name: 'Zoe', gender: 'Female', type: 'Legacy' },
  { id: 'mia', name: 'Mia', gender: 'Female', type: 'Legacy' },
  { id: 'jess', name: 'Jess', gender: 'Female', type: 'Legacy' },
  { id: 'zac', name: 'Zac', gender: 'Male', type: 'Legacy' },
  { id: 'dan', name: 'Dan', gender: 'Male', type: 'Legacy' },
  { id: 'leah', name: 'Leah', gender: 'Female', type: 'Legacy' },
  { id: 'tara', name: 'Tara', gender: 'Female', type: 'Legacy' }
];

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

const banner = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.2, ease: EASE },
};

// Persona icon tile, matched from the assistant's name ("Friendly HR Interviewer" -> Friendly HR).
const AssistantTile = ({ name, className = 'h-10 w-10' }) => {
  const Icon = personaFor(name).icon;
  const tone = personaTone(name);
  return (
    <span className={`flex ${className} shrink-0 items-center justify-center rounded-xl ${tone.soft} ${tone.text}`}>
      <Icon className="h-5 w-5" />
    </span>
  );
};

const Variable = ({ children }) => (
  <code className="rounded-md border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-foreground">{children}</code>
);

const AdminVapiSettings = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [assistants, setAssistants] = useState([]);
  const [selectedAssistant, setSelectedAssistant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [config, setConfig] = useState({
    name: '',
    firstMessage: '',
    systemPrompt: '',
    voice: 'emma'
  });

  useEffect(() => {
    fetchAssistants();
  }, []);

  const fetchAssistants = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/admin/vapi/assistants');
      if (response.data.success) {
        setAssistants(response.data.data);
        if (response.data.data.length > 0 && !selectedAssistant) {
          selectAssistant(response.data.data[0]);
        }
      }
    } catch (error) {
      console.error('Error fetching assistants:', error);
      setError('Failed to load assistants from Vapi');
    } finally {
      setLoading(false);
    }
  };

  const selectAssistant = (assistant) => {
    setSelectedAssistant(assistant);

    let systemPrompt = '';
    if (assistant.model?.messages) {
      const systemMessage = assistant.model.messages.find(m => m.role === 'system');
      if (systemMessage?.content) {
        systemPrompt = systemMessage.content;
      }
    }

    setConfig({
      name: assistant.name || '',
      firstMessage: assistant.firstMessage || '',
      systemPrompt: systemPrompt,
      voice: assistant.voice?.voiceId || 'emma'
    });
  };

  const handleSave = async () => {
    if (!selectedAssistant) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.put(`/api/admin/vapi/assistants/${selectedAssistant.id}/prompt`, {
        name: config.name,
        firstMessage: config.firstMessage,
        systemPrompt: config.systemPrompt,
        voice: config.voice
      });

      if (response.data.success) {
        setSuccess('Assistant configuration updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
        fetchAssistants();
      }
    } catch (error) {
      console.error('Error saving:', error);
      setError(error.response?.data?.error || 'Failed to save configuration');
      setTimeout(() => setError(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <AppShell onLogout={handleLogout}>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
          <Spinner className="h-8 w-8" />
          <p className="eyebrow">Loading assistants…</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="btn-ghost btn-sm -ml-3 mb-4"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back to admin dashboard
        </button>
        <PageHeader eyebrow="Admin" title="Vapi assistant manager" subtitle="Configure your AI interviewers" />
      </motion.div>

      {/* Success / error messages */}
      <AnimatePresence>
        {success && (
          <motion.div
            key="success"
            {...banner}
            role="status"
            className="mb-6 flex items-center gap-2.5 rounded-xl border border-good/30 bg-good/[0.08] px-4 py-3 text-sm text-good"
          >
            <CheckCircleIcon className="h-5 w-5 shrink-0" />
            <p>{success}</p>
          </motion.div>
        )}

        {error && (
          <motion.div
            key="error"
            {...banner}
            role="alert"
            className="mb-6 flex items-center gap-2.5 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral"
          >
            <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />
            <p>{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div {...fadeUp(0.06)} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        {/* Assistant list */}
        <section aria-labelledby="assistants-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="assistants-heading" className="section-title">Assistants</h2>
            <span className="badge-neutral font-mono tabular-nums">{assistants.length}</span>
          </div>
          {assistants.length === 0 ? (
            <p className="card px-4 py-6 text-center text-sm text-subtle">No assistants found.</p>
          ) : (
            <ul className="custom-scrollbar space-y-2 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto lg:p-0.5">
              {assistants.map((assistant) => {
                const selected = selectedAssistant?.id === assistant.id;
                return (
                  <li
                    key={assistant.id}
                    className={`flex items-center gap-2 rounded-2xl border p-2 pr-2.5 transition-colors ${
                      selected
                        ? 'border-accent/50 bg-accent/[0.06] ring-1 ring-accent/30'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectAssistant(assistant)}
                      aria-pressed={selected}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left"
                    >
                      <AssistantTile name={assistant.name} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-foreground">{assistant.name}</span>
                          {selected && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                              <CheckIcon className="h-2.5 w-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-xs text-subtle">{assistant.id.slice(0, 8)}...</span>
                      </span>
                    </button>
                    <CopyButton
                      text={assistant.id}
                      label={`Copy ID of ${assistant.name}`}
                      copiedLabel="ID copied"
                      className="shrink-0 px-2.5 [&>span:last-child]:sr-only"
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Configuration editor */}
        {selectedAssistant ? (
          <section className="card overflow-hidden" aria-labelledby="assistant-editor-heading">
            <div className="flex items-center gap-3 border-b border-line px-6 py-4">
              <AssistantTile name={selectedAssistant.name} className="h-11 w-11" />
              <div className="min-w-0">
                <h2 id="assistant-editor-heading" className="section-title truncate">{selectedAssistant.name}</h2>
                <p className="truncate font-mono text-xs text-subtle">{selectedAssistant.id}</p>
              </div>
            </div>

            <div className="space-y-6 p-6">
              {/* Name + voice */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="vapi-name" className="label">Assistant name</label>
                  <input
                    id="vapi-name"
                    type="text"
                    value={config.name}
                    onChange={(e) => setConfig({ ...config, name: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="vapi-voice" className="label">Voice</label>
                  <select
                    id="vapi-voice"
                    value={config.voice}
                    onChange={(e) => setConfig({ ...config, voice: e.target.value })}
                    className="input"
                  >
                    <optgroup label="Native Voices">
                      {AVAILABLE_VOICES.filter(v => v.type === 'Native').map((voice) => (
                        <option key={voice.id} value={voice.id}>
                          {voice.name} - {voice.gender}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Legacy Voices">
                      {AVAILABLE_VOICES.filter(v => v.type === 'Legacy').map((voice) => (
                        <option key={voice.id} value={voice.id}>
                          {voice.name} - {voice.gender}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              {/* Model info */}
              <div className="panel flex items-start gap-3 px-4 py-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber/10 text-amber">
                  <ComputerDesktopIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">Model: GPT-4o Mini Cluster</p>
                  <p className="mt-0.5 text-xs text-subtle">Provider: OpenAI · Fast, efficient, optimized for interviews</p>
                </div>
              </div>

              {/* First message */}
              <div>
                <label htmlFor="vapi-first-message" className="label flex items-center gap-2">
                  <ChatBubbleLeftRightIcon className="h-4 w-4 text-accent" />
                  First message
                </label>
                <textarea
                  id="vapi-first-message"
                  value={config.firstMessage}
                  onChange={(e) => setConfig({ ...config, firstMessage: e.target.value })}
                  rows={3}
                  className="input leading-relaxed"
                  placeholder="Enter the first message..."
                />
                <p className="help-text">
                  Use <Variable>{'{{jobRole}}'}</Variable> and <Variable>{'{{difficulty}}'}</Variable> as variables
                </p>
              </div>

              {/* System prompt */}
              <div>
                <label htmlFor="vapi-system-prompt" className="label flex items-center gap-2">
                  <CodeBracketIcon className="h-4 w-4 text-accent" />
                  System prompt
                </label>
                <textarea
                  id="vapi-system-prompt"
                  value={config.systemPrompt}
                  onChange={(e) => setConfig({ ...config, systemPrompt: e.target.value })}
                  rows={12}
                  className="input custom-scrollbar font-mono text-xs leading-relaxed"
                  placeholder="Enter the system prompt..."
                />
                <p className="help-text">Include behavior rules directly in the prompt</p>
              </div>
            </div>

            {/* Save */}
            <div className="flex justify-end border-t border-line px-6 py-4">
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary w-full sm:w-auto">
                {saving ? (
                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                ) : (
                  <DocumentArrowDownIcon className="h-4 w-4" />
                )}
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </section>
        ) : (
          <div className="card">
            <EmptyState
              icon={MicrophoneIcon}
              title="No assistant selected"
              body="Select an assistant from the list to configure"
            />
          </div>
        )}
      </motion.div>
    </AppShell>
  );
};

export default AdminVapiSettings;
