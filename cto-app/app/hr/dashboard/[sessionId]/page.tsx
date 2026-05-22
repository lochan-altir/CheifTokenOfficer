'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Session, AIAnalysis, MODEL_CONFIGS, ModelId, sessionKey } from '@/lib/types';

const DIFFICULTY_CONFIG = {
  big: { label: 'Big' },
  medium: { label: 'Medium' },
  small: { label: 'Small' },
};

const HIRE_BADGE_STYLES: Record<string, { bg: string; color: string }> = {
  'Strong Hire': { bg: '#1B3A2D', color: '#FFFFFF' },
  'Hire': { bg: '#2D5C45', color: '#FFFFFF' },
  'Maybe': { bg: '#F59E0B', color: '#1A1A1A' },
  'No Hire': { bg: '#E05A2B', color: '#FFFFFF' },
};

const PIE_COLORS = ['#1B3A2D', '#4CAF82', '#E05A2B', '#F59E0B'];

function ScoreBar({ label, value, color = '#1B3A2D' }: { label: string; value: number; color?: string }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span style={{ fontSize: '13px', color: '#656560' }}>{label}</span>
        <span style={{ fontSize: '13px', color, fontWeight: '700', fontFamily: "'JetBrains Mono', monospace" }}>{value}</span>
      </div>
      <div style={{ height: '6px', background: '#F5F4EE', borderRadius: '9999px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${value}%`,
          background: color, borderRadius: '9999px',
          transition: 'width 1s ease-out',
        }} />
      </div>
    </div>
  );
}

function CollapsibleSection({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: '10px' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          background: '#F5F4EE', border: '1px solid #E2E2DA',
          borderRadius: '6px', padding: '5px 12px',
          color: '#656560', fontSize: '12px', cursor: 'pointer',
          fontFamily: "'Inter', sans-serif", fontWeight: '500',
        }}
      >
        <span>{open ? '▾' : '▸'}</span> {title}
      </button>
      {open && (
        <div style={{
          marginTop: '8px', background: '#1A1A25',
          border: '1px solid #E2E2DA', borderRadius: '8px',
          padding: '12px', fontFamily: "'JetBrains Mono', monospace",
          fontSize: '12px', color: '#C8C8D8',
          maxHeight: '280px', overflowY: 'auto',
          whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.6,
        }}>
          {children}
        </div>
      )}
    </div>
  );
}

