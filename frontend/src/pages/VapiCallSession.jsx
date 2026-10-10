import React, { useState, useEffect, useRef } from 'react';
import { useConfirm } from '../context/DialogProvider';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  PhoneXMarkIcon,
  MicrophoneIcon,
  ChatBubbleLeftRightIcon,
  ClockIcon,
  ChevronLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  UserIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import vapiService from '../services/vapiService';
import api from '../services/api';
import { Logo, Spinner } from '../components/ui';
import { personaFor, toneClasses } from '../constants/theme';

const VapiCallSession = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const location = useLocation();
  const chatEndRef = useRef(null);
  
  // ✅ Add flag to prevent duplicate saves
  const isSavingRef = useRef(false);
  const hasSavedRef = useRef(false);
  
  // ✅ Add ref for pending message timeout
  const pendingMessageRef = useRef(null);
  
  const sessionDetails = location.state || {
    personality: 'Strict Technical',
    jobRole: 'Frontend Developer',
    difficulty: 'medium'
  };
  
  const [callStatus, setCallStatus] = useState('connecting');
  const [isMuted, setIsMuted] = useState(false);
  const [transcripts, setTranscripts] = useState([]);
  const [errorMessage, setErrorMessage] = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [showChat, setShowChat] = useState(true);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  useEffect(() => {
    let timer;
    if (callStatus === 'active') {
      timer = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callStatus]);
  
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleCallStart = () => {
    console.log('📞 Vapi call started');
    setCallStatus('active');
  };
  
  const handleCallEnd = () => {
    console.log('🔚 Vapi call ended from event');
    setCallStatus('ended');
  };
  const transcriptBufferRef = useRef({}); // { role: { text, timer } }

const handleMessage = (msg) => {
  if (msg.type !== 'transcript' || !msg.transcript) return;

  const role = msg.role === 'assistant' ? 'assistant' : 'user';
  const newText = msg.transcript;
  const buffer = transcriptBufferRef.current;

  if (buffer[role]?.timer) clearTimeout(buffer[role].timer);

  const currentText = buffer[role]?.text ?? '';
  const bestText = newText.length >= currentText.length ? newText : currentText;

  if (msg.final) {
    // ✅ ONLY commit to transcript on final
    delete transcriptBufferRef.current[role];

    setTranscripts(prev => {
      const last = prev[prev.length - 1];
      // Replace the in-progress preview entry if it exists
      if (last && last.role === role && last.isPreview) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          text: bestText,
          role,
          isFinal: true,
          isPreview: false,
          timestamp: new Date().toLocaleTimeString(),
        };
        return updated;
      }
      // No preview entry yet, just append
      return [
        ...prev,
        { text: bestText, role, isFinal: true, isPreview: false, timestamp: new Date().toLocaleTimeString() },
      ];
    });

    if (role === 'assistant') setTimeout(() => setIsAiSpeaking(false), 800);

  } else {
    // ✅ Non-final: only update the preview entry, never flush
    buffer[role] = {
      text: bestText,
      // Fallback flush after 2s of total silence (edge case: final never arrives)
      timer: setTimeout(() => {
        const stuck = transcriptBufferRef.current[role]?.text;
        if (!stuck) return;
        delete transcriptBufferRef.current[role];
        setTranscripts(prev => {
          const last = prev[prev.length - 1];
          if (last && last.role === role && last.isPreview) {
            const updated = [...prev];
            updated[updated.length - 1] = { ...last, text: stuck, isFinal: true, isPreview: false };
            return updated;
          }
          return [...prev, { text: stuck, role, isFinal: true, isPreview: false, timestamp: new Date().toLocaleTimeString() }];
        });
      }, 2000),
    };

    // Show/update a single preview entry (isPreview flag keeps it identifiable)
    setTranscripts(prev => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && last.isPreview) {
        // Update existing preview in place
        const updated = [...prev];
        updated[updated.length - 1] = { ...last, text: bestText };
        return updated;
      }
      // Create a new preview entry
      return [
        ...prev,
        { text: bestText, role, isFinal: false, isPreview: true, timestamp: new Date().toLocaleTimeString() },
      ];
    });
  }

  if (role === 'assistant') setIsAiSpeaking(true);
  setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
};
  
  const handleStatusUpdate = (status) => {
    console.log('🔄 Status update:', status);
    if (status === 'connected') {
      setCallStatus('active');
    }
  };
  
  const handleError = (error) => {
    console.error('❌ Vapi error:', error);
    setErrorMessage(error.message || 'An error occurred');
    setCallStatus('error');
  };
  
  useEffect(() => {
    const vapi = vapiService.vapi;
    
    if (!vapi) {
      const checkInterval = setInterval(() => {
        if (vapiService.vapi) {
          console.log('Vapi instance found, setting up listeners');
          clearInterval(checkInterval);
          setupEventListeners(vapiService.vapi);
        }
      }, 500);
      
      const timeout = setTimeout(() => {
        clearInterval(checkInterval);
        console.error('Vapi instance never became available');
        setErrorMessage('Failed to initialize voice service');
        setCallStatus('error');
      }, 10000);
      
      return () => {
        clearInterval(checkInterval);
        clearTimeout(timeout);
      };
    }
    
    setupEventListeners(vapi);
    
    return () => {
      // Cleanup pending timeout
      if (pendingMessageRef.current) {
        clearTimeout(pendingMessageRef.current);
      }
      
      // Cleanup event listeners
      if (vapiService.vapi) {
        try {
          vapiService.vapi.off('call-start', handleCallStart);
          vapiService.vapi.off('call-end', handleCallEnd);
          vapiService.vapi.off('message', handleMessage);
          vapiService.vapi.off('status-update', handleStatusUpdate);
          vapiService.vapi.off('error', handleError);
        } catch (e) {
          console.warn('Error cleaning up event listeners:', e);
        }
      }
      
      if (callStatus === 'active') {
        vapiService.stopInterview();
      }
    };
  }, []);
  
  const setupEventListeners = (vapi) => {
    console.log('Setting up Vapi event listeners');
    
    try {
      vapi.on('call-start', handleCallStart);
      vapi.on('call-end', handleCallEnd);
      vapi.on('message', handleMessage);
      vapi.on('status-update', handleStatusUpdate);
      vapi.on('error', handleError);
      console.log('Vapi event listeners configured successfully');
    } catch (error) {
      console.error('Error setting up event listeners:', error);
    }
  };
  
  const handleMuteToggle = () => {
    const newMutedState = vapiService.toggleMute();
    setIsMuted(newMutedState);
  };
  
  const handleEndCall = async () => {
    if (isSavingRef.current || hasSavedRef.current) {
      console.log('Already saving or saved, skipping duplicate call');
      return;
    }
    
    if (await confirm({ title: 'End interview?', message: 'Are you sure you want to end this interview?', confirmText: 'End interview', tone: 'danger' })) {
      isSavingRef.current = true;
      
      let currentCallId = vapiService.getCurrentVapiCallId();
      let fallbackMetadata = null;
      
      const sessionData = sessionStorage.getItem('currentInterviewData');
      if (sessionData) {
        const parsed = JSON.parse(sessionData);
        if (parsed.vapiCallId === currentCallId || 
            (currentCallId && parsed.vapiCallId === currentCallId) ||
            (!currentCallId && parsed.isTemp)) {
          fallbackMetadata = parsed;
        }
      }
      
      if (!fallbackMetadata && currentCallId && !currentCallId.startsWith('temp_')) {
        fallbackMetadata = {
          vapiCallId: currentCallId,
          jobRole: sessionDetails.jobRole,
          personality: sessionDetails.personality,
          difficulty: sessionDetails.difficulty
        };
      }
      
      vapiService.stopInterview();
      setCallStatus('ended');
      
      if (currentCallId) {
        try {
          const response = await api.post('/api/interview/save-vapi-call', { 
            vapiCallId: currentCallId,
            fallbackMetadata: fallbackMetadata
          });
          console.log('✅ Successfully saved call data:', response.data);
          hasSavedRef.current = true;
        } catch (error) {
          console.error('Failed to save call data:', error);
        }
      }
      
      sessionStorage.removeItem('currentInterviewData');
      
      setTimeout(() => {
        navigate('/history');
      }, 2000);
    }
  };
  
  const handleGoBack = async () => {
    if (callStatus === 'active') {
      if (await confirm({ title: 'Leave interview?', message: 'Ending this interview will save your progress. Continue?', confirmText: 'End & leave', tone: 'danger' })) {
        vapiService.stopInterview();
        navigate('/history');
      }
    } else {
      navigate('/interview-config');
    }
  };

  const persona = personaFor(sessionDetails.personality);
  const tone = toneClasses(persona.tone);
  const PersonaIcon = persona.icon;

  const getStatusDisplay = () => {
    switch (callStatus) {
      case 'connecting':
        return { text: 'Connecting…', badge: 'badge-amber', dot: 'animate-pulse bg-amber' };
      case 'active':
        return { text: 'Live', badge: 'badge-coral', dot: 'animate-pulse bg-coral' };
      case 'ended':
        return { text: 'Completed', badge: 'badge-good', dot: 'bg-good' };
      case 'error':
        return { text: 'Error', badge: 'badge-coral', dot: 'bg-coral' };
      default:
        return { text: 'Unknown', badge: 'badge-neutral', dot: 'bg-subtle' };
    }
  };

  const status = getStatusDisplay();

  // Display-only flags for the stage
  const isLive = callStatus === 'active';
  const aiTalking = isLive && isAiSpeaking;
  const chatVisible = showChat && isLive;

  let stageTitle = '';
  let stageBody = '';
  if (callStatus === 'connecting') {
    stageTitle = 'Connecting to AI interviewer...';
    stageBody = 'Speak naturally. The AI will listen and respond.';
  } else if (isLive) {
    stageTitle = 'Interview in progress';
    stageBody = aiTalking
      ? 'The AI interviewer is speaking. You can respond naturally.'
      : isMuted
        ? 'Your microphone is muted. Unmute when you are ready to answer.'
        : 'Speak naturally. Your responses will appear in the live transcript.';
  } else if (callStatus === 'ended') {
    stageTitle = 'Interview complete';
    stageBody = 'Redirecting to history...';
  } else if (callStatus === 'error') {
    stageTitle = 'Connection error';
  }

  const liveLabel = aiTalking ? 'Interviewer is speaking…' : isMuted ? 'Microphone muted' : 'Listening…';

  // On phones the stage shrinks while the transcript is open so both fit on screen.
  // On desktop the orb also scales with viewport height so short screens still fit.
  const orbBox = chatVisible
    ? 'h-24 w-24 sm:h-36 sm:w-36 lg:h-[min(11rem,20vh)] lg:w-[min(11rem,20vh)]'
    : 'h-36 w-36 lg:h-[min(11rem,20vh)] lg:w-[min(11rem,20vh)]';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="page-glow" />

      {/* Top bar */}
      <header className="relative z-10 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-background/80 px-2 backdrop-blur-xl sm:gap-3 sm:px-5">
        <button
          type="button"
          onClick={handleGoBack}
          className="btn-icon"
          aria-label={isLive ? 'Leave interview' : 'Back to interview setup'}
          title={isLive ? 'Leave interview' : 'Back'}
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <Logo compact className="hidden sm:inline-flex lg:hidden" />
        <Logo className="hidden lg:inline-flex" />
        <span className="hidden h-6 w-px shrink-0 bg-line-strong sm:block" aria-hidden="true" />

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={`${tone.badge} hidden shrink-0 md:inline-flex`}>
            <PersonaIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {sessionDetails.personality}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-sans text-sm font-semibold text-foreground">
              {sessionDetails.jobRole} Interview
            </h1>
            <p className="truncate text-xs text-subtle">
              <span className="md:hidden">{sessionDetails.personality} · </span>
              <span className="capitalize">{sessionDetails.difficulty}</span>
              <span className="hidden md:inline"> difficulty</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 pr-1 sm:gap-3 sm:pr-0">
          <span className={status.badge}>
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
            {status.text}
          </span>
          <span
            className="flex items-center gap-1.5 font-mono text-sm tabular-nums text-foreground"
            aria-label={`Call duration ${formatTime(callDuration)}`}
          >
            <ClockIcon className="hidden h-4 w-4 text-subtle sm:block" aria-hidden="true" />
            {formatTime(callDuration)}
          </span>
        </div>
      </header>

      {/* Stage + transcript */}
      <main className="custom-scrollbar relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 sm:gap-5 sm:p-5 lg:flex-row lg:gap-6 lg:overflow-hidden lg:p-6">
        <section
          aria-label="Interview call"
          className={`card-raised relative flex flex-col overflow-hidden rounded-3xl ${
            chatVisible ? 'shrink-0 lg:min-h-0 lg:flex-1' : 'w-full flex-1 lg:mx-auto lg:max-w-3xl'
          }`}
        >
          <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0" style={GRID_MASK} />

          <div className="custom-scrollbar relative flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-8 sm:py-10 lg:py-[min(2.5rem,3vh)]">
            <div className="my-auto flex flex-col items-center text-center">
              {/* Interviewer orb */}
              <div className={`relative grid shrink-0 place-items-center ${orbBox}`}>
                {aiTalking && (
                  <>
                    <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/20" />
                    <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/20 [animation-delay:0.9s]" />
                  </>
                )}
                {callStatus === 'connecting' && (
                  <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute left-[8%] top-[8%] h-[84%] w-[84%] animate-spin">
                    <circle cx="50" cy="50" r="49" fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" className="stroke-accent/15" />
                    <circle
                      cx="50"
                      cy="50"
                      r="49"
                      fill="none"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="70 238"
                      vectorEffect="non-scaling-stroke"
                      className="stroke-accent"
                    />
                  </svg>
                )}
                {isLive && (
                  <span aria-hidden="true" className="absolute inset-[9%] rounded-full border border-accent/20" />
                )}

                {callStatus === 'ended' ? (
                  <span className="relative grid h-[62%] w-[62%] place-items-center rounded-full bg-good/10 text-good ring-1 ring-inset ring-good/30">
                    <CheckCircleIcon className="h-[45%] w-[45%]" />
                  </span>
                ) : callStatus === 'error' ? (
                  <span className="relative grid h-[62%] w-[62%] place-items-center rounded-full bg-coral/10 text-coral ring-1 ring-inset ring-coral/30">
                    <ExclamationTriangleIcon className="h-[45%] w-[45%]" />
                  </span>
                ) : (
                  <span
                    className={`relative grid h-[62%] w-[62%] place-items-center rounded-full bg-gradient-to-br from-[#5fe0a8] to-[#1f9e6b] transition-opacity duration-300 ${
                      isLive ? 'shadow-glow' : 'opacity-60'
                    }`}
                  >
                    {isLive && isMuted ? (
                      <MicOffIcon className="h-[40%] w-[40%] text-accent-foreground" />
                    ) : (
                      <MicrophoneIcon className="h-[40%] w-[40%] text-accent-foreground" />
                    )}
                  </span>
                )}
              </div>

              {/* Interviewer */}
              <div className={`mt-5 items-center gap-2.5 sm:mt-7 lg:mt-[min(1.75rem,3vh)] ${chatVisible ? 'hidden sm:flex' : 'flex'}`}>
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone.soft} ${tone.text}`}>
                  <PersonaIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 text-left">
                  <h2 className="truncate font-display text-base font-semibold leading-tight text-foreground sm:text-lg">
                    {sessionDetails.personality} Interviewer
                  </h2>
                  {persona.role && <p className="text-xs text-subtle">{persona.role}</p>}
                </div>
              </div>

              {/* Voice level */}
              {isLive && (
                <div className="mt-5 flex flex-col items-center gap-2 sm:mt-6 lg:mt-[min(1.5rem,2.5vh)]">
                  <div className="flex h-8 items-center gap-1" aria-hidden="true">
                    {VOICE_BARS.map((h, i) => (
                      <span
                        key={i}
                        className={`w-1 origin-center rounded-full transition-colors duration-300 ${
                          aiTalking ? 'animate-voice-bar bg-accent' : 'scale-y-[0.3] bg-accent/25'
                        }`}
                        style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-medium text-subtle">{liveLabel}</p>
                </div>
              )}

              {/* Status */}
              <div
                role="status"
                aria-live="polite"
                className={`mt-5 max-w-md sm:mt-6 lg:mt-[min(1.5rem,2.5vh)] ${chatVisible ? 'sr-only sm:not-sr-only' : ''}`}
              >
                <p className="font-display text-lg font-semibold text-foreground sm:text-xl">{stageTitle}</p>
                {stageBody && <p className="mt-1 text-sm leading-relaxed text-muted">{stageBody}</p>}
              </div>

              {callStatus === 'ended' && <Spinner className="mt-5 h-5 w-5" />}

              {callStatus === 'error' && (
                <div className="mt-5 flex w-full max-w-md flex-col items-center gap-4">
                  <div className="w-full rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral">
                    {errorMessage || 'Failed to connect.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/interview-config')}
                    className="btn-primary"
                  >
                    Return to configuration
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Call controls */}
          {isLive && (
            <div className="relative flex shrink-0 items-start justify-center gap-6 border-t border-line px-5 py-3 sm:gap-8 sm:py-4">
              <ControlButton
                label={isMuted ? 'Unmute' : 'Mute'}
                ariaLabel={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                pressed={isMuted}
                onClick={handleMuteToggle}
                className={
                  isMuted
                    ? 'border border-coral/40 bg-coral/10 text-coral hover:bg-coral/15'
                    : 'border border-line-strong bg-surface-3 text-foreground hover:border-white/20 hover:bg-white/[0.08]'
                }
              >
                {isMuted ? <MicOffIcon className="h-5 w-5" /> : <MicrophoneIcon className="h-5 w-5" />}
              </ControlButton>
              <ControlButton
                label="End"
                ariaLabel="End interview"
                onClick={handleEndCall}
                className="bg-coral text-background hover:bg-coral/90"
              >
                <PhoneXMarkIcon className="h-5 w-5" />
              </ControlButton>
              <ControlButton
                label="Transcript"
                ariaLabel={showChat ? 'Hide transcript' : 'Show transcript'}
                pressed={showChat}
                onClick={() => setShowChat(!showChat)}
                className={
                  showChat
                    ? 'border border-accent/40 bg-accent/10 text-accent hover:bg-accent/15'
                    : 'border border-line-strong bg-surface-3 text-foreground hover:border-white/20 hover:bg-white/[0.08]'
                }
              >
                <ChatBubbleLeftRightIcon className="h-5 w-5" />
              </ControlButton>
            </div>
          )}
        </section>

        {/* Live transcript */}
        {chatVisible && (
          <aside
            aria-label="Live transcript"
            className="card flex min-h-[320px] flex-1 flex-col overflow-hidden lg:min-h-0 lg:w-[400px] lg:flex-none xl:w-[440px]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-2 sm:pl-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <ChatBubbleLeftRightIcon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <h2 className="section-title truncate text-base">Live transcript</h2>
                {isAiSpeaking && (
                  <span className="badge-accent shrink-0">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
                    AI speaking
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowChat(false)}
                className="btn-icon"
                aria-label="Hide transcript"
                title="Hide transcript"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Transcript messages */}
            <div className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {transcripts.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center px-4 py-8 text-center">
                  <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                    <MicrophoneIcon className="h-6 w-6" />
                  </span>
                  <p className="font-medium text-foreground">Transcript will appear here...</p>
                  <p className="mt-1 text-sm text-subtle">Speak naturally and the conversation will appear</p>
                </div>
              )}

              {transcripts.map((item, index) => {
                const isUser = item.role === 'user';
                return (
                  <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <div className="max-w-[88%]">
                      <div className={`mb-1.5 flex items-center gap-1.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                        {isUser ? (
                          <>
                            <span className="text-xs font-medium text-muted">You</span>
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent/10 text-accent">
                              <UserIcon className="h-3 w-3" />
                            </span>
                          </>
                        ) : (
                          <>
                            <span className={`flex h-5 w-5 items-center justify-center rounded-md ${tone.soft} ${tone.text}`}>
                              <PersonaIcon className="h-3 w-3" />
                            </span>
                            <span className="text-xs font-medium text-muted">AI Interviewer</span>
                          </>
                        )}
                      </div>

                      <div
                        className={`px-4 py-2.5 text-sm ${
                          isUser
                            ? `rounded-2xl rounded-tr-md ring-1 ring-inset ${
                                item.isFinal ? 'bg-accent/10 text-foreground ring-accent/25' : 'text-subtle ring-line'
                              }`
                            : `rounded-2xl rounded-tl-md border border-line bg-white/[0.03] ${
                                item.isFinal ? 'text-foreground' : 'text-subtle'
                              }`
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">
                          {item.text}
                          {item.isPreview && (
                            <span
                              className="ml-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-subtle align-middle"
                              aria-hidden="true"
                            />
                          )}
                        </p>
                      </div>

                      <p className={`mt-1 text-[11px] tabular-nums text-faint ${isUser ? 'text-right' : 'text-left'}`}>
                        {item.timestamp}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* AI speaking indicator */}
              {isAiSpeaking && transcripts.length > 0 && transcripts[transcripts.length - 1]?.role === 'assistant' && !transcripts[transcripts.length - 1]?.isFinal && (
                <div className="flex items-center gap-2 text-xs font-medium text-subtle">
                  <span className="flex items-center gap-1" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </span>
                  AI is typing...
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Footer stats */}
            <div className="flex items-center justify-between gap-3 border-t border-line bg-white/[0.02] px-4 py-2.5 text-xs text-subtle sm:px-5">
              <span className="tabular-nums">{transcripts.filter(t => t.role === 'user').length} responses</span>
              <span className="tabular-nums">{transcripts.filter(t => t.role === 'assistant').length} questions</span>
              <span className="flex items-center gap-1.5 font-medium text-coral">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-coral" aria-hidden="true" />
                Live
              </span>
            </div>
          </aside>
        )}
      </main>
    </div>
  );
};

// Centre the dot grid on the orb instead of the top edge
const GRID_MASK = {
  WebkitMaskImage: 'radial-gradient(circle at 50% 40%, black 0%, transparent 55%)',
  maskImage: 'radial-gradient(circle at 50% 40%, black 0%, transparent 55%)',
};

// Relative bar heights (%) for the voice visualiser
const VOICE_BARS = [45, 80, 55, 100, 70, 40, 85, 60, 95, 65, 45, 90, 55, 75, 50, 85, 60, 40];

// Round call-control button with a caption underneath
const ControlButton = ({ label, ariaLabel, pressed, onClick, className, children }) => (
  <div className="flex flex-col items-center gap-1.5">
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      title={ariaLabel}
      className={`grid h-12 w-12 place-items-center rounded-full transition-colors duration-200 active:translate-y-px sm:h-14 sm:w-14 ${className}`}
    >
      {children}
    </button>
    <span className="text-xs font-medium text-subtle" aria-hidden="true">{label}</span>
  </div>
);

// Microphone with a slash, for the muted state
const MicOffIcon = ({ className = 'h-5 w-5' }) => (
  <span className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
    <MicrophoneIcon className="h-full w-full" />
    <span className="absolute left-1/2 top-1/2 h-[1.5px] w-[125%] -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-current" />
  </span>
);

export default VapiCallSession;
