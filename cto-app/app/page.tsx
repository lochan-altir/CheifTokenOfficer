'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { sessionKey } from '@/lib/types';

export default function Home() {
  const router = useRouter();
  const [showCandidateInput, setShowCandidateInput] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleCandidateClick = () => {
    setShowCandidateInput(true);
    setError('');
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const handleJoin = () => {
    const trimmed = code.trim();
    if (!trimmed) {
      triggerShake('Enter a session code first.');
      return;
    }
    const stored = localStorage.getItem(sessionKey(trimmed));
    if (!stored) {
      triggerShake('Session not found. Check your code and try again.');
      return;
    }
    router.push(`/editor/${trimmed.toUpperCase()}`);
  };

  const triggerShake = (msg: string) => {
    setError(msg);
    setShaking(true);
    setTimeout(() => setShaking(false), 500);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F5F4EE', fontFamily: "'DM Sans', 'Inter', system-ui, sans-serif", color: '#1A1A1A' }}>

      {/* Announcement bar */}
      <div style={{ background: '#1B3A2D', padding: '10px 24px', textAlign: 'center', fontSize: '14px', color: 'rgba(255,255,255,0.88)', fontFamily: "'DM Sans', system-ui, sans-serif" }}>
        See how candidates choose AI models, write prompts, and ship real code—not just LeetCode answers.{' '}
        <a href="/hr/setup" style={{ color: '#4CAF82', fontWeight: '600', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
          Create your first assessment →
        </a>
      </div>

      {/* Navigation */}
      <nav style={{
        background: '#FFFFFF', borderBottom: '1px solid #E2E2DA',
        padding: '0 48px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: '64px',
        position: 'sticky', top: 0, zIndex: 50,
        boxShadow: '0 1px 0 rgba(0,0,0,0.04)',
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '40px' }}>
          <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '34px', height: '34px', background: '#1B3A2D', borderRadius: '9px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#4CAF82', fontSize: '17px', fontWeight: '900', lineHeight: 1, fontFamily: "'DM Sans', system-ui, sans-serif" }}>C</span>
            </div>
            <span style={{ fontSize: '17px', fontWeight: '700', color: '#1A1A1A', letterSpacing: '-0.02em' }}>
              Cheif Token Officer
            </span>
          </a>
          <div style={{ display: 'flex', gap: '28px' }}>
            <a
              href="#features"
              style={{ fontSize: '15px', color: '#656560', textDecoration: 'none', fontWeight: '500' }}
            >
              Features
            </a>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={handleCandidateClick}
            style={{
              padding: '9px 20px', background: 'transparent',
              border: '1.5px solid #1B3A2D', borderRadius: '9999px',
              color: '#1B3A2D', fontSize: '14px', fontWeight: '600', cursor: 'pointer',
            }}
          >
            I&apos;m a Candidate
          </button>
          <a
            href="/hr/setup"
            style={{
              padding: '9px 20px', background: '#1B3A2D',
              borderRadius: '9999px', color: '#FFFFFF',
              fontSize: '14px', fontWeight: '600', textDecoration: 'none',
            }}
          >
            I&apos;m Hiring →
          </a>
        </div>
      </nav>

      {/* Candidate modal */}
      {showCandidateInput && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}
          onClick={() => { setShowCandidateInput(false); setCode(''); setError(''); }}
        >
          <div
            style={{
              background: '#FFFFFF', borderRadius: '20px', padding: '36px',
              width: '100%', maxWidth: '440px',
              animation: shaking ? 'shake 0.45s ease' : 'fadeSlideIn 0.2s ease',
              boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '6px', color: '#1A1A1A', letterSpacing: '-0.02em', margin: '0 0 6px' }}>
              Join Assessment
            </h2>
            <p style={{ color: '#656560', fontSize: '14px', marginBottom: '24px', lineHeight: 1.55, margin: '0 0 24px' }}>
              Enter your session code to begin your technical assessment.
            </p>

            <input
              ref={inputRef}
              value={code}
              onChange={e => { setCode(e.target.value.toUpperCase().slice(0, 6)); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              placeholder="A3X9K2"
              maxLength={6}
              style={{
                width: '100%',
                background: '#F5F4EE',
                border: `2px solid ${error ? '#E05A2B' : code.length > 0 ? '#1B3A2D' : '#E2E2DA'}`,
                borderRadius: '12px', padding: '18px 20px',
                color: '#1A1A1A', fontSize: '32px', fontWeight: '700',
                fontFamily: "'JetBrains Mono', monospace",
                letterSpacing: '0.22em', textAlign: 'center',
                outline: 'none', transition: 'border-color 0.15s',
                display: 'block', marginBottom: '10px',
              }}
            />

            {error && (
              <div style={{ color: '#E05A2B', fontSize: '13px', marginBottom: '14px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span>⚠</span> {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <button
                onClick={() => { setShowCandidateInput(false); setCode(''); setError(''); }}
                style={{
                  padding: '11px 18px', background: '#F5F4EE', border: 'none',
                  borderRadius: '10px', color: '#656560', fontSize: '14px',
                  fontWeight: '500', cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleJoin}
                disabled={code.length === 0}
                style={{
                  flex: 1, padding: '11px',
                  background: code.length > 0 ? '#1B3A2D' : '#E2E2DA',
                  border: 'none', borderRadius: '10px',
                  color: code.length > 0 ? '#FFFFFF' : '#9A9A90',
                  fontSize: '14px', fontWeight: '700',
                  cursor: code.length > 0 ? 'pointer' : 'default',
                  transition: 'all 0.15s',
                }}
              >
                Join Assessment →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero */}
      <section style={{ padding: '88px 48px 72px', textAlign: 'center', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          padding: '6px 16px', background: 'rgba(27,58,45,0.08)',
          borderRadius: '9999px', marginBottom: '28px',
          fontSize: '13px', color: '#1B3A2D', fontWeight: '600',
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4CAF82', animation: 'dot-pulse 2s infinite', display: 'inline-block' }} />
          AI-Powered Technical Assessment Platform
        </div>

        <h1 style={{ fontSize: 'clamp(36px, 5.5vw, 56px)', fontWeight: '800', lineHeight: 1.15, letterSpacing: '-0.03em', marginBottom: '20px', color: '#1A1A1A', fontStyle: 'italic' }}>
          &ldquo;Code is cheap, show me the talk.&rdquo;
        </h1>

        <p style={{ fontSize: '20px', color: '#656560', lineHeight: 1.65, maxWidth: '620px', margin: '0 auto 44px' }}>
          An AI-powered hiring platform that evaluates how intelligently engineers use AI to build software.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a
            href="/hr/setup"
            style={{
              padding: '15px 32px', background: '#1B3A2D',
              borderRadius: '9999px', color: '#FFFFFF',
              fontSize: '16px', fontWeight: '700', textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              boxShadow: '0 4px 20px rgba(27,58,45,0.28)',
            }}
          >
            I&apos;m Hiring <span>→</span>
          </a>
          <button
            onClick={handleCandidateClick}
            style={{
              padding: '15px 32px', background: '#FFFFFF',
              border: '2px solid #1B3A2D', borderRadius: '9999px',
              color: '#1B3A2D', fontSize: '16px', fontWeight: '700', cursor: 'pointer',
            }}
          >
            I&apos;m a Candidate
          </button>
        </div>

        {/* Feature chips */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '52px', flexWrap: 'wrap' }}>
          {[
            { icon: '⚡', text: 'Model Judgment' },
            { icon: '📊', text: 'Token Efficiency' },
            { icon: '🎯', text: 'Prompt Quality' },
            { icon: '⏱', text: 'Iteration Speed' },
          ].map(({ icon, text }) => (
            <div
              key={text}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '8px 16px', background: '#FFFFFF',
                border: '1px solid #E2E2DA', borderRadius: '9999px',
                fontSize: '14px', color: '#656560',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
              }}
            >
              <span>{icon}</span> {text}
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section style={{ background: '#FFFFFF', padding: '80px 48px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '56px' }}>
            <h2 style={{ fontSize: '40px', fontWeight: '800', letterSpacing: '-0.03em', color: '#1A1A1A', margin: 0 }}>
              Measure what LeetCode <span style={{ color: '#1B3A2D' }}>can&apos;t</span>
            </h2>
            <p style={{ fontSize: '17px', color: '#656560', lineHeight: 1.6, maxWidth: '560px', margin: '16px auto 0' }}>
              Real tasks, real AI usage, and a full signal on how candidates think—not just whether they finished a puzzle.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {[
              {
                icon: '🤖', stat: 'Models', label: 'Judgment you can review',
                detail: 'See which LLMs candidates pick per task—Haiku for quick edits, Opus for heavy lifts—and whether their choices fit the work.',
              },
              {
                icon: '💬', stat: 'Prompts', label: 'Every turn captured',
                detail: 'Full AI chat history: what they asked, how they refined, and how many iterations it took to reach working code.',
              },
              {
                icon: '📋', stat: 'Score', label: 'AI-generated report',
                detail: 'Submit once and get a structured scorecard—prompt quality, efficiency, iteration, and a hire recommendation for your team.',
              },
            ].map(({ icon, stat, label, detail }) => (
              <div key={stat} style={{ background: '#F5F4EE', borderRadius: '16px', padding: '28px' }}>
                <div style={{
                  width: '40px', height: '40px', background: '#FFFFFF',
                  borderRadius: '10px', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '20px', marginBottom: '16px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                }}>
                  {icon}
                </div>
                <div style={{ fontSize: '52px', fontWeight: '800', color: '#1A1A1A', letterSpacing: '-0.03em', lineHeight: 1, marginBottom: '6px' }}>
                  {stat}
                </div>
                <div style={{ fontSize: '16px', fontWeight: '700', color: '#1A1A1A', marginBottom: '10px' }}>{label}</div>
                <p style={{ fontSize: '14px', color: '#656560', lineHeight: 1.65, margin: 0 }}>{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ padding: '80px 48px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <div style={{
              display: 'inline-block', padding: '4px 14px',
              background: 'rgba(27,58,45,0.08)', borderRadius: '9999px',
              fontSize: '11px', fontWeight: '700', color: '#1B3A2D',
              letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '16px',
            }}>
              FEATURES
            </div>
            <h2 style={{ fontSize: '40px', fontWeight: '800', letterSpacing: '-0.03em', color: '#1A1A1A', margin: 0 }}>
              Built for teams hiring <span style={{ color: '#1B3A2D' }}>AI-native engineers</span>
            </h2>
            <p style={{ fontSize: '17px', color: '#656560', lineHeight: 1.6, maxWidth: '560px', margin: '16px auto 0' }}>
              Configure assessments, share a session link, and review how candidates actually build with AI.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            {[
              { title: 'In-browser coding + AI chat', desc: 'Candidates solve your tasks in a Monaco editor with an integrated assistant. You control which models they can use.' },
              { title: 'Model & prompt analytics', desc: 'Track model picks, prompt quality, token efficiency, and iteration patterns—scored automatically after submission.' },
              { title: 'HR dashboard & scorecards', desc: 'Per-task breakdowns, radar charts, final code, prompt logs, and GPT-powered hire recommendations—visible only to your team.' },
              { title: 'Your tasks, your models', desc: 'Add or remove tasks and levels, set starter code, and choose allowed models—from frontier APIs to open-source options.' },
            ].map(({ title, desc }) => (
              <div
                key={title}
                style={{
                  background: '#FFFFFF', border: '1px solid #E2E2DA',
                  borderRadius: '16px', padding: '28px',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                }}
              >
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4CAF82', marginBottom: '16px' }} />
                <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '8px', color: '#1A1A1A' }}>{title}</h3>
                <p style={{ color: '#656560', fontSize: '14px', lineHeight: 1.65, margin: 0 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid #E2E2DA', padding: '24px 48px', background: '#FFFFFF', textAlign: 'center' }}>
        <p style={{ color: '#9A9A90', fontSize: '13px', margin: 0 }}>
          Cheif Token Officer · Evaluate how engineers use AI to build software
        </p>
      </footer>

      <style>{`
        @keyframes dot-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-8px); }
          30% { transform: translateX(7px); }
          45% { transform: translateX(-6px); }
          60% { transform: translateX(5px); }
          75% { transform: translateX(-3px); }
          90% { transform: translateX(2px); }
        }
      `}</style>
    </div>
  );
}