function Sidebar({ sessionId, companyName }: { sessionId: string; companyName: string }) {
  return (
    <div style={{
      width: '220px', background: '#1B3A2D', display: 'flex',
      flexDirection: 'column', flexShrink: 0, position: 'fixed',
      top: 0, left: 0, bottom: 0, overflowY: 'auto',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '9px' }}>
          <div style={{ width: '30px', height: '30px', background: 'rgba(76,175,130,0.2)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#4CAF82', fontSize: '15px', fontWeight: '900' }}>C</span>
          </div>
          <span style={{ fontSize: '14px', fontWeight: '700', color: '#FFFFFF', letterSpacing: '-0.01em' }}>
            chief<span style={{ color: '#4CAF82' }}>token</span>
          </span>
        </a>
        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '28px', height: '28px', background: 'rgba(255,255,255,0.1)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: '12px' }}>🏢</span>
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#FFFFFF', fontWeight: '600' }}>{companyName}</div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)' }}>HR Dashboard</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ padding: '16px 12px', flex: 1 }}>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '700', marginBottom: '8px', padding: '0 8px' }}>
          MENU
        </div>
        {[
          { icon: '⊞', label: 'Dashboard', active: true, href: '#' },
          { icon: '📋', label: 'Session', active: false, href: '#' },
        ].map(({ icon, label, active, href }) => (
          <a
            key={label}
            href={href}
            style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '8px 10px', borderRadius: '8px', marginBottom: '2px',
              background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
              textDecoration: 'none', transition: 'background 0.15s',
            }}
          >
            <span style={{ fontSize: '14px', opacity: active ? 1 : 0.6 }}>{icon}</span>
            <span style={{ fontSize: '13px', color: active ? '#FFFFFF' : 'rgba(255,255,255,0.6)', fontWeight: active ? '600' : '400' }}>{label}</span>
          </a>
        ))}

        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '700', margin: '20px 0 8px', padding: '0 8px' }}>
          WORKSPACE
        </div>
        {[
          { icon: '➕', label: 'New Assessment', href: '/hr/setup' },
          { icon: '🏠', label: 'Back to Home', href: '/' },
        ].map(({ icon, label, href }) => (
          <a
            key={label}
            href={href}
            style={{
              display: 'flex', alignItems: 'center', gap: '10px',
              padding: '8px 10px', borderRadius: '8px', marginBottom: '2px',
              background: 'transparent', textDecoration: 'none',
              transition: 'background 0.15s',
            }}
            onMouseOver={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.07)'; }}
            onMouseOut={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            <span style={{ fontSize: '14px', opacity: 0.6 }}>{icon}</span>
            <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', fontWeight: '400' }}>{label}</span>
          </a>
        ))}
      </div>

      {/* Session code at bottom */}
      <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Session</div>
        <div style={{ fontSize: '18px', fontWeight: '700', fontFamily: "'JetBrains Mono', monospace", color: '#4CAF82', letterSpacing: '0.12em' }}>
          {sessionId}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const params = useParams();
  const sessionId = (params.sessionId as string).toUpperCase();

  const [session, setSession] = useState<Session | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [showRunModal, setShowRunModal] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [runTaskTitle, setRunTaskTitle] = useState('');
  const [runLanguage, setRunLanguage] = useState('');
  const [runMode, setRunMode] = useState<'terminal' | 'html'>('terminal');
  const [runOutput, setRunOutput] = useState<{ output: string; error: string | null } | null>(null);
  const [htmlPreviewUrl, setHtmlPreviewUrl] = useState<string | null>(null);
  const analysisStarted = useRef(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = () => {
    const stored = localStorage.getItem(sessionKey(sessionId)) ?? localStorage.getItem(`session_${sessionId}`);
    if (!stored) { setNotFound(true); return null; }
    return JSON.parse(stored) as Session;
  };

  useEffect(() => {
    const s = load();
    if (s) setSession(s);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    if (!session) return;
    if (session.status === 'submitted') {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    pollRef.current = setInterval(() => {
      const s = load();
      if (s) setSession(s);
    }, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.status]);

  useEffect(() => {
    if (session?.status === 'submitted' && !analysisStarted.current) {
      analysisStarted.current = true;
      if (session.candidateLogs?.length > 0) runAnalysis(session);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.status]);

  useEffect(() => {
    return () => {
      if (htmlPreviewUrl) URL.revokeObjectURL(htmlPreviewUrl);
    };
  }, [htmlPreviewUrl]);

  const runAnalysis = async (s: Session) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logs: s.candidateLogs, tasks: s.tasks }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAnalysis(data.analysis);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const closeRunModal = () => {
    setShowRunModal(false);
    setRunOutput(null);
    setIsRunningCode(false);
    if (htmlPreviewUrl) {
      URL.revokeObjectURL(htmlPreviewUrl);
      setHtmlPreviewUrl(null);
    }
  };

  const getLatestTaskCode = (taskId: string, fallback: string) => {
    const submitted = session?.candidateLogs.find((l) => l.taskId === taskId)?.finalCode;
    const live = session?.candidateLiveState?.[taskId]?.code;
    return submitted || live || fallback;
  };

  const getLatestTaskLanguage = (taskId: string, fallback: string) => {
    const live = session?.candidateLiveState?.[taskId]?.language;
    return (live || fallback || 'javascript').toLowerCase();
  };

  const getLivePromptCount = (taskId: string) => {
    const submitted = session?.candidateLogs.find((l) => l.taskId === taskId)?.prompts.length ?? 0;
    const live = session?.candidateLiveState?.[taskId]?.promptCount ?? 0;
    return Math.max(submitted, live);
  };

  const runTaskCode = async (taskId: string, title: string, fallbackCode: string, fallbackLanguage: string) => {
    const code = getLatestTaskCode(taskId, fallbackCode);
    const language = getLatestTaskLanguage(taskId, fallbackLanguage);
    setRunTaskTitle(title);
    setRunLanguage(language);
    setShowRunModal(true);

    if (!code.trim()) {
      setRunMode('terminal');
      setRunOutput({ output: '', error: 'No candidate code available yet for this task.' });
      return;
    }

    if (language === 'html') {
      setRunMode('html');
      if (htmlPreviewUrl) URL.revokeObjectURL(htmlPreviewUrl);
      const blob = new Blob([code], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      setHtmlPreviewUrl(url);
      setRunOutput(null);
      return;
    }

    setRunMode('terminal');
    setRunOutput(null);
    setIsRunningCode(true);
    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
      });
      setRunOutput(await res.json());
    } catch {
      setRunOutput({ output: '', error: 'Failed to execute candidate code.' });
    } finally {
      setIsRunningCode(false);
    }
  };

  const cardStyle = {
    background: '#FFFFFF', border: '1px solid #E2E2DA',
    borderRadius: '14px', padding: '20px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  };

  const sectionLabel = {
    fontSize: '11px', color: '#9A9A90', textTransform: 'uppercase' as const,
    letterSpacing: '0.1em', fontWeight: '700' as const, marginBottom: '14px',
  };

  const runModal = showRunModal && (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) closeRunModal(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60, padding: '24px' }}
    >
      <div style={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px', width: 'min(980px, 95vw)', height: 'min(82vh, 760px)', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.14)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #E2E2DA' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1A1A1A' }}>Run Candidate Code</div>
            <div style={{ fontSize: '11px', color: '#9A9A90', marginTop: '2px' }}>{runTaskTitle} · {runLanguage.toUpperCase()}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {runMode === 'html' && htmlPreviewUrl && (
              <a
                href={htmlPreviewUrl}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none', fontSize: '12px', color: '#1B3A2D', border: '1px solid #1B3A2D', borderRadius: '6px', padding: '5px 10px', fontWeight: 600 }}
              >
                Open in New Tab ↗
              </a>
            )}
            <button onClick={closeRunModal} style={{ background: 'none', border: 'none', color: '#9A9A90', fontSize: '20px', cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'hidden', padding: '12px' }}>
          {runMode === 'html' ? (
            htmlPreviewUrl ? (
              <iframe title="HTML Preview" src={htmlPreviewUrl} style={{ width: '100%', height: '100%', border: '1px solid #E2E2DA', borderRadius: '10px', background: '#FFFFFF' }} />
            ) : (
              <div style={{ color: '#9A9A90', fontSize: '13px' }}>No HTML preview available.</div>
            )
          ) : isRunningCode ? (
            <div style={{ color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontSize: '13px' }}>Executing…</div>
          ) : runOutput ? (
            <>
              {runOutput.output && (
                <pre style={{ background: '#1A1A25', border: '1px solid #E2E2DA', borderRadius: '8px', padding: '12px', color: '#4CAF82', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: '0 0 10px', lineHeight: 1.6 }}>
                  {runOutput.output}
                </pre>
              )}
              {runOutput.error && (
                <pre style={{ background: '#1A1A25', border: '1px solid rgba(224,90,43,0.3)', borderRadius: '8px', padding: '12px', color: '#E05A2B', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, lineHeight: 1.6 }}>
                  {runOutput.error}
                </pre>
              )}
              {!runOutput.output && !runOutput.error && <span style={{ color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px' }}>No output.</span>}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  // ── Not found ─────────────────────────────────────────────────
  if (notFound) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F5F4EE', fontFamily: "'Inter', sans-serif", gap: '12px' }}>
      <div style={{ fontSize: '40px' }}>🔍</div>
      <p style={{ color: '#656560', fontSize: '14px' }}>Session <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#1B3A2D', fontWeight: '700' }}>{sessionId}</span> not found.</p>
      <a href="/" style={{ color: '#1B3A2D', fontSize: '13px', textDecoration: 'none', border: '1.5px solid #1B3A2D', padding: '8px 20px', borderRadius: '9999px', fontWeight: '600' }}>← Back</a>
    </div>
  );

  if (!session) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F5F4EE' }}>
      <div style={{ width: '32px', height: '32px', border: '2.5px solid #1B3A2D', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ── Waiting / Active ──────────────────────────────────────────
  if (session.status === 'waiting' || session.status === 'active') {
    const isActive = session.status === 'active';
    return (
      <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F4EE', fontFamily: "'Inter', sans-serif" }}>
        <Sidebar sessionId={sessionId} companyName={session.companyName} />

        <div style={{ flex: 1, marginLeft: '220px', display: 'flex', flexDirection: 'column' }}>
          {/* Top bar */}
          <div style={{ padding: '0 32px', background: '#FFFFFF', borderBottom: '1px solid #E2E2DA', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px', flexShrink: 0 }}>
            <h1 style={{ fontSize: '17px', fontWeight: '700', margin: 0, color: '#1A1A1A' }}>Dashboard</h1>
            <a
              href="/hr/setup"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: '#1B3A2D', borderRadius: '9999px', color: '#FFFFFF', textDecoration: 'none', fontSize: '13px', fontWeight: '600' }}
            >
              + Create Assessment
            </a>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 32px' }}>
            <div style={{ maxWidth: '480px', width: '100%' }}>

              {/* Status badge */}
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                padding: '6px 16px',
                background: isActive ? 'rgba(27,58,45,0.08)' : 'rgba(245,158,11,0.08)',
                border: `1px solid ${isActive ? 'rgba(27,58,45,0.2)' : 'rgba(245,158,11,0.2)'}`,
                borderRadius: '9999px', marginBottom: '28px',
                fontSize: '13px',
                color: isActive ? '#1B3A2D' : '#92400E',
                fontWeight: '600',
              }}>
                <span style={{
                  width: '7px', height: '7px', borderRadius: '50%',
                  background: isActive ? '#4CAF82' : '#F59E0B',
                  display: 'inline-block', animation: 'dot-pulse 1.5s ease infinite',
                }} />
                {isActive ? 'Assessment In Progress' : 'Waiting for Candidate'}
              </div>

              <h2 style={{ fontSize: '28px', fontWeight: '800', letterSpacing: '-0.02em', marginBottom: '8px', color: '#1A1A1A' }}>
                {isActive ? 'Candidate is working…' : 'Waiting for candidate…'}
              </h2>
              <p style={{ color: '#656560', fontSize: '14px', marginBottom: '36px', lineHeight: 1.65 }}>
                {isActive
                  ? `${session.candidateName || 'The candidate'} has started the assessment.`
                  : <>Share session code <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#1B3A2D', fontSize: '18px', fontWeight: '700', letterSpacing: '0.12em' }}>{sessionId}</span> with your candidate.</>}
              </p>

              {!isActive && (
                <div style={{ ...cardStyle, marginBottom: '20px', textAlign: 'center', padding: '28px' }}>
                  <div style={{ color: '#9A9A90', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '700', marginBottom: '12px' }}>Session Code</div>
                  <div style={{ fontSize: '52px', fontWeight: '800', fontFamily: "'JetBrains Mono', monospace", color: '#1B3A2D', letterSpacing: '0.16em', lineHeight: 1 }}>
                    {sessionId}
                  </div>
                </div>
              )}

              <div style={cardStyle}>
                <div style={sectionLabel}>Tasks</div>
                {session.tasks.map((task, i) => (
                  <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: i < session.tasks.length - 1 ? '10px' : 0 }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4CAF82', flexShrink: 0 }} />
                    <span style={{ fontSize: '14px', color: '#1A1A1A', fontWeight: '500' }}>{task.title}</span>
                    <span style={{ fontSize: '12px', color: '#9A9A90' }}>{task.difficulty || 'Level'}</span>
                    {isActive && (
                      <span style={{ marginLeft: 'auto', fontSize: '12px', color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace" }}>
                        {getLivePromptCount(task.id)} prompts
                      </span>
                    )}
                    <button
                      onClick={() => runTaskCode(task.id, task.title, task.starterCode, task.language)}
                      style={{ marginLeft: isActive ? '0' : 'auto', background: '#F5F4EE', border: '1px solid #E2E2DA', borderRadius: '6px', padding: '4px 10px', color: '#1B3A2D', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      ▶ Run
                    </button>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '16px', fontSize: '12px', color: '#CACAC0', textAlign: 'center' }}>
                Auto-refreshing every 3s
              </div>
            </div>
          </div>
        </div>
        {runModal}
        <style>{`@keyframes dot-pulse{0%,100%{opacity:1}50%{opacity:0.25}}`}</style>
      </div>
    );
  }

  const totalPrompts = session.candidateLogs.reduce((s, l) => s + l.prompts.length, 0);
  const totalTime = session.candidateLogs.reduce((s, l) => s + l.timeSpent, 0);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const radarData = analysis ? [
    { subject: 'Model Judgment', A: analysis.model_judgment_score },
    { subject: 'Prompt Quality', A: analysis.prompt_quality_score },
    { subject: 'Token Efficiency', A: analysis.token_efficiency_score },
    { subject: 'Iteration', A: analysis.iteration_score },
    { subject: 'Overall', A: analysis.overall_score },
  ] : [];

  const barData = session.tasks.map(task => {
    const log = session.candidateLogs.find(l => l.taskId === task.id);
    const totalTokens = log?.prompts.reduce((s, p) => s + p.inputTokens + p.outputTokens, 0) ?? 0;
    return {
      name: task.title.length > 18 ? task.title.slice(0, 16) + '…' : task.title,
      prompts: log?.prompts.length || 0,
      tokens: Math.round(totalTokens / 100) / 10, // in thousands, 1dp
    };
  });

  const modelUsage: Record<string, number> = {};
  session.candidateLogs.forEach(log => {
    log.prompts.forEach(p => {
      modelUsage[p.model] = (modelUsage[p.model] || 0) + 1;
    });
  });
  const pieData = Object.entries(modelUsage).map(([model, prompts]) => ({
    name: MODEL_CONFIGS[model as ModelId]?.label || model,
    value: prompts,
  }));

  const hireBadge = analysis ? HIRE_BADGE_STYLES[analysis.hire_recommendation] : null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F4EE', fontFamily: "'Inter', sans-serif", color: '#1A1A1A' }}>
      <Sidebar sessionId={sessionId} companyName={session.companyName} />

      <div style={{ flex: 1, marginLeft: '220px' }}>
        {/* Top bar */}
        <div style={{
          padding: '0 32px', background: '#FFFFFF',
          borderBottom: '1px solid #E2E2DA',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', height: '60px',
          position: 'sticky', top: 0, zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '17px', fontWeight: '700', margin: 0 }}>Dashboard</h1>
            <span style={{ color: '#9A9A90', fontSize: '13px' }}>·</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '13px', color: '#1B3A2D', fontWeight: '600', letterSpacing: '0.08em' }}>{sessionId}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {analysis && hireBadge && (
              <span style={{
                padding: '6px 16px', borderRadius: '9999px',
                background: hireBadge.bg, color: hireBadge.color,
                fontSize: '13px', fontWeight: '700',
              }}>
                {analysis.hire_recommendation}
              </span>
            )}
            <a
              href="/hr/setup"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 18px', background: '#1B3A2D', borderRadius: '9999px', color: '#FFFFFF', textDecoration: 'none', fontSize: '13px', fontWeight: '600' }}
            >
              + Create Assessment
            </a>
          </div>
        </div>

        <div style={{ padding: '28px 32px', maxWidth: '1300px' }}>

          {/* Overview stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '28px' }}>
            {[
              { label: 'Total Time', value: formatTime(totalTime), accent: '#656560' },
              { label: 'Prompts Sent', value: totalPrompts.toString(), accent: '#1A1A1A' },
              { label: 'Tasks', value: session.tasks.length.toString(), accent: '#1B3A2D' },
              { label: 'Overall Score', value: analysis ? `${analysis.overall_score}/100` : '—', accent: '#1B3A2D' },
            ].map(({ label, value, accent }) => (
              <div key={label} style={{ ...cardStyle, textAlign: 'center', padding: '20px 16px' }}>
                <div style={{ fontSize: '28px', fontWeight: '800', color: accent, fontFamily: "'JetBrains Mono', monospace", marginBottom: '4px', letterSpacing: '-0.02em' }}>
                  {value}
                </div>
                <div style={{ fontSize: '12px', color: '#9A9A90', fontWeight: '500' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Per-task breakdown */}
          <div style={sectionLabel}>Per-Task Breakdown</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '28px' }}>
            {session.tasks.map((task, i) => {
              const log = session.candidateLogs.find(l => l.taskId === task.id);
            const liveTask = session.candidateLiveState?.[task.id];
              const diff = DIFFICULTY_CONFIG[task.difficulty as keyof typeof DIFFICULTY_CONFIG] ?? { label: task.difficulty || 'Level' };
            const latestCode = log?.finalCode || liveTask?.code || task.starterCode || '';
            const latestLanguage = (liveTask?.language || task.language || 'javascript').toLowerCase();

              // Build per-model breakdown: { modelId -> promptCount }
              const modelCounts: Record<string, number> = {};
              log?.prompts.forEach(p => { modelCounts[p.model] = (modelCounts[p.model] || 0) + 1; });
              const modelEntries = Object.entries(modelCounts).sort((a, b) => b[1] - a[1]);

              const totalTokens = log?.prompts.reduce((s, p) => s + p.inputTokens + p.outputTokens, 0) ?? 0;
              const totalCost = log?.prompts.reduce((s, p) => s + (p.cost || 0), 0) ?? 0;

              return (
                <div key={task.id} style={cardStyle}>
                  <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '15px', color: '#1A1A1A', marginBottom: '3px' }}>{task.title}</div>
                      <div style={{ fontSize: '12px', color: '#9A9A90' }}>{diff.label} · {task.difficulty}</div>
                    </div>
                    <button
                      onClick={() => runTaskCode(task.id, task.title, task.starterCode, latestLanguage)}
                      style={{ background: '#F5F4EE', border: '1px solid #E2E2DA', borderRadius: '6px', padding: '4px 10px', color: '#1B3A2D', fontSize: '11px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      ▶ Run Code
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                    <div style={{ background: '#F5F4EE', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '10px', color: '#9A9A90', fontWeight: '600', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prompts</div>
                      <div style={{ fontSize: '22px', fontWeight: '800', fontFamily: "'JetBrains Mono', monospace", color: '#1A1A1A' }}>
                        {log?.prompts.length || 0}
                      </div>
                    </div>
                    <div style={{ background: '#F5F4EE', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '10px', color: '#9A9A90', fontWeight: '600', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Time</div>
                      <div style={{ fontSize: '22px', fontWeight: '800', fontFamily: "'JetBrains Mono', monospace", color: '#1A1A1A' }}>
                        {formatTime(log?.timeSpent || 0)}
                      </div>
                    </div>
                    <div style={{ background: '#F5F4EE', borderRadius: '8px', padding: '10px' }}>
                      <div style={{ fontSize: '10px', color: '#9A9A90', fontWeight: '600', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tokens</div>
                      <div style={{ fontSize: '22px', fontWeight: '800', fontFamily: "'JetBrains Mono', monospace", color: '#1A1A1A' }}>
                        {totalTokens > 999 ? `${(totalTokens / 1000).toFixed(1)}k` : totalTokens}
                      </div>
                    </div>
                  </div>

                  {/* Models used */}
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '10px', color: '#9A9A90', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '7px' }}>Models Used</div>
                    {modelEntries.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#CACAC0', fontStyle: 'italic' }}>No AI used</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {modelEntries.map(([modelId, count]) => {
                          const cfg = MODEL_CONFIGS[modelId as ModelId];
                          const pct = Math.round((count / (log?.prompts.length || 1)) * 100);
                          return (
                            <div key={modelId} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: cfg?.color ?? '#9A9A90', flexShrink: 0 }} />
                              <span style={{ fontSize: '12px', color: '#1A1A1A', fontWeight: '500', flex: 1 }}>{cfg?.label ?? modelId}</span>
                              <span style={{ fontSize: '10px', color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace" }}>×{count}</span>
                              <div style={{ width: '48px', height: '4px', background: '#F5F4EE', borderRadius: '9999px', overflow: 'hidden' }}>
                                <div style={{ width: `${pct}%`, height: '100%', background: cfg?.color ?? '#9A9A90', borderRadius: '9999px' }} />
                              </div>
                            </div>
                          );
                        })}
                        {totalCost > 0 && (
                          <div style={{ fontSize: '11px', color: '#9A9A90', marginTop: '4px' }}>
                            Cost: <span style={{ color: '#656560', fontWeight: '600', fontFamily: "'JetBrains Mono', monospace" }}>${totalCost.toFixed(4)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {analysis?.per_task_feedback?.[i] && (
                    <div style={{ fontSize: '12px', color: '#656560', lineHeight: 1.6, marginBottom: '10px', fontStyle: 'italic' }}>
                      &ldquo;{analysis.per_task_feedback[i]}&rdquo;
                    </div>
                  )}

                  <CollapsibleSection title={`Final Code (${(latestCode || '').split('\n').length} lines)`}>
                    {latestCode || '(empty)'}
                  </CollapsibleSection>
                  {log && (
                    <CollapsibleSection title={`Prompts (${log.prompts.length})`}>
                      {log.prompts.map((p, pi) => (
                        <div key={pi} style={{ marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                          <div style={{ color: '#4CAF82', marginBottom: '4px' }}>→ {p.prompt}</div>
                          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px' }}>
                            {MODEL_CONFIGS[p.model as ModelId]?.label || p.model}
                          </div>
                        </div>
                      ))}
                    </CollapsibleSection>
                  )}
                </div>
              );
            })}
          </div>

          {/* Charts */}
          <div style={sectionLabel}>Scoring Breakdown</div>

          {analysis ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div style={cardStyle}>
                <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '16px', color: '#656560' }}>Performance Radar</div>
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#E2E2DA" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#9A9A90', fontSize: 11 }} />
                    <Radar name="Score" dataKey="A" stroke="#1B3A2D" fill="#1B3A2D" fillOpacity={0.12} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div style={cardStyle}>
                <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '4px', color: '#656560' }}>Prompts &amp; Tokens per Task</div>
                <div style={{ fontSize: '11px', color: '#CACAC0', marginBottom: '12px' }}>bars = prompts · line = tokens (K)</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={barData}>
                    <XAxis dataKey="name" tick={{ fill: '#9A9A90', fontSize: 10 }} />
                    <YAxis yAxisId="left" tick={{ fill: '#9A9A90', fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: '#9A9A90', fontSize: 10 }} unit="k" />
                    <Tooltip
                      contentStyle={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '8px', color: '#1A1A1A', fontSize: '12px' }}
                      formatter={(v, name) => name === 'Tokens (K)' ? [`${v}k`, name] : [Number(v), name]}
                    />
                    <Bar yAxisId="left" dataKey="prompts" fill="#1B3A2D" name="Prompts" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="tokens" fill="#4CAF82" name="Tokens (K)" radius={[4, 4, 0, 0]} opacity={0.7} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={cardStyle}>
                <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '16px', color: '#656560' }}>Model Usage</div>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70}
                        label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                        labelLine={false} fontSize={11}>
                        {pieData.map((_, index) => (
                          <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Legend wrapperStyle={{ fontSize: '11px', color: '#9A9A90' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '220px', color: '#9A9A90', fontSize: '13px' }}>
                    No AI usage recorded
                  </div>
                )}
              </div>
            </div>
          ) : isAnalyzing ? (
            <div style={{ ...cardStyle, textAlign: 'center', padding: '48px', marginBottom: '24px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', color: '#1B3A2D', fontSize: '14px', fontWeight: '600' }}>
                <div style={{ width: '20px', height: '20px', border: '2px solid #1B3A2D', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                Analyzing candidate performance…
              </div>
            </div>
          ) : null}

          {/* Score breakdown + flags */}
          {analysis && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div style={cardStyle}>
                <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '18px', color: '#656560' }}>Score Breakdown</div>
                <ScoreBar label="Model Judgment" value={analysis.model_judgment_score} color="#E05A2B" />
                <ScoreBar label="Prompt Quality" value={analysis.prompt_quality_score} color="#1B3A2D" />
                <ScoreBar label="Token Efficiency" value={analysis.token_efficiency_score} color="#4CAF82" />
                <ScoreBar label="Iteration Efficiency" value={analysis.iteration_score} color="#F59E0B" />
              </div>
              <div style={cardStyle}>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '11px', color: '#9A9A90', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: '600' }}>Biggest Green Flag</div>
                    <div style={{ background: 'rgba(76,175,130,0.08)', border: '1px solid rgba(76,175,130,0.25)', borderRadius: '8px', padding: '10px', fontSize: '13px', color: '#2D5C45', lineHeight: 1.55 }}>
                      ✓ {analysis.biggest_green_flag}
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '11px', color: '#9A9A90', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: '600' }}>Biggest Red Flag</div>
                    <div style={{ background: 'rgba(224,90,43,0.06)', border: '1px solid rgba(224,90,43,0.2)', borderRadius: '8px', padding: '10px', fontSize: '13px', color: '#C04020', lineHeight: 1.55 }}>
                      ✗ {analysis.biggest_red_flag}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: '13px', color: '#656560', lineHeight: 1.65 }}>
                  {analysis.summary}
                </div>
              </div>
            </div>
          )}

          {/* Hire recommendation */}
          {analysis && hireBadge && (
            <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '28px 32px' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#9A9A90', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600' }}>
                  Hire Recommendation
                </div>
                <div style={{
                  display: 'inline-block', padding: '10px 28px',
                  borderRadius: '9999px', background: hireBadge.bg,
                  color: hireBadge.color, fontSize: '18px', fontWeight: '800',
                }}>
                  {analysis.hire_recommendation}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '56px', fontWeight: '800', color: '#1B3A2D', fontFamily: "'JetBrains Mono', monospace", lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {analysis.overall_score}
                </div>
                <div style={{ fontSize: '13px', color: '#9A9A90', fontWeight: '500' }}>out of 100</div>
              </div>
            </div>
          )}

          {analysisError && (
            <div style={{ background: 'rgba(224,90,43,0.06)', border: '1px solid rgba(224,90,43,0.2)', borderRadius: '10px', padding: '16px', color: '#C04020', fontSize: '13px', marginTop: '16px' }}>
              Analysis error: {analysisError}. Make sure OPENAI_API_KEY is set.
            </div>
          )}

          {session.candidateLogs.length === 0 && (
            <div style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px', padding: '24px', textAlign: 'center', color: '#92400E', fontSize: '14px' }}>
              No candidate logs found. The candidate hasn&apos;t submitted yet, or submitted with no activity.
            </div>
          )}
        </div>
      </div>
      {runModal}
    </div>
  );
}
