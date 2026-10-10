import React, { useState } from 'react';
import InterviewCharacter3D from '../components/InterviewCharacter3D';
import { useCharacterController } from '../hooks/useCharacterController';

const CharacterTest = () => {
  const [personality, setPersonality] = useState('friendly');
  const [showCharacter, setShowCharacter] = useState(true);
  
  const { characterState, characterController } = useCharacterController(personality);

  const testMessages = {
    friendly: {
      welcome: "Hi! I'm your friendly AI interview coach! Ready to practice? 🌟",
      thinking: "Let me analyze your response... 🤔",
      happy: "Excellent answer! You're doing great! 🎉",
      feedback: "Here's your personalized feedback to help you improve:",
      question: "Ready for the next challenge?",
      encourage: "You've got this! Keep going! 💪"
    },
    professional: {
      welcome: "Good day. I'll be conducting your professional interview.",
      thinking: "Processing your response...",
      happy: "Well-articulated response. Proceed.",
      feedback: "Here's your performance analysis:",
      question: "Next question prepared.",
      encourage: "Maintain this professional standard."
    },
    strict: {
      welcome: "Interview beginning. Time is valuable.",
      thinking: "Analyzing response quality...",
      happy: "Acceptable. Continue.",
      feedback: "Review your performance metrics:",
      question: "Next question. Be concise.",
      encourage: "Focus on precision and clarity."
    }
  };

  const handleSpeak = (type) => {
    characterController.speak(type, testMessages[personality][type]);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Right side content (the other half of the page; the 3D character is fixed on the left half) */}
      <div className="relative ml-[50vw] min-h-screen overflow-hidden px-3 py-8 sm:p-10">
        <div aria-hidden="true" className="page-glow" />
        <div className="relative mx-auto max-w-xl">
          <h1 className="page-title">AI Interview Coach</h1>

          <p className="mb-10 mt-3 text-base leading-relaxed text-muted sm:text-lg">
            Your personal AI interviewer with high-fidelity 3D graphics
          </p>

          {/* Control Panel */}
          <div className="card p-4 sm:p-8">
            <h2 className="section-title mb-6 text-xl">Character Controls</h2>

            {/* Personality Selection */}
            <div className="mb-8">
              <p id="personality-label" className="label mb-3 text-muted">Personality:</p>
              <div role="group" aria-labelledby="personality-label" className="flex flex-wrap gap-2">
                {['friendly', 'professional', 'strict'].map(p => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={personality === p}
                    onClick={() => {
                      setPersonality(p);
                      setTimeout(() => characterController.activate(), 100);
                    }}
                    className={`btn-secondary capitalize ${
                      personality === p ? 'border-accent/50 bg-accent/[0.08] text-accent ring-1 ring-accent/30 hover:border-accent/50 hover:bg-accent/[0.12]' : ''
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Speech Controls */}
            <div className="mb-8">
              <p className="label mb-3 text-muted">Test Messages:</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {['welcome', 'thinking', 'happy', 'feedback', 'question', 'encourage'].map(action => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => handleSpeak(action)}
                    className="btn-secondary font-medium capitalize"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>

            {/* Character Status */}
            <div className="panel mb-5 p-4 text-sm">
              <h3 className="eyebrow mb-3">Status:</h3>
              <p className="text-muted">
                Emotion: <span className="font-medium capitalize text-foreground">{characterState.emotion}</span>
              </p>
              <p className="mt-1 text-muted">
                Talking: <span className="font-medium text-foreground">{characterState.isTalking ? '🗣️ Yes' : '🔇 No'}</span>
              </p>
            </div>

            {/* Current Message */}
            {characterState.message && (
              <div className="rounded-xl border border-l-[3px] border-accent/25 border-l-accent bg-accent/[0.06] px-4 py-3 text-sm italic leading-relaxed text-foreground/90">
                "{characterState.message}"
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Character takes left half */}
      <InterviewCharacter3D
        isActive={showCharacter}
        emotion={characterState.emotion}
        isTalking={characterState.isTalking}
        message={characterState.message}
        personality={personality}
      />
    </div>
  );
};

export default CharacterTest;