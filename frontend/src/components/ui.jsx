import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useMotionTemplate, useMotionValue } from 'framer-motion';
import { CheckIcon, DocumentDuplicateIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { scoreTone, toneClasses } from '../constants/theme';

// Shared presentational building blocks: near-black surfaces, hairline
// borders and an emerald accent.

const EASE = [0.22, 1, 0.36, 1];

// Brand mark: emerald tile with a voice waveform.
export const LogoMark = ({ className = 'h-9 w-9' }) => (
  <span
    className={`relative grid shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-[#5fe0a8] to-[#1f9e6b] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${className}`}
  >
    <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" aria-hidden="true">
      <g fill="#03150d">
        <rect x="3" y="9" width="2.6" height="6" rx="1.3" />
        <rect x="8" y="5.5" width="2.6" height="13" rx="1.3" />
        <rect x="13" y="3" width="2.6" height="18" rx="1.3" />
        <rect x="18" y="7.5" width="2.6" height="9" rx="1.3" />
      </g>
    </svg>
  </span>
);

export const Logo = ({ compact = false, className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <LogoMark />
    {!compact && (
      <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-foreground">
        AI Interview <span className="text-accent">Pro</span>
      </span>
    )}
  </span>
);

export const Serif = ({ children, className = '' }) => <span className={`serif ${className}`}>{children}</span>;

export const Eyebrow = ({ index, children, className = '' }) => (
  <p className={`eyebrow ${className}`}>
    {index && <span className="mr-2 text-accent">{index}</span>}
    {children}
  </p>
);

export const PageHeader = ({ eyebrow, index, title, subtitle, actions, className = '' }) => (
  <div className={`mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between ${className}`}>
    <div className="min-w-0">
      {(eyebrow || index) && (
        <Eyebrow index={index} className="mb-4">
          {eyebrow}
        </Eyebrow>
      )}
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
  valueClassName = 'text-foreground',
  className = '',
  children,
}) => {
  const t = toneClasses(tone);
  return (
    <div className={`card p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="eyebrow min-w-0 leading-relaxed">{label}</p>
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.soft} ${t.text}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className={`stat-value mt-3 ${valueClassName}`}>{value}</p>
      {hint && <p className="mt-1 truncate text-sm text-subtle">{hint}</p>}
      {children}
    </div>
  );
};

// Headline numbers as a responsive grid of small cards.
export const StatRow = ({ stats = [], className = '' }) => (
  <dl className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${className}`}>
    {stats.map((stat) => (
      <div key={stat.label} className="card p-5">
        <dt className="eyebrow">{stat.label}</dt>
        <dd className={`stat-value mt-3 ${stat.valueClassName || ''}`}>{stat.value}</dd>
        {stat.note && <dd className="mt-1 truncate text-sm text-subtle">{stat.note}</dd>}
      </div>
    ))}
  </dl>
);

export const EmptyState = ({ icon: Icon, title, body, action, className = '' }) => (
  <div className={`flex flex-col items-center px-6 py-14 text-center ${className}`}>
    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent/10">
      {Icon ? <Icon className="h-6 w-6 text-accent" /> : <LogoMark className="h-8 w-8" />}
    </div>
    <h3 className="section-title">{title}</h3>
    {body && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-subtle">{body}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const Spinner = ({ className = 'h-5 w-5' }) => (
  <span
    role="status"
    aria-label="Loading"
    className={`inline-block shrink-0 animate-spin rounded-full border-2 border-white/15 border-t-accent ${className}`}
  />
);

export const FullPageLoader = ({ label = 'Loading…' }) => (
  <div className="fixed inset-0 flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <Spinner className="h-8 w-8" />
      <p className="eyebrow">{label}</p>
    </div>
  </div>
);

export const Meter = ({ value = 0, tone = 'neutral', className = '' }) => {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className={`meter ${className}`}>
      <div className={`h-full rounded-full ${toneClasses(tone).bar}`} style={{ width: `${pct}%` }} />
    </div>
  );
};

// Circular score indicator. Colour follows the score thresholds unless a tone is given.
export const ScoreRing = ({ score = 0, size = 128, stroke = 8, tone, label, className = '' }) => {
  const value = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const t = toneClasses(tone || scoreTone(score));
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-white/[0.08]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          className={`${t.stroke} transition-[stroke-dashoffset] duration-700`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display font-semibold leading-none tracking-[-0.03em] text-foreground" style={{ fontSize: size * 0.28 }}>
          {value}
        </span>
        {label && <span className="eyebrow mt-1.5">{label}</span>}
      </div>
    </div>
  );
};

// Segmented tabs with a sliding active background (adapted from Watermelon UI's continuous-tabs).
export const ContinuousTabs = ({ tabs = [], value, onChange, layoutId = 'continuous-tabs', ariaLabel, className = '' }) => (
  <LayoutGroup id={layoutId}>
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-line bg-surface-2/70 p-1 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(tab.id)}
            className={`relative inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors duration-200 ${
              active ? 'text-accent' : 'text-muted hover:text-foreground'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`${layoutId}-pill`}
                className="absolute inset-0 rounded-lg bg-accent/[0.12] ring-1 ring-inset ring-accent/30"
                transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.9 }}
              />
            )}
            <span className="relative">{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className={`relative font-mono text-[11px] ${active ? 'text-accent/70' : 'text-faint'}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </LayoutGroup>
);

// Card with a soft accent spotlight that follows the cursor.
export const SpotlightCard = ({ as = 'div', className = '', children, ...rest }) => {
  const Tag = as;
  const x = useMotionValue(-1000);
  const y = useMotionValue(-1000);
  const background = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, rgba(62, 207, 142, 0.08), transparent 70%)`;
  const onMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };
  return (
    <Tag onMouseMove={onMouseMove} className={`card card-hover group relative overflow-hidden ${className}`} {...rest}>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      <div className="relative h-full">{children}</div>
    </Tag>
  );
};

// Copy to clipboard with a short confirmation (adapted from Watermelon UI's copy-confirm).
export const CopyButton = ({ text, label = 'Copy', copiedLabel = 'Copied', className = '' }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? copiedLabel : label}
      className={`btn-secondary btn-sm ${copied ? 'border-accent/40 text-accent' : ''} ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={copied ? 'done' : 'copy'}
          initial={{ opacity: 0, scale: 0.4, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.4, filter: 'blur(4px)' }}
          transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
          className="inline-flex"
        >
          {copied ? <CheckIcon className="h-4 w-4" /> : <DocumentDuplicateIcon className="h-4 w-4" />}
        </motion.span>
      </AnimatePresence>
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
};

// Blur-and-rise entrance when a block scrolls into view.
export const Reveal = ({ children, className = '', delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
    whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    viewport={{ once: true, margin: '0px 0px -60px 0px' }}
    transition={{ duration: 0.7, ease: EASE, delay }}
  >
    {children}
  </motion.div>
);

// Infinite horizontal strip. Two identical halves so translating -50% loops seamlessly.
export const Marquee = ({ items = [], className = '' }) => {
  const row = [...items, ...items];
  return (
    <div className={`marquee-mask overflow-hidden border-y border-line py-6 ${className}`}>
      <p className="sr-only">{items.join(', ')}</p>
      <ul aria-hidden="true" className="animate-marquee flex w-max">
        {row.map((item, i) => (
          <li key={`${item}-${i}`} className="flex items-center gap-8 pr-8 font-display text-lg font-medium text-subtle sm:text-xl">
            <span className="transition-colors duration-300 hover:text-foreground">{item}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-accent/60" />
          </li>
        ))}
      </ul>
    </div>
  );
};

// Accessible modal: overlay + raised panel, closes on Escape or overlay click.
export const Modal = ({ open, onClose, title, description, children, footer, size = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#000000]/75 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EASE }}
            className={`card-raised relative flex max-h-[88vh] w-full ${size} flex-col overflow-hidden`}
          >
            {(title || onClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
                <div className="min-w-0">
                  {title && <h2 className="section-title text-xl">{title}</h2>}
                  {description && <p className="mt-1 text-sm text-subtle">{description}</p>}
                </div>
                {onClose && (
                  <button type="button" onClick={onClose} className="btn-icon -mr-2 -mt-1" aria-label="Close">
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
            <div className="custom-scrollbar flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
