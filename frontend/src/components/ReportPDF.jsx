import React from 'react';
import {
  BriefcaseIcon,
  CalendarIcon,
  ClockIcon,
  TrophyIcon,
  ShieldCheckIcon,
  CheckCircleIcon,
  ArrowTrendingUpIcon,
  ArrowUpRightIcon
} from '@heroicons/react/24/outline';

// Print palette: a light document with navy type and darker, print-safe
// versions of the app's accent colours (hex is fine in this standalone file).
const C = {
  navy: '#18181b',
  text: '#1e293b',
  body: '#334155',
  muted: '#64748b',
  faint: '#94a3b8',
  rule: '#e2e8f0',
  ruleStrong: '#cbd5e1',
  wash: '#f8fafc',
  track: '#eef2f7',
  cyan: '#059669',
  cyanSoft: '#ecfeff',
  cyanLine: '#a5f3fc',
  good: '#059669',
  goodSoft: '#ecfdf5',
  goodLine: '#a7f3d0',
  amber: '#b45309',
  amberSoft: '#fffbeb',
  amberLine: '#fde68a',
  coral: '#dc2626',
  coralSoft: '#fef2f2',
  blue: '#2563eb',
  blueSoft: '#eff6ff',
  brandCyan: '#3ecf8e',
};

const DISPLAY_FONT = '"Sora", ui-sans-serif, system-ui, sans-serif';
const BODY_FONT = '"Inter", ui-sans-serif, system-ui, sans-serif';

// The print window copies the app's stylesheets, which give <body> the dark
// app background and set `color-scheme: dark` on <html> (that one paints the
// page margins dark). Keep the printed page white.
const PRINT_RESET = '@media print { html, body { background: #ffffff !important; color: #18181b !important; color-scheme: light !important; } }';

