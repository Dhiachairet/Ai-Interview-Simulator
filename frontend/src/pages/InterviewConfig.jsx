import React, { useState, useEffect } from 'react';
import { motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { useToast } from '../context/DialogProvider';
import api from '../services/api';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CheckIcon,
  DocumentArrowUpIcon,
  DocumentTextIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import vapiService from '../services/vapiService';
import { iconComponents } from '../constants/iconMap';
import AppShell from '../components/AppShell';
import { PageHeader, Spinner } from '../components/ui';
import { difficultyClasses, personaFor, toneClasses, toneFromGradient } from '../constants/theme';

// Map UI IDs to personality names (must match ASSISTANT_IDS keys in vapiService)
const PERSONALITY_MAP = {
  'strict-technical': 'Strict Technical',
  'friendly-hr': 'Friendly HR',
  'stress-tester': 'Stress Tester',
  'theoretical-expert': 'Theoretical Expert'
};

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: EASE, delay },
});

const InterviewConfig = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { logout } = useAuth();
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedStyle, setSelectedStyle] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState('medium');
  const [isStartingInterview, setIsStartingInterview] = useState(false);
  const [vapiStatus, setVapiStatus] = useState('idle');
  const [vapiError, setVapiError] = useState(null);

  // Dynamic job roles from database
  const [jobRoles, setJobRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);

  // Resume states
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [parsedResume, setParsedResume] = useState(null);
  const [useResumeContext, setUseResumeContext] = useState(false);
  const [resumeMode, setResumeMode] = useState(false);
  const [detectedRole, setDetectedRole] = useState(null);

  // Fetch job roles from database
  useEffect(() => {
    fetchJobRoles();
    loadExistingResume();
  }, []);

  const fetchJobRoles = async () => {
    try {
      setLoadingRoles(true);
      const response = await api.get('/api/job-roles');
      if (response.data.success && response.data.data.length > 0) {
        setJobRoles(response.data.data);
      } else {
        setJobRoles(fallbackJobRoles);
      }
    } catch (error) {
      console.error('Failed to fetch job roles:', error);
      setJobRoles(fallbackJobRoles);
    } finally {
      setLoadingRoles(false);
    }
  };

  const loadExistingResume = async () => {
    try {
      const response = await api.get('/api/resume');
      if (response.data.success && response.data.data) {
        const resumeData = response.data.data.parsedData;
        setParsedResume(resumeData);
        setResumeMode(true);
        setUseResumeContext(true);
        if (resumeData.detectedJobRole) setDetectedRole(resumeData.detectedJobRole);
      }
    } catch (error) {
      console.error('Failed to load existing resume:', error);
    }
  };

  const handleResumeUpload = async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    setUploadingResume(true);
    setResumeFile(file);

    try {
      const response = await api.post('/api/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        const resumeData = response.data.data.parsedData;
        setParsedResume(resumeData);
        if (resumeData.detectedJobRole) setDetectedRole(resumeData.detectedJobRole);
        setResumeMode(true);
        setUseResumeContext(true);
        console.log('✅ Resume parsed successfully');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(error.response?.data?.error || 'Failed to upload resume');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleRemoveResume = async () => {
    try {
      await api.delete('/api/resume');
      setParsedResume(null);
      setResumeFile(null);
      setResumeMode(false);
      setUseResumeContext(false);
      setDetectedRole(null);
      setSelectedRole(null);
    } catch (error) {
      console.error('Failed to delete resume:', error);
    }
  };

  // Fallback static roles (in case DB is empty)
  const fallbackJobRoles = [
    { _id: 'hr-manager', name: 'HR Manager', description: 'People management, culture', iconName: 'UserGroupIcon', gradient: 'from-pink-500 to-rose-500' },
    { _id: 'frontend', name: 'Frontend Developer', description: 'React, CSS, JavaScript', iconName: 'CodeBracketIcon', gradient: 'from-blue-500 to-cyan-500' },
    { _id: 'backend', name: 'Backend Developer', description: 'Node.js, APIs, Databases', iconName: 'ServerIcon', gradient: 'from-green-500 to-emerald-500' },
    { _id: 'product-manager', name: 'Product Manager', description: 'Strategy, roadmaps, metrics', iconName: 'CubeIcon', gradient: 'from-purple-500 to-violet-500' },
    { _id: 'data-scientist', name: 'Data Scientist', description: 'ML, analytics, Python', iconName: 'ChartPieIcon', gradient: 'from-orange-500 to-amber-500' }
  ];

  // Helper function to get icon component
  const getIconComponent = (iconName, className = "h-8 w-8") => {
    const Icon = iconComponents[iconName];
    return Icon ? <Icon className={className} /> : <BriefcaseIcon className={className} />;
  };

  // Initialize Vapi on component mount
  useEffect(() => {
    const initVapi = async () => {
      const publicKey = import.meta.env.VITE_VAPI_PUBLIC_KEY;

      if (!publicKey) {
        console.error('VITE_VAPI_PUBLIC_KEY not found');
        setVapiStatus('error');
        setVapiError('Vapi configuration missing');
        return;
      }

      setVapiStatus('initializing');

      setTimeout(() => {
        const initialized = vapiService.initialize(publicKey);
        if (initialized) {
          setVapiStatus('ready');
          console.log('Vapi service ready');
        } else {
          setVapiStatus('error');
          setVapiError('Failed to initialize Vapi service');
        }
      }, 500);
    };

    initVapi();

    return () => {
      if (vapiService.isActive()) {
        vapiService.stopInterview();
      }
    };
  }, []);

  // Colour, icon and role label come from personaFor() in constants/theme.
  const interviewerStyles = [
    {
      id: 'strict-technical',
      name: 'Strict Technical',
      description: 'Deep technical questions, no hand-holding'
    },
    {
      id: 'friendly-hr',
      name: 'Friendly HR',
      description: 'Behavioral, warm, encouraging'
    },
    {
      id: 'stress-tester',
      name: 'Stress Tester',
      description: 'Rapid-fire, pressure scenarios'
    },
    {
      id: 'theoretical-expert',
      name: 'Theoretical Expert',
      description: 'Concepts, fundamentals, depth'
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getSessionSummary = () => {
    // If using resume mode, show resume-based summary
    if (resumeMode && useResumeContext && parsedResume) {
      return {
        role: parsedResume.detectedJobRole || 'Your Profile',
        style: selectedStyle ? interviewerStyles.find(s => s.id === selectedStyle)?.name : 'Not selected',
        difficulty: selectedDifficulty.charAt(0).toUpperCase() + selectedDifficulty.slice(1),
        description: `You'll face a ${selectedDifficulty}-level interview based on your resume. The AI will ask personalized questions about your skills in ${parsedResume.skills?.slice(0, 3).join(', ') || 'various areas'} and your experience${parsedResume.experience?.length > 0 ? ` at ${parsedResume.experience[0]?.company}` : ''}.`
      };
    }

    // Otherwise use selected job role
    if (!selectedRole || !selectedStyle || !selectedDifficulty) return null;
    const role = jobRoles.find(r => r._id === selectedRole || r.name === selectedRole);
    const style = interviewerStyles.find(s => s.id === selectedStyle);
    return {
      role: role?.name || selectedRole,
      style: style?.name,
      difficulty: selectedDifficulty.charAt(0).toUpperCase() + selectedDifficulty.slice(1),
      description: `You'll face a ${selectedDifficulty}-level interview for a ${role?.name || selectedRole} position with a ${style?.name.toLowerCase()} interviewer. The AI will ask you questions and provide feedback.`
    };
  };

  const sessionSummary = getSessionSummary();

  const handleBeginInterview = async () => {
    // Validate: either resume mode with context OR selected role
    if (!resumeMode && !selectedRole) {
      toast.warning('Please either select a job role or upload a resume');
      return;
    }

    if (!selectedStyle) {
      toast.warning('Please select an interviewer style');
      return;
    }

    if (vapiStatus !== 'ready') {
      setVapiError('Interview service is initializing. Please wait a moment.');
      setTimeout(() => setVapiError(null), 3000);
      return;
    }

    setIsStartingInterview(true);

    try {
      const personalityName = PERSONALITY_MAP[selectedStyle];
      let roleName;

      // Determine job role - either from resume or selected role
      if (resumeMode && useResumeContext && parsedResume) {
        roleName = parsedResume.detectedJobRole || 'Software Developer';
        console.log('📄 Using resume-detected role:', roleName);
      } else if (selectedRole) {
        const selectedRoleObj = jobRoles.find(r => r._id === selectedRole);
        roleName = selectedRoleObj?.name || selectedRole;
      } else {
        throw new Error('No job role selected or detected');
      }

      if (!personalityName) throw new Error(`Invalid personality: ${selectedStyle}`);

      console.log('Starting interview with:', {
        personality: personalityName,
        jobRole: roleName,
        difficulty: selectedDifficulty,
        usingResumeContext: resumeMode && useResumeContext && !!parsedResume
      });

      // Set up call-end handler
      vapiService.onCallEnd = async (vapiCallId) => {
        console.log('Vapi call ended, saving call ID:', vapiCallId);
        if (vapiCallId) {
          try {
            await api.post('/api/interview/save-vapi-call', {
              vapiCallId,
              fallbackMetadata: { jobRole: roleName, personality: personalityName, difficulty: selectedDifficulty }
            });
          } catch (error) { console.error('Failed to save call:', error); }
        }
        setIsStartingInterview(false);
      };

      vapiService.onError = (error) => {
        console.error('Vapi error during interview:', error);
        setIsStartingInterview(false);
      };

      // Start interview with or without resume data
      const result = await vapiService.startInterview(
        personalityName,
        roleName,
        selectedDifficulty,
        (resumeMode && useResumeContext && parsedResume) ? parsedResume : null
      );

      if (result.success) {
        navigate('/vapi-call', {
          state: {
            personality: personalityName,
            jobRole: roleName,
            difficulty: selectedDifficulty,
            callId: result.callId,
            hasResumeContext: resumeMode && useResumeContext && !!parsedResume
          }
        });
      } else {
        throw new Error('Failed to start interview');
      }

    } catch (error) {
      console.error('Failed to start interview:', error);
      setVapiError(error.message || 'Failed to start interview.');
      setTimeout(() => setVapiError(null), 5000);
      setIsStartingInterview(false);
    }
  };


  // ---- Display-only values for the step indicator and the summary card ----
  const usingResume = !!(resumeMode && useResumeContext && parsedResume);
  // Same condition the original used to show the session preview + start button.
  const canBegin = !!(sessionSummary && ((!parsedResume && selectedRole && selectedStyle) || (parsedResume && useResumeContext && selectedStyle)));
  const roleReady = usingResume || !!selectedRole;
  const selectedRoleObj = jobRoles.find(r => r._id === selectedRole);
  const selectedStyleObj = interviewerStyles.find(s => s.id === selectedStyle);

  const steps = [
    { label: 'Role', done: roleReady },
    { label: 'Interviewer', done: !!selectedStyle },
    { label: 'Difficulty', done: roleReady && !!selectedStyle },
    { label: 'Start', done: false }
  ];
  const currentStep = steps.findIndex(s => !s.done);
  const stepState = (i) => (steps[i].done ? 'done' : i === currentStep ? 'current' : 'upcoming');

  let summaryHint = null;
  if (!canBegin) {
    summaryHint = !roleReady
      ? 'Choose a job role or upload your resume to continue.'
      : !selectedStyle
        ? 'Pick an interviewer style to continue.'
        : parsedResume && !useResumeContext
          ? 'To start, turn resume personalization back on or remove your resume.'
          : 'Complete the steps above to continue.';
  } else if (vapiStatus !== 'ready' && !isStartingInterview) {
    summaryHint = 'Voice service is initializing. Please wait a moment...';
  }

  return (
    <AppShell onLogout={handleLogout}>
      <motion.div {...fadeUp(0)}>
        <PageHeader
          eyebrow="New interview"
          title={<>Configure your <span className="text-accent">interview</span></>}
          subtitle="Customize your practice session or upload your resume for personalized questions."
          actions={<VoiceStatus status={vapiStatus} />}
        />
      </motion.div>

      {vapiStatus === 'error' && (
        <div role="alert" className="mb-6 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral">
          {vapiError || 'Voice service error. Please refresh the page.'}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0 space-y-6">
          <motion.div {...fadeUp(0.06)}>
            <StepIndicator steps={steps} stepState={stepState} />
          </motion.div>

          {/* Step 1: resume or job role */}
          <motion.section {...fadeUp(0.1)} className="card p-5 sm:p-6" aria-labelledby="step-role-title">
            <StepHeading
              n={1}
              state={stepState(0)}
              id="step-role-title"
              title="Resume or job role"
              description="Upload your resume for questions about your own experience, or select a job role."
            />

            <div className="mt-6">
              <h3 className="eyebrow mb-3">{parsedResume ? 'Your resume' : 'Upload your resume'}</h3>
              {!parsedResume ? (
                <ResumeDropZone
                  uploading={uploadingResume}
                  fileName={resumeFile?.name}
                  onFile={handleResumeUpload}
                />
              ) : (
                <ParsedResumeCard
                  resume={parsedResume}
                  fileName={resumeFile?.name}
                  onRemove={handleRemoveResume}
                  useResumeContext={useResumeContext}
                  onToggleContext={setUseResumeContext}
                />
              )}
            </div>

            {/* OR divider */}
            {!parsedResume && (
              <div className="my-6 flex items-center gap-4" aria-hidden="true">
                <span className="h-px flex-1 bg-line" />
                <span className="eyebrow">Or</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            )}

            {/* Job role selection - only if no resume OR resume not using context */}
            {(!parsedResume || !useResumeContext) && (
              <div className={parsedResume ? 'mt-6' : ''}>
                <h3 className="eyebrow mb-3">Select job role</h3>
                {loadingRoles ? (
                  <div className="panel flex items-center justify-center gap-3 py-10 text-sm text-subtle">
                    <Spinner />
                    Loading job roles...
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {jobRoles.map((role) => (
                      <JobRoleCard
                        key={role._id}
                        role={role}
                        selected={selectedRole === role._id}
                        onClick={() => setSelectedRole(role._id)}
                        getIconComponent={getIconComponent}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.section>

          {/* Step 2: interviewer */}
          <motion.section {...fadeUp(0.14)} className="card p-5 sm:p-6" aria-labelledby="step-style-title">
            <StepHeading
              n={2}
              state={stepState(1)}
              id="step-style-title"
              title="AI interviewer style"
              description="Each interviewer asks different questions and pushes in a different way."
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {interviewerStyles.map((style) => (
                <PersonalityCard
                  key={style.id}
                  style={style}
                  selected={selectedStyle === style.id}
                  onClick={() => setSelectedStyle(style.id)}
                />
              ))}
            </div>
          </motion.section>

          {/* Step 3: difficulty */}
          <motion.section {...fadeUp(0.18)} className="card p-5 sm:p-6" aria-labelledby="step-difficulty-title">
            <StepHeading
              n={3}
              state={stepState(2)}
              id="step-difficulty-title"
              title="Difficulty level"
              description="How demanding the questions and follow-ups should be."
            />
            <div className="mt-6">
              <DifficultySelector
                selected={selectedDifficulty}
                onChange={setSelectedDifficulty}
              />
            </div>
          </motion.section>
        </div>

        {/* Step 4: summary + start */}
        <motion.aside {...fadeUp(0.22)} className="xl:sticky xl:top-8" aria-labelledby="session-preview-title">
          <SessionPreview
            summary={canBegin ? sessionSummary : null}
            roleLabel={usingResume ? (parsedResume.detectedJobRole || 'Your Profile') : (selectedRoleObj?.name || null)}
            roleIcon={usingResume
              ? <DocumentTextIcon className="h-5 w-5" />
              : selectedRoleObj
                ? getIconComponent(selectedRoleObj.iconName, 'h-5 w-5')
                : <BriefcaseIcon className="h-5 w-5" />}
            roleTone={usingResume ? 'accent' : selectedRoleObj ? toneFromGradient(selectedRoleObj.gradient) : null}
            roleNote={usingResume ? 'Detected from your resume' : null}
            styleName={selectedStyleObj?.name || null}
            difficulty={selectedDifficulty}
            stepState={stepState(3)}
            hint={summaryHint}
            onBegin={handleBeginInterview}
            isStarting={isStartingInterview}
            isVapiReady={vapiStatus === 'ready'}
          />
        </motion.aside>
      </div>
    </AppShell>
  );
};

// ---------------------------------------------------------------------------
// Presentational pieces
// ---------------------------------------------------------------------------

const STEP_MARKER = {
  done: 'border border-accent/40 bg-accent/10 text-accent',
  current: 'bg-accent text-accent-foreground shadow-accent-ring',
  upcoming: 'border border-line-strong text-subtle'
};

// Round step marker: the step number, or a cyan check once the step is done.
const StepMarker = ({ n, state, className = 'h-8 w-8' }) => (
  <span
    className={`relative flex shrink-0 items-center justify-center rounded-full font-display text-xs font-semibold transition-colors duration-300 ${STEP_MARKER[state]} ${className}`}
  >
    {state === 'done' ? (
      <>
        <CheckIcon className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        <span className="sr-only">Step {n} done</span>
      </>
    ) : (
      n
    )}
  </span>
);

// Four numbered circles joined by hairlines; the line turns cyan once the
// step before it is done.
const StepIndicator = ({ steps, stepState }) => (
  <nav aria-label="Setup progress" className="card px-2 py-5 sm:px-6">
    <ol className="grid grid-cols-4">
      {steps.map((step, i) => {
        const state = stepState(i);
        const prevDone = i > 0 && stepState(i - 1) === 'done';
        return (
          <li
            key={step.label}
            className="relative flex min-w-0 flex-col items-center gap-2 px-1 text-center"
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                className={`absolute left-[calc(-50%+26px)] right-[calc(50%+26px)] top-4 h-px transition-colors duration-500 ${
                  prevDone ? 'bg-accent/50' : 'bg-line-strong'
                }`}
              />
            )}
            <StepMarker n={i + 1} state={state} />
            <span
              className={`max-w-full truncate text-xs font-medium sm:text-sm ${
                state === 'upcoming' ? 'text-subtle' : 'text-foreground'
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  </nav>
);

const StepHeading = ({ n, state, id, title, description }) => (
  <div className="flex items-start gap-3.5">
    <StepMarker n={n} state={state} />
    <div className="min-w-0 pt-1">
      <h2 id={id} className="section-title">{title}</h2>
      {description && <p className="mt-1 text-sm leading-relaxed text-subtle">{description}</p>}
    </div>
  </div>
);

const VoiceStatus = ({ status }) => {
  if (status === 'initializing') {
    return (
      <span className="badge-amber" role="status">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber" />
        Initializing voice service...
      </span>
    );
  }
  if (status === 'ready') {
    return (
      <span className="badge-good" role="status">
        <span className="h-1.5 w-1.5 rounded-full bg-good" />
        Voice service ready
      </span>
    );
  }
  if (status === 'error') {
    return (
      <span className="badge-coral" role="status">
        <span className="h-1.5 w-1.5 rounded-full bg-coral" />
        Voice service error
      </span>
    );
  }
  return null;
};

const CheckBadge = ({ className = 'top-3' }) => (
  <span className={`absolute right-3 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground ${className}`}>
    <CheckIcon className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
  </span>
);

// Selectable option: a real <button aria-pressed> with the same cursor
// spotlight as SpotlightCard (ui.jsx), built from spans so it stays valid
// inside a button. Selected = cyan border + tint + ring + check badge.
const OptionButton = ({ selected, onClick, className = '', checkClassName, children }) => {
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const background = useMotionTemplate`radial-gradient(320px circle at ${x}px ${y}px, rgba(62, 207, 142, 0.08), transparent 70%)`;
  const onMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseMove={onMouseMove}
      aria-pressed={selected}
      className={`group card card-hover relative w-full overflow-hidden text-left ${
        selected ? 'border-accent/50 bg-accent/[0.06] ring-1 ring-accent/30 hover:border-accent/60' : ''
      } ${className}`}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      <span className="relative block h-full">{children}</span>
      {selected && <CheckBadge className={checkClassName} />}
    </button>
  );
};

// Resume drop zone: the transparent file input covers the whole area, so
// clicking opens the picker and dropping a file lands on the same input.
// While an upload is running the input is disabled; swallowing the drop then
// stops the browser from opening the dropped file in place of the app.
const ResumeDropZone = ({ uploading, fileName, onFile }) => {
  const [dragging, setDragging] = useState(false);
  const active = dragging || uploading;

  return (
    <div
      className="relative"
      onDragEnter={() => setDragging(true)}
      onDragLeave={() => setDragging(false)}
      onDragOver={(e) => {
        if (uploading) e.preventDefault();
      }}
      onDrop={(e) => {
        setDragging(false);
        if (uploading) e.preventDefault();
      }}
    >
      <input
        id="resume-upload"
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => onFile(e.target.files[0])}
        disabled={uploading}
        aria-describedby="resume-upload-hint"
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:pointer-events-none"
      />
      <div
        className={`flex flex-col items-center rounded-2xl border border-dashed px-6 py-9 text-center transition-colors duration-300 peer-hover:border-accent/40 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background ${
          active ? 'border-accent/60 bg-accent/[0.04]' : 'border-line-strong bg-white/[0.02]'
        } ${uploading ? 'cursor-wait' : ''}`}
      >
        <span
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-300 ${
            active ? 'border-accent/30 bg-accent/10 text-accent' : 'border-line-strong bg-white/[0.03] text-muted'
          }`}
        >
          {uploading ? <Spinner className="h-5 w-5" /> : <DocumentArrowUpIcon className="h-6 w-6" />}
        </span>
        {uploading ? (
          <>
            <span className="font-medium text-foreground">Analyzing resume...</span>
            <span className="mt-1 max-w-full truncate text-sm text-subtle">{fileName}</span>
          </>
        ) : (
          <>
            <label htmlFor="resume-upload" className="font-medium text-foreground">
              Upload resume / CV
            </label>
            <span id="resume-upload-hint" className="mt-1 text-sm text-subtle">
              Drop a file here or click to browse · PDF or DOCX (max 5MB)
            </span>
          </>
        )}
      </div>
    </div>
  );
};

const ParsedResumeCard = ({ resume, fileName, onRemove, useResumeContext, onToggleContext }) => (
  <div className="overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
        <DocumentTextIcon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">{resume.name || 'Resume uploaded'}</p>
        <p className="truncate text-sm text-subtle">{fileName || 'Resume file'}</p>
      </div>
      <span className="badge-good hidden shrink-0 sm:inline-flex">
        <CheckIcon className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
        Parsed
      </span>
      <button
        type="button"
        onClick={onRemove}
        className="btn-icon shrink-0 hover:bg-coral/10 hover:text-coral"
        aria-label="Remove resume"
        title="Remove resume"
      >
        <XMarkIcon className="h-5 w-5" />
      </button>
    </div>

    <div className="space-y-5 p-4">
      {resume.detectedJobRole && (
        <div>
          <p className="eyebrow mb-1.5">Detected job role</p>
          <p className="font-display text-lg font-semibold tracking-[-0.01em] text-foreground">{resume.detectedJobRole}</p>
        </div>
      )}

      {resume.skills?.length > 0 && (
        <div>
          <p className="eyebrow mb-2">Key skills</p>
          <div className="flex flex-wrap gap-1.5">
            {resume.skills.slice(0, 8).map((skill, i) => (
              <span key={i} className="badge-neutral">
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Same checkbox as before, drawn as a switch */}
      <label
        htmlFor="useResumeContext"
        className="flex min-h-[52px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-white/[0.02] px-4 py-3 transition-colors hover:border-line-strong"
      >
        <span className="text-sm font-medium text-foreground">
          Personalize interview questions based on my resume
        </span>
        <span className="relative inline-flex h-6 w-11 shrink-0">
          <input
            type="checkbox"
            id="useResumeContext"
            checked={useResumeContext}
            onChange={(e) => onToggleContext(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-line-strong bg-white/[0.06] transition-colors duration-200 peer-checked:border-accent/60 peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
          />
          <span
            aria-hidden="true"
            className="absolute left-1 top-1 h-4 w-4 rounded-full bg-muted transition-transform duration-200 peer-checked:translate-x-5 peer-checked:bg-accent-foreground"
          />
        </span>
      </label>
    </div>
  </div>
);

// Job role option card
const JobRoleCard = ({ role, selected, onClick, getIconComponent }) => {
  const t = toneClasses(toneFromGradient(role.gradient));
  return (
    <OptionButton selected={selected} onClick={onClick} className="p-4">
      <span className="flex items-start gap-3.5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.soft} ${t.text}`}>
          {getIconComponent(role.iconName, 'h-5 w-5')}
        </span>
        <span className="min-w-0 flex-1 pr-6 pt-0.5">
          <span className="block font-medium leading-snug text-foreground">{role.name}</span>
          {role.description && <span className="mt-1 block text-sm leading-snug text-subtle">{role.description}</span>}
        </span>
      </span>
    </OptionButton>
  );
};

// Interviewer personality option card
const PersonalityCard = ({ style, selected, onClick }) => {
  const persona = personaFor(style.name);
  const t = toneClasses(persona.tone);
  const Icon = persona.icon;
  return (
    <OptionButton selected={selected} onClick={onClick} className="p-4">
      <span className="flex items-start gap-3.5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.soft} ${t.text}`}>
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 pr-6 pt-0.5">
          <span className="block font-medium leading-snug text-foreground">{style.name}</span>
          {persona.role && <span className={`mt-0.5 block text-xs font-medium ${t.text}`}>{persona.role}</span>}
          <span className="mt-2 block text-sm leading-snug text-subtle">{style.description}</span>
        </span>
      </span>
    </OptionButton>
  );
};

const DIFFICULTY_LEVELS = { easy: 1, medium: 2, hard: 3 };

// 1–3 rising bars in the difficulty tone
const LevelBars = ({ difficulty, className = 'h-5 gap-1', barClassName = 'w-1.5' }) => {
  const t = difficultyClasses(difficulty);
  const level = DIFFICULTY_LEVELS[difficulty] || 0;
  return (
    <span className={`flex shrink-0 items-end ${className}`} aria-hidden="true">
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={`rounded-sm ${barClassName} ${n <= level ? t.bar : 'bg-white/10'}`}
          style={{ height: `${30 + n * 23}%` }}
        />
      ))}
    </span>
  );
};

// Difficulty Selector Component
const DifficultySelector = ({ selected, onChange }) => {
  const difficulties = [
    { id: 'easy', label: 'Easy' },
    { id: 'medium', label: 'Medium' },
    { id: 'hard', label: 'Hard' }
  ];

  return (
    <div className="grid grid-cols-3 gap-3" role="group" aria-label="Difficulty level">
      {difficulties.map((difficulty) => (
        <OptionButton
          key={difficulty.id}
          selected={selected === difficulty.id}
          onClick={() => onChange(difficulty.id)}
          className="px-4 py-4 sm:px-5"
          checkClassName="top-3 sm:top-1/2 sm:-translate-y-1/2"
        >
          <span className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <LevelBars difficulty={difficulty.id} />
            <span className="font-medium text-foreground">{difficulty.label}</span>
          </span>
        </OptionButton>
      ))}
    </div>
  );
};

const SummaryRow = ({ label, tileClassName, icon, value, note }) => (
  <li className="flex items-center gap-3 py-3.5">
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tileClassName}`}>{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="eyebrow block">{label}</span>
      {value ? (
        <span className="mt-1 block truncate font-medium text-foreground">{value}</span>
      ) : (
        <span className="mt-1 block text-sm text-subtle">Not selected</span>
      )}
      {note && <span className="block truncate text-xs text-subtle">{note}</span>}
    </span>
  </li>
);

// Session summary + the single start button
const SessionPreview = ({
  summary,
  roleLabel,
  roleIcon,
  roleTone,
  roleNote,
  styleName,
  difficulty,
  stepState,
  hint,
  onBegin,
  isStarting,
  isVapiReady
}) => {
  const role = summary?.role || roleLabel;
  const style = summary?.style || styleName;
  const persona = personaFor(style);
  const PersonaIcon = persona.icon;
  const roleT = toneClasses(roleTone);
  const personaT = toneClasses(persona.tone);
  const difficultyT = difficultyClasses(difficulty);
  const emptyTile = 'border border-dashed border-line-strong text-faint';
  // Not ready yet: draw the disabled button as a neutral slot rather than a faded cyan one.
  const disabledLook = !summary
    ? 'disabled:bg-none disabled:bg-white/[0.04] disabled:text-subtle disabled:opacity-100 disabled:shadow-none disabled:ring-1 disabled:ring-inset disabled:ring-line-strong'
    : isStarting
      ? 'disabled:opacity-80'
      : '';

  return (
    <div className="card-raised p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <StepMarker n={4} state={stepState} />
        <h2 id="session-preview-title" className="section-title">Session preview</h2>
      </div>

      <ul className="mt-3 divide-y divide-line">
        <SummaryRow
          label="Role"
          tileClassName={role ? `${roleT.soft} ${roleT.text}` : emptyTile}
          icon={roleIcon}
          value={role}
          note={role ? roleNote : null}
        />
        <SummaryRow
          label="Interviewer"
          tileClassName={style ? `${personaT.soft} ${personaT.text}` : emptyTile}
          icon={<PersonaIcon className="h-5 w-5" />}
          value={style}
          note={style ? persona.role : null}
        />
        <SummaryRow
          label="Difficulty"
          tileClassName={difficultyT.soft}
          icon={<LevelBars difficulty={difficulty} className="h-4 gap-0.5" barClassName="w-1" />}
          value={summary?.difficulty || difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
        />
      </ul>

      {summary?.description && (
        <p className="mt-1 border-t border-line pt-4 text-sm leading-relaxed text-muted">
          {summary.description}
        </p>
      )}

      <button
        type="button"
        onClick={onBegin}
        disabled={!summary || isStarting || !isVapiReady}
        className={`btn-primary btn-lg mt-6 w-full ${disabledLook}`}
      >
        {isStarting ? (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 animate-spin">
              <circle cx="12" cy="12" r="9" fill="none" strokeWidth="2.5" className="stroke-accent-foreground/25" />
              <path d="M21 12a9 9 0 0 0-9-9" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-accent-foreground" />
            </svg>
            Starting interview...
          </>
        ) : (
          <>
            Begin interview
            <ArrowRightIcon className="h-5 w-5" />
          </>
        )}
      </button>

      {hint && (
        <p className={`mt-3 text-center text-xs leading-relaxed ${summary ? 'text-amber' : 'text-subtle'}`}>{hint}</p>
      )}
    </div>
  );
};

export default InterviewConfig;
