// Shared colour language for the black + emerald theme.
// Every class string is written out in full so Tailwind can find it.

import {
  AcademicCapIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  CodeBracketIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';

const ACCENT = {
  solid: 'bg-accent text-accent-foreground',
  soft: 'bg-accent/10',
  text: 'text-accent',
  border: 'border-accent/30',
  badge: 'badge-accent',
  bar: 'bg-accent',
  dot: 'bg-accent',
  stroke: 'stroke-accent',
};

const SKY = {
  solid: 'bg-sky text-background',
  soft: 'bg-sky/10',
  text: 'text-sky',
  border: 'border-sky/30',
  badge: 'badge-sky',
  bar: 'bg-sky',
  dot: 'bg-sky',
  stroke: 'stroke-sky',
};

const GOOD = {
  solid: 'bg-good text-background',
  soft: 'bg-good/10',
  text: 'text-good',
  border: 'border-good/30',
  badge: 'badge-good',
  bar: 'bg-good',
  dot: 'bg-good',
  stroke: 'stroke-good',
};

const CORAL = {
  solid: 'bg-coral text-background',
  soft: 'bg-coral/10',
  text: 'text-coral',
  border: 'border-coral/30',
  badge: 'badge-coral',
  bar: 'bg-coral',
  dot: 'bg-coral',
  stroke: 'stroke-coral',
};

const AMBER = {
  solid: 'bg-amber text-background',
  soft: 'bg-amber/10',
  text: 'text-amber',
  border: 'border-amber/30',
  badge: 'badge-amber',
  bar: 'bg-amber',
  dot: 'bg-amber',
  stroke: 'stroke-amber',
};

const NEUTRAL = {
  solid: 'bg-foreground text-background',
  soft: 'bg-white/[0.05]',
  text: 'text-foreground',
  border: 'border-line-strong',
  badge: 'badge-neutral',
  bar: 'bg-white/40',
  dot: 'bg-subtle',
  stroke: 'stroke-white/40',
};

// Tone keys: accent (emerald brand), sky (blue), good (green), coral (red),
// amber, neutral. Older names are kept as aliases so nothing breaks.
export const TONES = {
  accent: ACCENT,
  sky: SKY,
  good: GOOD,
  coral: CORAL,
  amber: AMBER,
  neutral: NEUTRAL,
  rind: GOOD,
  berry: SKY,
  melon: CORAL,
  lemon: AMBER,
  ink: NEUTRAL,
};

export const toneClasses = (tone) => TONES[tone] || NEUTRAL;

// The four interviewer personalities. `id` matches the ids used by the
// interview config page; `name` matches what the backend stores.
export const PERSONAS = {
  'Strict Technical': {
    id: 'strict-technical',
    name: 'Strict Technical',
    tone: 'sky',
    icon: CodeBracketIcon,
    role: 'The Engineer',
    blurb: 'No small talk. Deep technical questions and follow-ups.',
    sample: 'Walk me through how React decides when to re-render.',
  },
  'Friendly HR': {
    id: 'friendly-hr',
    name: 'Friendly HR',
    tone: 'good',
    icon: ChatBubbleLeftRightIcon,
    role: 'The Mentor',
    blurb: 'Warm and conversational. Culture fit and soft skills.',
    sample: 'Tell me about a time you disagreed with a teammate.',
  },
  'Stress Tester': {
    id: 'stress-tester',
    name: 'Stress Tester',
    tone: 'coral',
    icon: BoltIcon,
    role: 'The Challenger',
    blurb: 'Interrupts, pushes back, and tests how you handle pressure.',
    sample: "That's not an answer. Try again, in thirty seconds.",
  },
  'Theoretical Expert': {
    id: 'theoretical-expert',
    name: 'Theoretical Expert',
    tone: 'amber',
    icon: AcademicCapIcon,
    role: 'The Professor',
    blurb: 'Concepts, algorithms, and academic depth.',
    sample: 'Why is a hash map lookup O(1) on average, but not always?',
  },
};

const FALLBACK_PERSONA = { id: 'unknown', name: 'Interviewer', tone: 'neutral', icon: UserCircleIcon, role: '', blurb: '' };

// Look a persona up by display name or id ("Friendly HR" or "friendly-hr").
export const personaFor = (nameOrId) => {
  if (!nameOrId) return FALLBACK_PERSONA;
  if (PERSONAS[nameOrId]) return PERSONAS[nameOrId];
  const key = String(nameOrId).toLowerCase();
  return (
    Object.values(PERSONAS).find(
      (p) => p.id === key || p.name.toLowerCase() === key || key.includes(p.id.split('-')[0])
    ) || { ...FALLBACK_PERSONA, name: nameOrId }
  );
};

export const personaTone = (nameOrId) => toneClasses(personaFor(nameOrId).tone);

// Scores use the same thresholds as the PDF report: 80+ good, 60+ okay.
export const scoreTone = (score) => {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return 'neutral';
  if (score >= 80) return 'good';
  if (score >= 60) return 'amber';
  return 'coral';
};

export const scoreClasses = (score) => toneClasses(scoreTone(score));

export const DIFFICULTY_TONES = { easy: 'good', medium: 'amber', hard: 'coral' };

export const difficultyClasses = (difficulty) =>
  toneClasses(DIFFICULTY_TONES[String(difficulty || '').toLowerCase()] || 'neutral');

// Job roles store a Tailwind gradient string in the database (chosen in the
// admin panel). Map its first colour onto the palette instead of rendering it.
export const toneFromGradient = (gradient = '') => {
  const from = (String(gradient).match(/from-([a-z]+)-/) || [])[1] || String(gradient);
  if (/(pink|rose|red|fuchsia)/.test(from)) return 'coral';
  if (/(green|emerald|lime|teal)/.test(from)) return 'good';
  if (/(yellow|amber|orange)/.test(from)) return 'amber';
  if (/(cyan|sky)/.test(from)) return 'accent';
  if (/(blue|indigo|purple|violet)/.test(from)) return 'sky';
  return 'neutral';
};

// Gradient values to save when an admin picks a tone, so existing data and
// the backend schema keep working unchanged.
export const GRADIENT_FOR_TONE = {
  accent: 'from-cyan-500 to-sky-500',
  sky: 'from-blue-500 to-cyan-500',
  good: 'from-green-500 to-emerald-500',
  coral: 'from-pink-500 to-rose-500',
  amber: 'from-orange-500 to-amber-500',
  rind: 'from-green-500 to-emerald-500',
  berry: 'from-blue-500 to-cyan-500',
  melon: 'from-pink-500 to-rose-500',
  lemon: 'from-orange-500 to-amber-500',
};

export const STATUS_TONES = {
  completed: 'good',
  active: 'good',
  'in-progress': 'amber',
  evaluating: 'accent',
  pending: 'amber',
  failed: 'coral',
  suspended: 'coral',
  inactive: 'neutral',
};

export const statusClasses = (status) => toneClasses(STATUS_TONES[String(status || '').toLowerCase()] || 'neutral');
