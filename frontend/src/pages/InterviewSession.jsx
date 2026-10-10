import React, { useState, useRef, useEffect, useCallback } from 'react';
import interviewService from '../services/interviewService';
import { motion, AnimatePresence } from 'framer-motion';
import { useConfirm } from '../context/DialogProvider';
import {
  ArrowRightIcon,
  ArrowTrendingUpIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  MicrophoneIcon,
  PaperAirplaneIcon,
  PhoneXMarkIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  TrophyIcon,
  UserCircleIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { EmptyState, Logo, ScoreRing, Spinner, StatCard } from '../components/ui';
import { difficultyClasses, personaFor, personaTone, scoreClasses, scoreTone } from '../constants/theme';

// Voice Recognition Hook
const useVoiceRecognition = () => {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const [supported, setSupported] = useState(true);
  
  // Callback to parent to update final text
  const onResultRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setSupported(false);
      setError('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('🎤 Speech recognition started');
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interimText = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcriptText = result[0].transcript;

        if (result.isFinal) {
          finalText += transcriptText + ' ';
        } else {
          interimText += transcriptText;
        }
      }

      if (finalText && onResultRef.current) {
        onResultRef.current(finalText);
      }
      setInterimTranscript(interimText);
    };

    recognition.onerror = (event) => {
      console.warn('🎤 Speech recognition error:', event.error);
      
      switch (event.error) {
        case 'audio-capture':
          setError('No microphone found. Please check your microphone connection.');
          setIsListening(false);
          break;
        case 'not-allowed':
          setError('Microphone permission denied. Please allow microphone access in your browser settings.');
          setIsListening(false);
          break;
        case 'network':
          console.info('Speech recognition network error.');
          setIsListening(false);
          break;
        case 'no-speech':
          console.log('🎤 No speech detected yet...');
          break;
        default:
          console.error('🎤 Speech recognition error:', event.error);
          setIsListening(false);
      }
    };

    recognition.onend = () => {
      console.log('🎤 Speech recognition ended');
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startListening = useCallback((onResultCallback) => {
    if (!supported || !recognitionRef.current) {
      return;
    }

    onResultRef.current = onResultCallback;

    try {
      setError(null);
      recognitionRef.current.start();
    } catch (err) {
      console.error('Error starting recognition:', err);
      
      if (err.name === 'InvalidStateError') {
        try {
          recognitionRef.current.stop();
          setTimeout(() => {
            recognitionRef.current.start();
          }, 100);
        } catch (restartErr) {
          setError('Failed to start voice recognition. Please try again.');
          setIsListening(false);
        }
      } else {
        setError('Failed to start voice recognition. Please check your microphone and internet connection.');
        setIsListening(false);
      }
    }
  }, [supported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, []);

  const resetTranscript = useCallback(() => {
    setInterimTranscript('');
    setError(null);
  }, []);

  return {
    isListening,
    interimTranscript,
    error,
    supported,
    startListening,
    stopListening,
    resetTranscript
  };
};

// ElevenLabs TTS Hook (calls backend)
const useElevenLabsTTS = () => {
  const [speaking, setSpeaking] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const audioRef = useRef(null);
  const currentAudioUrlRef = useRef(null);

  const base64ToBlob = (base64, mimeType) => {
    try {
      const byteCharacters = atob(base64);
      const byteArrays = [];
      for (let i = 0; i < byteCharacters.length; i += 512) {
        const slice = byteCharacters.slice(i, i + 512);
        const byteNumbers = new Array(slice.length);
        for (let j = 0; j < slice.length; j++) {
          byteNumbers[j] = slice.charCodeAt(j);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
      }
      return new Blob(byteArrays, { type: mimeType });
    } catch (error) {
      console.error('Base64 conversion error:', error);
      return null;
    }
  };

  const speak = useCallback(async (text, personality, isQuestion = true) => {
    if (!audioEnabled || !text) return;
    
    // Don't speak long feedback messages
    if (!isQuestion && text.length > 300) return;
    
    // Don't speak completion messages
    if (text.includes('Interview Complete')) return;
    
    // Clean the text
    const cleanText = text
      .replace(/\*\*/g, '')
      .replace(/[🌟👍💪📊⭐🎉💪🎯📈]/g, '')
      .replace(/Feedback:|Score:|Strengths:|Areas to Improve:|Final Score:|Duration:/g, '')
      .trim();
    
    try {
      setSpeaking(true);
      
      const response = await interviewService.speak(cleanText, personality, isQuestion);
      
      if (response.success && response.audio) {
        // Clean up previous audio URL
        if (currentAudioUrlRef.current) {
          URL.revokeObjectURL(currentAudioUrlRef.current);
        }
        
        const audioBlob = base64ToBlob(response.audio, 'audio/mp3');
        if (!audioBlob) {
          throw new Error('Failed to convert audio');
        }
        
        const audioUrl = URL.createObjectURL(audioBlob);
        currentAudioUrlRef.current = audioUrl;
        
        if (audioRef.current) {
          audioRef.current.pause();
        }
        
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        
        audio.onended = () => {
          setSpeaking(false);
          if (currentAudioUrlRef.current) {
            URL.revokeObjectURL(currentAudioUrlRef.current);
            currentAudioUrlRef.current = null;
          }
        };
        
        audio.onerror = (e) => {
          console.error('Audio playback error:', e);
          setSpeaking(false);
          fallbackSpeak(cleanText, personality);
        };
        
        await audio.play();
        console.log(`ElevenLabs TTS: Speaking with ${personality} voice`);
      } else {
        console.log('ElevenLabs failed, using fallback Web Speech API');
        fallbackSpeak(cleanText, personality);
      }
    } catch (error) {
      console.error('ElevenLabs TTS Error:', error);
      fallbackSpeak(cleanText, personality);
      setSpeaking(false);
    }
  }, [audioEnabled]);

  // Fallback to Web Speech API if ElevenLabs fails
  const fallbackSpeak = useCallback((text, personality) => {
    if (!window.speechSynthesis) return;
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Personality-based voice settings for fallback
    const voiceSettings = {
      'Strict Technical': { rate: 1.05, pitch: 0.85 },
      'Friendly HR': { rate: 0.92, pitch: 1.1 },
      'Stress Tester': { rate: 1.25, pitch: 1.0 },
      'Theoretical Expert': { rate: 0.88, pitch: 0.95 }
    };
    
    const settings = voiceSettings[personality] || voiceSettings['Friendly HR'];
    utterance.rate = settings.rate;
    utterance.pitch = settings.pitch;
    utterance.lang = 'en-US';
    
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const toggleAudio = useCallback(() => {
    if (speaking) {
      stopSpeaking();
    }
    setAudioEnabled(prev => !prev);
  }, [speaking, stopSpeaking]);

  return { 
    speak, 
    stopSpeaking, 
    speaking, 
    audioEnabled, 
    toggleAudio 
  };
};

// ---------------------------------------------------------------------------
// Presentational helpers (display only — no state or side effects)
// ---------------------------------------------------------------------------

const EASE = [0.22, 1, 0.36, 1];

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: EASE },
};

const ERROR_BOX = 'flex items-start gap-3 rounded-xl border border-coral/30 bg-coral/[0.08] px-4 py-3 text-sm text-coral';
const WARNING_BOX = 'flex items-start gap-3 rounded-xl border border-amber/30 bg-amber/[0.08] px-4 py-3 text-sm text-amber';
const CANDIDATE_BUBBLE =
  'whitespace-pre-wrap rounded-2xl rounded-tr-md bg-accent/10 px-4 py-3 text-sm leading-relaxed text-foreground ring-1 ring-inset ring-accent/25';

// Cyan voice bars, same as the landing page call preview. Dimmed and still while idle.
const VoiceBars = ({ active, count = 18, className = '', barClassName = 'bg-accent' }) => (
  <span className={`flex items-center gap-1 ${className}`} aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => {
      const height = 30 + ((i * 37) % 70);
      return (
        <span
          key={i}
          className={`w-1 origin-center rounded-full transition-[height,opacity] duration-300 ${barClassName} ${
            active ? 'animate-voice-bar' : 'opacity-30'
          }`}
          style={{ height: `${active ? height : Math.max(14, height * 0.35)}%`, animationDelay: `${i * 60}ms` }}
        />
      );
    })}
  </span>
);

const ThinkingDots = () => (
  <span className="inline-flex items-center gap-1" aria-hidden="true">
    {[0, 200, 400].map((delay) => (
      <span key={delay} className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" style={{ animationDelay: `${delay}ms` }} />
    ))}
  </span>
);

// Gradient orb from the landing page call card; the halo pulses while the interviewer speaks.
const InterviewerOrb = ({ speaking, className = '' }) => (
  <span className={`relative grid shrink-0 place-items-center ${className}`} aria-hidden="true">
    {speaking && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent/20" />}
    <span className={`absolute inset-[10%] rounded-full border transition-colors duration-300 ${speaking ? 'border-accent/30' : 'border-accent/15'}`} />
    <span className="relative grid h-[62%] w-[62%] place-items-center rounded-full bg-gradient-to-br from-[#5fe0a8] to-[#1f9e6b] shadow-glow">
      <MicrophoneIcon className="h-[40%] w-[40%] text-accent-foreground" />
    </span>
  </span>
);

const QuestionProgress = ({ current, total, complete, progress, className = '' }) => (
  <div
    role="progressbar"
    aria-label="Interview progress"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(progress)}
    className={`flex items-center gap-1.5 ${className}`}
  >
    {Array.from({ length: total }).map((_, i) => {
      const n = i + 1;
      const fill =
        complete || n < current
          ? 'bg-accent/40'
          : n === current
            ? 'bg-accent shadow-[0_0_10px_rgba(62,207,142,0.45)]'
            : 'bg-white/[0.08]';
      return <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${fill}`} />;
    })}
  </div>
);

// The session keeps its transcript as chat messages with **bold** labels.
// These helpers read that text back into structured pieces for display.
const stripEmoji = (value = '') =>
  value.replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+/g, ' ').trim();

const splitList = (value) =>
  value ? value.split(/,\s+(?=[A-Z])/).map((item) => item.trim()).filter(Boolean) : [];

const FEEDBACK_LABELS = ['Feedback', 'Score', 'Strengths', 'Areas to Improve'];

const parseFeedback = (text = '') => {
  const marks = FEEDBACK_LABELS
    .map((label) => ({ label, at: text.indexOf(`**${label}:**`) }))
    .filter((mark) => mark.at >= 0)
    .sort((a, b) => a.at - b.at);
  const sections = {};
  marks.forEach((mark, i) => {
    const start = mark.at + mark.label.length + 5;
    const end = i + 1 < marks.length ? marks[i + 1].at : text.length;
    sections[mark.label] = text
      .slice(start, end)
      .replace(/[\s\p{Extended_Pictographic}️]+$/u, '')
      .trim();
  });
  const scoreMatch = (sections.Score || '').match(/\d+/);
  return {
    feedback: sections.Feedback || '',
    score: scoreMatch ? Number(scoreMatch[0]) : null,
    strengths: splitList(sections.Strengths),
    improvements: splitList(sections['Areas to Improve']),
  };
};

const parseCompletion = (text = '') => {
  const score = text.match(/\*\*Final Score:\*\*\s*(\d+)/);
  const duration = text.match(/\*\*Duration:\*\*\s*([\d:]+)/);
  return {
    finalScore: score ? Number(score[1]) : null,
    duration: duration ? duration[1] : null,
    lines: text.split('\n').filter((line) => !line.includes('**')).map(stripEmoji).filter(Boolean),
  };
};

// Group the flat message list into question → answer → feedback turns.
const groupTurns = (messages) => {
  const turns = [];
  let completion = null;
  messages.forEach((message) => {
    const text = message.text || '';
    const turn = turns[turns.length - 1];
    if (message.isThinking) {
      if (turn) turn.thinking = true;
    } else if (message.role === 'user') {
      if (turn) {
        turn.answer = message;
        turn.error = null;
      }
    } else if (text.includes('**Feedback:**')) {
      if (turn) turn.feedback = message;
    } else if (text.includes('Interview Complete')) {
      completion = message;
    } else if (text.startsWith('Sorry, I encountered an error')) {
      if (turn) turn.error = message;
    } else {
      turns.push({ number: turns.length + 1, question: message, answer: null, feedback: null, error: null, thinking: false });
    }
  });
  return { turns, completion };
};

const FeedbackList = ({ title, items, icon, tone }) => {
  const Icon = icon;
  return (
    <div className="panel p-4">
      <h3 className={`text-xs font-semibold uppercase tracking-[0.1em] ${tone}`}>{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((item, i) => (
          <li key={`${i}-${item}`} className="flex gap-2.5 text-sm leading-relaxed text-foreground/90">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const FeedbackCard = ({ turn, nextComing }) => {
  const { feedback, score, strengths, improvements } = parseFeedback(turn.feedback.text);
  return (
    <motion.section key={turn.number} {...fadeUp} className="card flex min-h-0 flex-col overflow-hidden" aria-live="polite">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-5 py-4">
        <h2 className="section-title text-base">Feedback on question {turn.number}</h2>
        {nextComing && (
          <span className="inline-flex items-center gap-2 text-xs font-medium text-accent">
            <ThinkingDots />
            Next question coming up
          </span>
        )}
      </div>
      <div className="custom-scrollbar min-h-0 space-y-5 overflow-y-auto p-5">
        {(score !== null || feedback) && (
          <div className="flex items-start gap-4">
            {score !== null && <ScoreRing score={score} size={80} stroke={6} label="Score" />}
            {feedback && <p className="min-w-0 flex-1 text-sm leading-relaxed text-muted">{feedback}</p>}
          </div>
        )}
        {(strengths.length > 0 || improvements.length > 0) && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {strengths.length > 0 && <FeedbackList title="Strengths" items={strengths} icon={CheckCircleIcon} tone="text-good" />}
            {improvements.length > 0 && (
              <FeedbackList title="Areas to improve" items={improvements} icon={ArrowTrendingUpIcon} tone="text-amber" />
            )}
          </div>
        )}
      </div>
    </motion.section>
  );
};

const EvaluatingCard = ({ turn }) => (
  <motion.section {...fadeUp} className="card overflow-hidden" aria-live="polite">
    <div className="flex items-center gap-3 border-b border-line px-5 py-4">
      <Spinner className="h-5 w-5" />
      <div className="min-w-0">
        <h2 className="section-title text-base">Analyzing your answer...</h2>
        {turn && <p className="text-xs text-subtle">Question {turn.number}</p>}
      </div>
    </div>
    <div className="space-y-5 p-5">
      {turn?.answer && (
        <div>
          <p className="eyebrow mb-2">Your answer</p>
          <div className={CANDIDATE_BUBBLE}>
            <p className="line-clamp-4">{turn.answer.text}</p>
          </div>
        </div>
      )}
      <div className="flex items-center gap-4" aria-hidden="true">
        <span className="h-20 w-20 shrink-0 animate-pulse rounded-full border-[6px] border-white/[0.06]" />
        <span className="flex-1 space-y-2.5">
          <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-white/[0.08]" />
          <span className="block h-2 w-full animate-pulse rounded-full bg-white/[0.05]" />
          <span className="block h-2 w-4/5 animate-pulse rounded-full bg-white/[0.05]" />
        </span>
      </div>
    </div>
  </motion.section>
);

const CompletionCard = ({ role, completion }) => (
  <motion.section {...fadeUp} className="card-raised overflow-hidden rounded-3xl" aria-labelledby="completion-title">
    <div className="relative overflow-hidden border-b border-line px-6 py-8 sm:px-8 sm:py-10">
      <div aria-hidden="true" className="page-glow" />
      <div className="relative flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-good/25 bg-good/10 text-good">
          <CheckCircleIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="eyebrow truncate">{role}</p>
          <h2 id="completion-title" className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
            Interview complete
          </h2>
        </div>
      </div>
    </div>
    <div className="p-6 sm:p-8">
      {completion && (completion.finalScore !== null || completion.duration) && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {completion.finalScore !== null && (
            <StatCard
              label="Final score"
              value={
                <>
                  {completion.finalScore}
                  <span className="ml-1 text-base font-medium text-subtle">/100</span>
                </>
              }
              icon={TrophyIcon}
              tone={scoreTone(completion.finalScore)}
              valueClassName={scoreClasses(completion.finalScore).text}
            />
          )}
          {completion.duration && (
            <StatCard label="Duration" value={completion.duration} icon={ClockIcon} tone="sky" valueClassName="font-mono tabular-nums" />
          )}
        </div>
      )}
      <div className="max-w-xl space-y-2 leading-relaxed text-muted">
        {completion && completion.lines.length > 0 ? (
          completion.lines.map((line) => <p key={line}>{line}</p>)
        ) : (
          <p>Thank you for participating in this interview practice session.</p>
        )}
      </div>
      <Link to="/" className="btn-primary mt-8 w-full sm:w-auto">
        Back to dashboard
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    </div>
  </motion.section>
);

// Compact strengths / improvements list for earlier turns in the conversation log.
const HistoryList = ({ title, items, icon, tone }) => {
  const Icon = icon;
  return (
    <div>
      <p className={`eyebrow mb-1.5 ${tone}`}>{title}</p>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={`${i}-${item}`} className="flex gap-2 text-sm leading-relaxed text-muted">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const HistoryItem = ({ turn }) => {
  const { feedback, score, strengths, improvements } = turn.feedback
    ? parseFeedback(turn.feedback.text)
    : { feedback: '', score: null, strengths: [], improvements: [] };
  const sc = scoreClasses(score);
  return (
    <li>
      <details className="panel group overflow-hidden">
        <summary className="flex min-h-[44px] cursor-pointer list-none items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02] [&::-webkit-details-marker]:hidden">
          <span className="mt-0.5 shrink-0 font-mono text-xs text-subtle">Q{turn.number}</span>
          <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug text-foreground group-open:line-clamp-none">
            {turn.question.text}
          </span>
          {score !== null && (
            <span className={`shrink-0 rounded-lg px-2 py-0.5 font-mono text-xs ${sc.soft} ${sc.text}`}>{score}%</span>
          )}
          <ChevronDownIcon className="mt-0.5 h-4 w-4 shrink-0 text-subtle transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-line px-4 pb-4 pt-3">
          <div>
            <p className="eyebrow mb-2">Your answer</p>
            <p className={CANDIDATE_BUBBLE}>{turn.answer.text}</p>
          </div>
          {feedback && (
            <div>
              <p className="eyebrow mb-1.5">Feedback</p>
              <p className="text-sm leading-relaxed text-muted">{feedback}</p>
            </div>
          )}
          {strengths.length > 0 && <HistoryList title="Strengths" items={strengths} icon={CheckCircleIcon} tone="text-good" />}
          {improvements.length > 0 && (
            <HistoryList title="Areas to improve" items={improvements} icon={ArrowTrendingUpIcon} tone="text-amber" />
          )}
          {turn.answer.timestamp && <p className="text-xs text-faint">Answered at {turn.answer.timestamp}</p>}
        </div>
      </details>
    </li>
  );
};

const InterviewSession = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const location = useLocation();
  const chatEndRef = useRef(null);
  
  // Check if we're resuming an interview
  const isResuming = !!location.state?.resumeId;
  
  const sessionDetails = location.state || {
    role: 'Frontend Developer',
    style: 'Strict Technical',
    difficulty: 'Medium'
  };

  // Voice recognition hook
  const {
    isListening,
    interimTranscript,
    error: voiceError,
    supported: voiceSupported,
    startListening,
    stopListening,
    resetTranscript
  } = useVoiceRecognition();

  // ElevenLabs TTS hook
  const { 
    speak, 
    stopSpeaking, 
    speaking, 
    audioEnabled, 
    toggleAudio 
  } = useElevenLabsTTS();

  const [interviewId, setInterviewId] = useState(location.state?.resumeId || null);
  const [isLoading, setIsLoading] = useState(!isResuming);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [showChat, setShowChat] = useState(true);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [currentQuestionText, setCurrentQuestionText] = useState("");
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(1);
  const [totalQuestions] = useState(5);
  const [showError, setShowError] = useState(false);
  const [interviewComplete, setInterviewComplete] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [lastSpokenMessage, setLastSpokenMessage] = useState("");
  
  const progress = (currentQuestionNumber / totalQuestions) * 100;

  // Timer for interview duration
  useEffect(() => {
    let timer;
    if (!interviewComplete && currentQuestionNumber > 0 && messages.length > 0) {
      timer = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [interviewComplete, currentQuestionNumber, messages.length]);

  // Auto-speak AI messages (only questions, not feedback)
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'ai' && !lastMessage.isThinking && audioEnabled && !speaking) {
      // Only speak questions, not feedback or completion messages
      const isQuestion = lastMessage.text && 
                        !lastMessage.text.includes('**Feedback:**') &&
                        !lastMessage.text.includes('Score:') &&
                        !lastMessage.text.includes('Interview Complete') &&
                        lastMessage.text.length < 300;
      
      // Don't repeat the same message
      if (isQuestion && lastMessage.text !== lastSpokenMessage) {
        setLastSpokenMessage(lastMessage.text);
        setTimeout(() => {
          speak(lastMessage.text, sessionDetails.style, true);
        }, 500);
      }
    }
  }, [messages, speak, audioEnabled, speaking, sessionDetails.style, lastSpokenMessage]);

  // Automatically start listening for user's voice after AI speaks a question
  useEffect(() => {
    // If the interview is loaded, not currently submitting, not completed, and the AI is NOT speaking
    if (!isLoading && !speaking && !isSubmitting && !interviewComplete) {
      // If we are not already listening, let's start automatically!
      if (!isListening && voiceSupported && !voiceError) {
        const timer = setTimeout(() => {
          startListening((text) => {
            setInputText(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + text);
          });
        }, 1000); // Wait 1 second after AI finishes to start mic
        return () => clearTimeout(timer);
      }
    }
  }, [speaking, isLoading, isSubmitting, interviewComplete, isListening, voiceSupported, voiceError, startListening]);

  useEffect(() => {
    if (voiceError) {
      setShowError(true);
      const timer = setTimeout(() => {
        setShowError(false);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setShowError(false);
    }
  }, [voiceError]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Replay current question
  const replayQuestion = () => {
    if (currentQuestionText && !speaking) {
      stopSpeaking();
      setTimeout(() => {
        speak(currentQuestionText, sessionDetails.style, true);
      }, 100);
    }
  };

  // Load existing interview if resuming
  const loadExistingInterview = async () => {
    if (!isResuming) return;
    
    setIsLoading(true);
    try {
      const response = await interviewService.getInterviewById(location.state.resumeId);
      if (response.success) {
        const interviewData = response.data;
        
        const answeredQuestions = interviewData.questions.filter(q => q.userAnswer).length;
        const currentQIndex = answeredQuestions;
        const currentQ = interviewData.questions[currentQIndex];
        
        setInterviewId(interviewData._id);
        setCurrentQuestionNumber(currentQIndex + 1);
        setCurrentQuestionText(currentQ?.question || "");
        
        const messageHistory = [];
        for (let i = 0; i <= currentQIndex; i++) {
          const q = interviewData.questions[i];
          if (q?.question) {
            messageHistory.push({ 
              role: "ai", 
              text: q.question,
              timestamp: new Date().toLocaleTimeString()
            });
          }
          if (q?.userAnswer) {
            messageHistory.push({ 
              role: "user", 
              text: q.userAnswer,
              timestamp: new Date().toLocaleTimeString()
            });
          }
          if (q?.feedback && q.userAnswer) {
            messageHistory.push({ 
              role: "ai", 
              text: `📊 **Feedback:** ${q.feedback}\n\n⭐ **Score:** ${q.score}/100`,
              timestamp: new Date().toLocaleTimeString()
            });
          }
        }
        
        setMessages(messageHistory);
        
        if (answeredQuestions >= totalQuestions) {
          setInterviewComplete(true);
        }
      }
    } catch (error) {
      console.error('Error loading interview:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Start new interview
  const startNewInterview = async () => {
    setIsLoading(true);
    try {
      const response = await interviewService.startInterview({
        jobRole: sessionDetails.role,
        personality: sessionDetails.style,
        difficulty: sessionDetails.difficulty
      });
      
      if (response.success) {
        setInterviewId(response.interviewId);
        setCurrentQuestionText(response.question);
        setCurrentQuestionNumber(1);
        setMessages([{ 
          role: "ai", 
          text: response.question,
          timestamp: new Date().toLocaleTimeString()
        }]);
      } else {
        const fallbackQuestion = `Welcome to your ${sessionDetails.difficulty} level interview for ${sessionDetails.role}. Tell me about yourself and your experience.`;
        setCurrentQuestionText(fallbackQuestion);
        setCurrentQuestionNumber(1);
        setMessages([{ 
          role: "ai", 
          text: fallbackQuestion,
          timestamp: new Date().toLocaleTimeString()
        }]);
      }
    } catch (error) {
      console.error('Failed to start interview:', error);
      const fallbackQuestion = `Welcome to your interview! Let's begin. Tell me about yourself and your experience with ${sessionDetails.role}.`;
      setCurrentQuestionText(fallbackQuestion);
      setCurrentQuestionNumber(1);
      setMessages([{ 
        role: "ai", 
        text: fallbackQuestion,
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize interview on mount
  useEffect(() => {
    if (isResuming) {
      loadExistingInterview();
    } else {
      startNewInterview();
    }
  }, []);

  // Automatically start listening for user's voice after AI speaks a question
  useEffect(() => {
    // If the interview is loaded, not currently submitting, not completed, and the AI is NOT speaking
    if (!isLoading && !speaking && !isSubmitting && !interviewComplete) {
      // If we are not already listening, let's start automatically!
      if (!isListening && voiceSupported && !voiceError) {
        const timer = setTimeout(() => {
          startListening((text) => {
            setInputText(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + text);
          });
        }, 1000); // Wait 1 second after AI finishes to start mic
        return () => clearTimeout(timer);
      }
    }
  }, [speaking, isLoading, isSubmitting, interviewComplete, voiceSupported, voiceError, startListening]);

  const handleSend = async () => {
    const textToSend = inputText.trim();
    if (!textToSend || interviewComplete || isSubmitting) return;
    
    // Stop recognition if it's running before sending
    if (isListening) {
      stopListening();
    }
    
    setIsSubmitting(true);
    
    // Stop any ongoing speech
    stopSpeaking();
    
    // Add user message
    setMessages(prev => [...prev, { 
      role: "user", 
      text: textToSend,
      timestamp: new Date().toLocaleTimeString()
    }]);
    setInputText("");
    resetTranscript();
    
    // Add thinking indicator
    setMessages(prev => [...prev, { 
      role: "ai", 
      text: "...", 
      isThinking: true,
      timestamp: new Date().toLocaleTimeString()
    }]);
    
    try {
      const isComplete = currentQuestionNumber >= totalQuestions;
      
      const response = await interviewService.submitAnswer({
        interviewId: interviewId,
        currentQuestion: currentQuestionText,
        userAnswer: textToSend,
        questionNumber: currentQuestionNumber,
        isComplete: isComplete
      });
      
      // Remove thinking indicator
      setMessages(prev => prev.filter(msg => !msg.isThinking));
      
      if (response.success) {
        const score = response.evaluation.score;
        let scoreEmoji = '📊';
        if (score >= 80) scoreEmoji = '🌟';
        else if (score >= 60) scoreEmoji = '👍';
        else scoreEmoji = '💪';
        
        setMessages(prev => [...prev, { 
          role: "ai", 
          text: `${scoreEmoji} **Feedback:** ${response.evaluation.feedback}\n\n⭐ **Score:** ${score}/100\n\n💪 **Strengths:** ${response.evaluation.strengths?.join(', ') || 'Good effort'}\n\n🎯 **Areas to Improve:** ${response.evaluation.improvements?.join(', ') || 'Keep practicing'}`,
          timestamp: new Date().toLocaleTimeString()
        }]);
        
        if (response.nextQuestion && !response.isComplete) {
          setTimeout(() => {
            setMessages(prev => [...prev, { 
              role: "ai", 
              text: response.nextQuestion,
              timestamp: new Date().toLocaleTimeString()
            }]);
            setCurrentQuestionText(response.nextQuestion);
            setCurrentQuestionNumber(prev => prev + 1);
          }, 2000);
        } else if (response.isComplete || (!response.nextQuestion && currentQuestionNumber >= totalQuestions)) {
          setInterviewComplete(true);
          
          // Calculate final average score
          const allScores = messages
            .filter(m => m.text && m.text.includes('**Score:**'))
            .map(m => {
              const match = m.text.match(/\*\*Score:\*\*\s*(\d+)/);
              return match ? parseInt(match[1]) : 0;
            });
          const finalAvg = allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;
          
          setTimeout(() => {
            setMessages(prev => [...prev, { 
              role: "ai", 
              text: `🎉 **Interview Complete!** 🎉\n\n📈 **Final Score:** ${finalAvg}/100\n⏱️ **Duration:** ${formatTime(elapsedTime)}\n\nThank you for participating in this interview practice session.\n\nYour responses have been saved. You can now return to the dashboard to view your progress and start new interviews.\n\nKeep practicing to improve your scores! 🚀`,
              timestamp: new Date().toLocaleTimeString()
            }]);
          }, 1000);
        }
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      setMessages(prev => prev.filter(msg => !msg.isThinking));
      setMessages(prev => [...prev, { 
        role: "ai", 
        text: "Sorry, I encountered an error processing your answer. Please try again.",
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isSubmitting && !interviewComplete) {
      e.preventDefault();
      handleSend();
    }
  };

  const toggleVoiceRecognition = () => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      startListening((text) => {
        setInputText(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + text);
      });
    }
  };

  const handleEndInterview = async () => {
    if (await confirm({ title: 'End interview?', message: 'Your progress will be saved.', confirmText: 'End interview', tone: 'danger' })) {
      stopSpeaking();
      navigate('/history');
    }
  };

  // Combined text for display
  const displayText = inputText + (isListening && interimTranscript ? ' ' + interimTranscript : '');

  // Display-only values derived from the session state
  const persona = personaFor(sessionDetails.style);
  const tone = personaTone(sessionDetails.style);
  const PersonaIcon = persona.icon;
  const { turns, completion: completionMessage } = groupTurns(messages);
  const currentTurn = turns[turns.length - 1];
  const answeredTurns = turns.filter((turn) => turn.answer);
  const latestFeedbackTurn = [...turns].reverse().find((turn) => turn.feedback);
  const isEvaluating = isSubmitting || !!currentTurn?.thinking;
  const hasFeedbackSlot = isEvaluating || !!latestFeedbackTurn;
  // The latest answer has no feedback and nothing is pending: the submission did not go through.
  const submitError =
    !isEvaluating && !interviewComplete && currentTurn?.answer && !currentTurn.feedback
      ? currentTurn.error?.text || 'Sorry, I encountered an error processing your answer. Please try again.'
      : null;
  const completion = completionMessage ? parseCompletion(completionMessage.text) : null;
  const trimmedAnswer = displayText.trim();
  const wordCount = trimmedAnswer ? trimmedAnswer.split(/\s+/).length : 0;
  const charCount = trimmedAnswer.length;
  const canSend = !!trimmedAnswer && !interviewComplete && !isSubmitting && !isLoading;
  const micDisabled = !voiceSupported || interviewComplete || isSubmitting || isLoading;

  const interviewerStatus = isLoading ? 'Loading…' : interviewComplete ? 'Complete' : speaking ? 'Speaking…' : 'Active';
  const interviewerBadge = isLoading ? 'badge-neutral' : speaking ? 'badge-accent' : 'badge-good';
  const voiceStatus = speaking
    ? 'Speaking with ElevenLabs…'
    : !audioEnabled
      ? 'Voice is muted'
      : isEvaluating
        ? 'Reviewing your answer…'
        : isListening
          ? 'Listening to your answer…'
          : isLoading
            ? 'Getting ready…'
            : 'Waiting for your answer';
  const timerRunning = !interviewComplete && messages.length > 0;

  const timer = (
    <span
      role="timer"
      aria-label={`Elapsed time ${formatTime(elapsedTime)}`}
      className={`${timerRunning ? 'badge-coral' : 'badge-neutral'} shrink-0 px-2.5 py-1 text-[13px]`}
    >
      {timerRunning ? (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-coral" />
      ) : (
        <ClockIcon className="h-3.5 w-3.5" />
      )}
      <span className="font-mono tabular-nums">{formatTime(elapsedTime)}</span>
    </span>
  );

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="page-glow" />

      {/* Top bar */}
      <header className="relative z-20 shrink-0 border-b border-line bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Logo compact className="xl:hidden" />
          <Logo className="hidden xl:inline-flex" />
          <span className="hidden h-8 w-px shrink-0 bg-line-strong sm:block" aria-hidden="true" />

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-[15px] font-semibold leading-tight text-foreground sm:text-base">
              {sessionDetails.role} interview
            </h1>
            <div className="mt-1 flex items-center gap-1.5 overflow-hidden">
              <span className={`${tone.badge} shrink-0`}>
                <PersonaIcon className="h-3.5 w-3.5" />
                {sessionDetails.style}
              </span>
              <span className={`${difficultyClasses(sessionDetails.difficulty).badge} shrink-0 capitalize`}>
                {sessionDetails.difficulty}
              </span>
              {isResuming && <span className="badge-neutral shrink-0">Resumed</span>}
            </div>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <QuestionProgress
              current={currentQuestionNumber}
              total={totalQuestions}
              complete={interviewComplete}
              progress={progress}
              className="w-36"
            />
            <span className="whitespace-nowrap text-sm text-muted">
              Question <span className="font-medium text-foreground">{currentQuestionNumber}</span> of {totalQuestions}
            </span>
          </div>
          <span className="hidden h-8 w-px shrink-0 bg-line lg:block" aria-hidden="true" />
          <div className="hidden lg:block">{timer}</div>

          <button
            type="button"
            onClick={toggleAudio}
            className={`btn-icon ${audioEnabled ? '' : 'border border-coral/30 bg-coral/10 text-coral hover:bg-coral/15 hover:text-coral'}`}
            aria-label={audioEnabled ? 'Mute voice' : 'Unmute voice'}
            title={audioEnabled ? 'Mute voice' : 'Unmute voice'}
          >
            {audioEnabled ? <SpeakerWaveIcon className="h-5 w-5" /> : <SpeakerXMarkIcon className="h-5 w-5" />}
          </button>
          <button type="button" onClick={handleEndInterview} className="btn-secondary shrink-0 px-3 sm:px-4" aria-label="End interview">
            <PhoneXMarkIcon className="h-[18px] w-[18px] text-coral" />
            <span className="hidden sm:inline">End interview</span>
          </button>
        </div>

        {/* Progress row on small screens */}
        <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 pb-3 sm:px-6 lg:hidden">
          <QuestionProgress
            current={currentQuestionNumber}
            total={totalQuestions}
            complete={interviewComplete}
            progress={progress}
            className="flex-1"
          />
          <span className="whitespace-nowrap text-xs text-muted">
            Question <span className="font-medium text-foreground">{currentQuestionNumber}</span> of {totalQuestions}
          </span>
          {timer}
        </div>
      </header>

      <div className="custom-scrollbar relative min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <div className="mx-auto grid w-full max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:h-full lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-6 lg:px-8 lg:py-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          {/* Conversation log — earlier turns first on small screens, right column on desktop */}
          <aside
            aria-label="Conversation log"
            className={`${answeredTurns.length > 0 ? 'flex' : 'hidden'} min-h-0 flex-col lg:col-start-2 lg:flex ${
              hasFeedbackSlot ? 'lg:row-start-2' : 'lg:row-span-2 lg:row-start-1'
            }`}
          >
            <div className={`card flex min-h-0 flex-col overflow-hidden ${showChat ? 'lg:flex-1' : ''}`}>
              <div className={`flex shrink-0 items-center justify-between gap-3 py-3 pl-5 pr-3 ${showChat ? 'border-b border-line' : ''}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                    <ChatBubbleLeftRightIcon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="section-title text-base leading-tight">Conversation log</h2>
                    <p className="text-xs text-subtle">
                      {answeredTurns.length} of {totalQuestions} answered
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChat(!showChat)}
                  aria-expanded={showChat}
                  aria-controls="conversation-log"
                  className="btn-ghost shrink-0 px-3"
                >
                  {showChat ? 'Hide' : 'Show'}
                  <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${showChat ? 'rotate-180' : ''}`} />
                </button>
              </div>

              <div id="conversation-log" className="custom-scrollbar min-h-0 flex-1 overflow-y-auto">
                {showChat && (
                  <div className="flex flex-col p-3 sm:p-4 lg:min-h-full">
                    {isLoading && messages.length === 0 ? (
                      <div className="flex items-center justify-center gap-3 py-10 text-sm text-subtle lg:flex-1">
                        <Spinner className="h-4 w-4" />
                        Loading your interview...
                      </div>
                    ) : messages.length === 0 ? (
                      <p className="py-10 text-center text-sm text-subtle">
                        {isResuming ? 'Loading your interview...' : 'Click start to begin your interview'}
                      </p>
                    ) : answeredTurns.length === 0 ? (
                      <EmptyState
                        icon={ChatBubbleLeftRightIcon}
                        title="No answers yet"
                        body="Your answers and their feedback will show up here."
                        className="py-10 lg:flex-1 lg:justify-center"
                      />
                    ) : (
                      <ol className="space-y-2">
                        {answeredTurns.map((turn) => (
                          <HistoryItem key={turn.number} turn={turn} />
                        ))}
                      </ol>
                    )}
                  </div>
                )}
                {/* -1px scroll margin: on small screens the page scroll stops just past the log card's bottom border */}
                <div ref={chatEndRef} className="-scroll-mt-px" />
              </div>
            </div>
          </aside>

          {/* Evaluation / latest feedback — after the log on small screens, top of the right column on desktop */}
          {hasFeedbackSlot && (
            <div className="flex min-h-0 flex-col lg:col-start-2 lg:row-start-1 lg:max-h-[56vh]">
              {isEvaluating ? (
                <EvaluatingCard turn={currentTurn} />
              ) : (
                <FeedbackCard
                  turn={latestFeedbackTurn}
                  nextComing={!interviewComplete && latestFeedbackTurn === currentTurn}
                />
              )}
            </div>
          )}

          {/* Stage */}
          <main className="custom-scrollbar flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:-m-1 lg:min-h-0 lg:gap-6 lg:overflow-y-auto lg:p-1">
            {interviewComplete ? (
              <CompletionCard role={sessionDetails.role} completion={completion} />
            ) : (
              <>
                {/* Current question */}
                <motion.section {...fadeUp} className="card-raised shrink-0 overflow-hidden rounded-3xl" aria-labelledby="current-question-label">
                  <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone.soft} ${tone.text}`}>
                      <PersonaIcon className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold leading-tight text-foreground">{persona.name}</p>
                      <p className="truncate text-xs text-subtle">
                        {persona.role ? `${persona.role} · ` : ''}AI interviewer
                      </p>
                    </div>
                    <span className={`${interviewerBadge} shrink-0`}>
                      {isLoading ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-subtle" />
                      ) : (
                        <span className={`h-1.5 w-1.5 rounded-full ${speaking ? 'animate-pulse bg-accent' : 'bg-good'}`} />
                      )}
                      {interviewerStatus}
                    </span>
                  </div>

                  <div className="flex flex-col gap-6 p-5 sm:p-6 md:flex-row md:items-center md:gap-8 md:p-8">
                    <div className="flex items-center gap-4 md:w-44 md:shrink-0 md:flex-col md:gap-5">
                      <InterviewerOrb speaking={speaking} className="h-20 w-20 md:h-32 md:w-32" />
                      <div className="min-w-0 md:flex md:flex-col md:items-center">
                        <VoiceBars active={speaking} className="h-7" />
                        <p className="mt-2 text-xs font-medium text-subtle md:text-center">{voiceStatus}</p>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p id="current-question-label" className="eyebrow mb-3">
                        Question {currentQuestionNumber} of {totalQuestions}
                      </p>
                      {isLoading ? (
                        <div className="flex items-center gap-3">
                          <Spinner className="h-5 w-5" />
                          <p className="font-display text-xl font-semibold leading-snug tracking-[-0.02em] text-subtle sm:text-2xl">
                            Loading your first question...
                          </p>
                        </div>
                      ) : (
                        <motion.p
                          key={currentQuestionText}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, ease: EASE }}
                          className="font-display text-xl font-semibold leading-snug tracking-[-0.02em] text-foreground sm:text-2xl xl:text-[1.7rem] xl:leading-[1.3]"
                        >
                          {currentQuestionText || 'Interview complete!'}
                        </motion.p>
                      )}

                      {currentQuestionText && (
                        <button
                          type="button"
                          onClick={replayQuestion}
                          disabled={speaking}
                          className="btn-secondary mt-6"
                          title="Replay question"
                        >
                          {speaking ? <Spinner className="h-4 w-4" /> : <SpeakerWaveIcon className="h-4 w-4" />}
                          Replay question
                        </button>
                      )}
                    </div>
                  </div>
                </motion.section>

                {/* Answer composer */}
                <motion.section {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.06 }} className="card shrink-0 p-4 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          isVideoOn ? 'border-line-strong bg-surface-3 text-muted' : 'border-coral/30 bg-coral/10 text-coral'
                        }`}
                        aria-hidden="true"
                      >
                        {isVideoOn ? <UserCircleIcon className="h-5 w-5" /> : <VideoCameraSlashIcon className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <label htmlFor="answer-input" className="section-title block text-base leading-tight">
                          Your answer
                        </label>
                        <p className="text-xs text-subtle">{isVideoOn ? 'Camera on' : 'Camera is off'}</p>
                      </div>
                    </div>
                    {isListening && (
                      <span className="badge-coral shrink-0">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-coral" />
                        Listening…
                      </span>
                    )}
                  </div>

                  {submitError && (
                    <div role="alert" className={`${ERROR_BOX} mb-4`}>
                      <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                      <p>{submitError}</p>
                    </div>
                  )}

                  {!voiceSupported && (
                    <div className={`${WARNING_BOX} mb-4`}>
                      <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                      <p>Voice input requires Chrome, Edge (v79+), or Safari (v14.1+) with internet connection.</p>
                    </div>
                  )}

                  <textarea
                    id="answer-input"
                    rows={5}
                    value={displayText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (isListening) {
                        stopListening();
                      }
                    }}
                    onKeyDown={handleKeyDown}
                    disabled={interviewComplete || isSubmitting || isLoading}
                    placeholder={interviewComplete ? 'Interview complete' : (isListening ? 'Listening…' : 'Type or speak your answer…')}
                    className={`input custom-scrollbar min-h-[140px] resize-none text-base leading-relaxed ${
                      isListening ? 'border-coral/50 hover:border-coral/50 focus:border-coral/60 focus:ring-coral/15' : ''
                    }`}
                  />

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleVoiceRecognition}
                      disabled={micDisabled}
                      aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                      title={isListening ? 'Stop voice input' : 'Start voice input'}
                      className={`relative grid h-14 w-14 shrink-0 place-items-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                        isListening
                          ? 'bg-coral text-background'
                          : 'border border-line-strong bg-surface-3 text-foreground hover:border-accent/40 hover:text-accent'
                      }`}
                    >
                      {isListening && <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full bg-coral/40" />}
                      <MicrophoneIcon className="relative h-6 w-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsVideoOn(!isVideoOn)}
                      aria-label={isVideoOn ? 'Turn camera off' : 'Turn camera on'}
                      title={isVideoOn ? 'Turn camera off' : 'Turn camera on'}
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors duration-200 ${
                        isVideoOn
                          ? 'border-line bg-white/[0.03] text-muted hover:border-line-strong hover:text-foreground'
                          : 'border-coral/30 bg-coral/10 text-coral hover:bg-coral/15'
                      }`}
                    >
                      {isVideoOn ? <VideoCameraIcon className="h-5 w-5" /> : <VideoCameraSlashIcon className="h-5 w-5" />}
                    </button>

                    <div className="min-w-0 flex-1 text-xs leading-snug">
                      <p className="font-medium text-muted">
                        {isListening ? 'Listening — tap the mic to stop' : voiceSupported ? 'Tap the mic to answer out loud' : 'Voice input unavailable'}
                      </p>
                      <p className="mt-0.5 tabular-nums text-subtle">
                        {wordCount} {wordCount === 1 ? 'word' : 'words'} · {charCount} {charCount === 1 ? 'character' : 'characters'}
                      </p>
                    </div>

                    <button type="button" onClick={handleSend} disabled={!canSend} className="btn-primary w-full sm:w-auto">
                      {isSubmitting ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <PaperAirplaneIcon className="h-4 w-4" />
                      )}
                      {isSubmitting ? 'Analyzing…' : 'Submit answer'}
                    </button>
                  </div>
                  <p className="mt-4 hidden text-xs text-faint sm:block">
                    Press <kbd className="rounded border border-line bg-white/[0.04] px-1 font-sans text-[11px] text-subtle">Enter</kbd> to submit ·{' '}
                    <kbd className="rounded border border-line bg-white/[0.04] px-1 font-sans text-[11px] text-subtle">Shift</kbd> +{' '}
                    <kbd className="rounded border border-line bg-white/[0.04] px-1 font-sans text-[11px] text-subtle">Enter</kbd> for a new line
                  </p>
                </motion.section>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Voice recognition error toast */}
      <AnimatePresence>
        {showError && voiceError && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="card-raised fixed inset-x-4 top-[7.5rem] z-50 flex items-start gap-3 border-coral/30 p-4 sm:left-auto sm:right-6 sm:w-[25rem] lg:top-20"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-coral/10 text-coral">
              <ExclamationTriangleIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-semibold text-foreground">Voice recognition error</p>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{voiceError}</p>
            </div>
            <button type="button" onClick={() => setShowError(false)} className="btn-icon -mr-2 -mt-2" aria-label="Dismiss voice error">
              <XMarkIcon className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InterviewSession;