const ReportPDF = React.forwardRef(({ interview, overallScore, communicationScore, technicalScore, confidenceLevel, summary, strengths, improvements, questions }, ref) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} min ${secs} sec`;
  };

  // Same thresholds as before: 80+ good, 60+ okay.
  const getScoreColor = (score) => {
    if (score >= 80) return { main: C.good, soft: C.goodSoft };
    if (score >= 60) return { main: C.amber, soft: C.amberSoft };
    return { main: C.coral, soft: C.coralSoft };
  };

  const getPersonalityColor = (personality) => {
    switch(personality) {
      case 'Strict Technical': return C.blue;
      case 'Friendly HR': return C.good;
      case 'Stress Tester': return C.coral;
      case 'Theoretical Expert': return C.amber;
      default: return C.cyan;
    }
  };

  const personalityColor = getPersonalityColor(interview?.personality);
  const overallColor = getScoreColor(overallScore);

  // Separate page break style for PDF printing. No `break-before: avoid` here:
  // chained on every block it made Chrome push everything after the title to
  // page 2 when a report has no summary.
  const pageBreakStyle = {
    pageBreakInside: 'avoid',
    breakInside: 'avoid'
  };

  const metricCard = {
    backgroundColor: C.wash,
    padding: '14px 16px',
    borderRadius: '10px',
    border: `1px solid ${C.rule}`,
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px'
  };
  const metricIcon = { width: '18px', height: '18px', flexShrink: 0, marginTop: '1px', color: C.cyan };
  const metricLabel = { fontSize: '10px', color: C.muted, margin: 0, textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 };
  const metricValue = { fontSize: '13px', fontWeight: 600, margin: '4px 0 0 0', color: C.navy, lineHeight: 1.35 };

  const sectionHeading = {
    fontFamily: DISPLAY_FONT,
    fontSize: '15px',
    fontWeight: 600,
    color: C.navy,
    margin: 0,
    borderLeft: `3px solid ${C.cyan}`,
    paddingLeft: '10px',
    letterSpacing: '-0.01em'
  };

  const scoreCard = {
    backgroundColor: 'white',
    padding: '18px 20px',
    borderRadius: '10px',
    border: `1px solid ${C.rule}`
  };

  const label = { fontSize: '10px', fontWeight: 600, margin: '0 0 6px 0', textTransform: 'uppercase', letterSpacing: '0.1em' };

  return (
    <div ref={ref} className="pdf-report" style={{
      fontFamily: BODY_FONT,
      maxWidth: '1000px',
      margin: '0 auto',
      padding: '40px',
      backgroundColor: 'white',
      color: C.navy
    }}>
      <style>{PRINT_RESET}</style>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '28px', borderBottom: `1px solid ${C.rule}`, paddingBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill={C.navy} />
            <g fill={C.brandCyan}>
              <rect x="7" y="13" width="3" height="6" rx="1.5" />
              <rect x="12.5" y="9.5" width="3" height="13" rx="1.5" />
              <rect x="18" y="7" width="3" height="18" rx="1.5" />
              <rect x="23.5" y="11.5" width="3" height="9" rx="1.5" />
            </g>
          </svg>
          <h1 style={{ fontFamily: DISPLAY_FONT, fontSize: '20px', fontWeight: 600, margin: 0, color: C.navy, letterSpacing: '-0.01em' }}>
            AI Interview <span style={{ color: C.cyan }}>Pro</span>
          </h1>
        </div>
        <h2 style={{ fontSize: '11px', margin: '0', color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.14em' }}>
          Interview Performance Report
        </h2>
      </div>

      {/* Interview Title */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ fontFamily: DISPLAY_FONT, fontSize: '22px', fontWeight: 600, margin: '0', color: C.navy, letterSpacing: '-0.02em' }}>
          <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: personalityColor, marginRight: '10px', verticalAlign: 'middle' }} />
          {interview?.personality || 'Friendly HR'} Interviewer
        </h3>
        <p style={{ fontSize: '13px', color: C.muted, margin: '6px 0 0 0' }}>
          {interview?.jobRole || 'Frontend Developer'} • {interview?.difficulty || 'medium'} difficulty
        </p>
      </div>

      {/* Score + metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: '20px', alignItems: 'stretch', marginBottom: '20px', ...pageBreakStyle }}>
        {/* Score Section */}
        <div style={{ textAlign: 'center', border: `1px solid ${C.rule}`, borderRadius: '10px', padding: '16px 10px' }}>
          <div style={{ position: 'relative', width: '128px', height: '128px', margin: '0 auto' }}>
            <svg width="128" height="128" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="60" fill="none" stroke={C.track} strokeWidth="10" />
              <circle
                cx="70"
                cy="70"
                r="60"
                fill="none"
                stroke={overallColor.main}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 60}
                strokeDashoffset={2 * Math.PI * 60 * (1 - overallScore / 100)}
                transform="rotate(-90 70 70)"
              />
              <text x="70" y="80" textAnchor="middle" fontSize="30" fontWeight="600" fontFamily={DISPLAY_FONT} fill={C.navy}>
                {Math.round(overallScore)}%
              </text>
            </svg>
          </div>
          <p style={{ fontSize: '10px', fontWeight: 600, color: C.muted, margin: '10px 0 0 0', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Overall Score</p>
        </div>

        {/* Metrics Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '12px'
        }}>
          <div style={metricCard}>
            <BriefcaseIcon style={metricIcon} />
            <div>
              <p style={metricLabel}>Job Role</p>
              <p style={metricValue}>{interview?.jobRole || 'Frontend Developer'}</p>
            </div>
          </div>
          <div style={metricCard}>
            <CalendarIcon style={metricIcon} />
            <div>
              <p style={metricLabel}>Date</p>
              <p style={metricValue}>{formatDate(interview?.createdAt)}</p>
            </div>
          </div>
          <div style={metricCard}>
            <ClockIcon style={metricIcon} />
            <div>
              <p style={metricLabel}>Duration</p>
              <p style={metricValue}>{formatDuration(interview?.duration)}</p>
            </div>
          </div>
          <div style={metricCard}>
            <ShieldCheckIcon style={metricIcon} />
            <div>
              <p style={metricLabel}>Confidence</p>
              <p style={metricValue}>{confidenceLevel || 'High'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Communication & Technical Scores - Side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px', ...pageBreakStyle }}>
        <div style={scoreCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: C.navy }}>Communication Score</span>
            <span style={{ fontFamily: DISPLAY_FONT, fontSize: '22px', fontWeight: 600, color: C.cyan }}>{Math.round(communicationScore)}%</span>
          </div>
          <div style={{ backgroundColor: C.track, borderRadius: '10px', height: '8px' }}>
            <div style={{ width: `${communicationScore}%`, backgroundColor: C.cyan, borderRadius: '10px', height: '8px' }} />
          </div>
          <p style={{ fontSize: '11px', color: C.muted, marginTop: '10px', marginBottom: 0 }}>Clarity, articulation, and professionalism</p>
        </div>
        <div style={scoreCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: C.navy }}>Technical Score</span>
            <span style={{ fontFamily: DISPLAY_FONT, fontSize: '22px', fontWeight: 600, color: C.blue }}>{Math.round(technicalScore)}%</span>
          </div>
          <div style={{ backgroundColor: C.track, borderRadius: '10px', height: '8px' }}>
            <div style={{ width: `${technicalScore}%`, backgroundColor: C.blue, borderRadius: '10px', height: '8px' }} />
          </div>
          <p style={{ fontSize: '11px', color: C.muted, marginTop: '10px', marginBottom: 0 }}>Technical knowledge and depth</p>
        </div>
      </div>

      {/* Summary - Separated card */}
      {summary && summary !== 'No summary available' && (
        <div style={{ marginBottom: '32px', ...pageBreakStyle }}>
          <h4 style={{ ...sectionHeading, marginBottom: '12px' }}>
            Interview Summary
          </h4>
          <div style={{ backgroundColor: C.wash, padding: '16px 18px', borderRadius: '10px', border: `1px solid ${C.rule}` }}>
            <p style={{ fontSize: '13px', lineHeight: '1.65', color: C.body, margin: 0 }}>{summary}</p>
          </div>
        </div>
      )}

      {/* Strengths & Improvements - Side by side cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '32px', ...pageBreakStyle }}>
        {strengths && strengths.length > 0 && (
          <div style={{ backgroundColor: C.goodSoft, padding: '18px 20px', borderRadius: '10px', border: `1px solid ${C.goodLine}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <TrophyIcon style={{ width: '18px', height: '18px', color: C.good }} />
              <h4 style={{ fontFamily: DISPLAY_FONT, fontSize: '14px', fontWeight: 600, margin: 0, color: C.navy }}>Top Strengths</h4>
            </div>
            <ul style={{ margin: 0, paddingLeft: '0', listStyle: 'none' }}>
              {strengths.map((strength, idx) => (
                <li key={idx} style={{ fontSize: '12px', lineHeight: '1.5', marginBottom: '8px', color: C.body, display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <CheckCircleIcon style={{ width: '16px', height: '16px', flexShrink: 0, color: C.good }} />
                  <span>{strength}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {improvements && improvements.length > 0 && (
          <div style={{ backgroundColor: C.amberSoft, padding: '18px 20px', borderRadius: '10px', border: `1px solid ${C.amberLine}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <ArrowTrendingUpIcon style={{ width: '18px', height: '18px', color: C.amber }} />
              <h4 style={{ fontFamily: DISPLAY_FONT, fontSize: '14px', fontWeight: 600, margin: 0, color: C.navy }}>Areas for Improvement</h4>
            </div>
            <ul style={{ margin: 0, paddingLeft: '0', listStyle: 'none' }}>
              {improvements.map((improvement, idx) => (
                <li key={idx} style={{ fontSize: '12px', lineHeight: '1.5', marginBottom: '8px', color: C.body, display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <ArrowUpRightIcon style={{ width: '16px', height: '16px', flexShrink: 0, color: C.amber }} />
                  <span>{improvement}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Question Breakdown - Section separated */}
      {questions && questions.length > 0 && (
        <div style={{ marginBottom: '40px', ...pageBreakStyle }}>
          <h4 style={{ ...sectionHeading, marginBottom: '16px' }}>
            Question Breakdown
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {questions.map((q, idx) => (
              <div key={idx} style={{
                border: `1px solid ${C.rule}`,
                borderRadius: '10px',
                overflow: 'hidden',
                breakInside: 'avoid',
                pageBreakInside: 'avoid'
              }}>
                <div style={{
                  backgroundColor: C.wash,
                  padding: '9px 18px',
                  borderBottom: `1px solid ${C.rule}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontFamily: DISPLAY_FONT, fontSize: '12px', fontWeight: 600, color: C.cyan }}>
                    Question {idx + 1}
                  </span>
                  {q.score && q.score > 0 && (
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: getScoreColor(q.score).soft,
                      color: getScoreColor(q.score).main
                    }}>
                      Score: {q.score}%
                    </span>
                  )}
                </div>
                <div style={{ padding: '16px 18px' }}>
                  <p style={{ fontFamily: DISPLAY_FONT, fontSize: '14px', fontWeight: 600, lineHeight: '1.45', margin: '0 0 14px 0', color: C.navy }}>{q.question}</p>

                  {q.userAnswer && q.userAnswer !== 'No answer provided' && (
                    <div style={{ marginBottom: '12px' }}>
                      <p style={{ ...label, color: C.muted }}>Your Answer:</p>
                      <div style={{ backgroundColor: C.wash, padding: '10px 14px', borderRadius: '8px', borderLeft: `3px solid ${C.ruleStrong}` }}>
                        <p style={{ fontSize: '12px', color: C.body, margin: 0, lineHeight: '1.55' }}>{q.userAnswer}</p>
                      </div>
                    </div>
                  )}

                  {q.feedback && q.feedback !== 'No feedback available' && (
                    <div>
                      <p style={{ ...label, color: C.cyan }}>Feedback:</p>
                      <div style={{ backgroundColor: C.cyanSoft, padding: '10px 14px', borderRadius: '8px', borderLeft: `3px solid ${C.cyanLine}` }}>
                        <p style={{ fontSize: '12px', color: C.body, margin: 0, lineHeight: '1.55' }}>{q.feedback}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div style={{
        textAlign: 'center',
        marginTop: '40px',
        paddingTop: '14px',
        borderTop: `1px solid ${C.rule}`,
        fontSize: '10px',
        color: C.faint
      }}>
        <p style={{ margin: 0 }}>Generated by AI Interview Pro • {new Date().toLocaleString()}</p>
      </div>
    </div>
  );
});

ReportPDF.displayName = 'ReportPDF';

export default ReportPDF;
