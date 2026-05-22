'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Session, TaskLog, PromptLog,
  MODEL_CONFIGS, ModelId, getDefaultAllowedModels, pickDefaultModelFromAllowed, sessionKey,
} from '@/lib/types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

type Screen = 'loading' | 'not-found' | 'welcome' | 'editor';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  inputTokens?: number;
  outputTokens?: number;
  cost?: number;
  model?: string;
}

function parseCodeBlocks(text: string) {
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  const parts: { type: 'text' | 'code'; content: string; lang?: string }[] = [];
  let last = 0, match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push({ type: 'text', content: text.slice(last, match.index) });
    parts.push({ type: 'code', content: match[2], lang: match[1] || 'text' });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', content: text.slice(last) });
  return parts;
}

function MessageContent({ content, onApply }: { content: string; onApply: (c: string) => void }) {
  const parts = parseCodeBlocks(content);
  return (
    <div style={{ fontSize: '13px', lineHeight: 1.6, color: '#1A1A1A' }}>
      {parts.map((p, i) => p.type === 'code' ? (
        <div key={i} style={{ margin: '8px 0', background: '#1A1A25', border: '1px solid #E2E2DA', borderRadius: '8px', overflow: 'hidden' }}>
          <div style={{ padding: '6px 12px', background: '#252535', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px', fontFamily: "'JetBrains Mono', monospace" }}>{p.lang}</span>
          </div>
          <pre style={{ padding: '10px 12px', margin: 0, overflowX: 'auto', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', color: '#C8D8C8', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            <code>{p.content}</code>
          </pre>
          <div style={{ padding: '6px 10px', borderTop: '1px solid rgba(255,255,255,0.06)', background: '#252535', display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={() => onApply(p.content)} style={{ background: '#1B3A2D', color: '#FFFFFF', border: 'none', borderRadius: '4px', padding: '4px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
              Apply to Editor
            </button>
          </div>
        </div>
      ) : (
        <span key={i} style={{ whiteSpace: 'pre-wrap' }}>{p.content}</span>
      ))}
    </div>
  );
}

export default function EditorPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = (params.sessionId as string).toUpperCase();

  const [screen, setScreen] = useState<Screen>('loading');
  const [session, setSession] = useState<Session | null>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [editorCode, setEditorCode] = useState<Record<string, string>>({});
  const [chatHistory, setChatHistory] = useState<Record<string, ChatMessage[]>>({});
  const [prompt, setPrompt] = useState('');
  const [selectedModel, setSelectedModel] = useState<ModelId>('claude-sonnet-4-6');
  const [isLoading, setIsLoading] = useState(false);
  const [taskTimers, setTaskTimers] = useState<Record<string, number>>({});
  const [taskStartTimes, setTaskStartTimes] = useState<Record<string, number>>({});
  const [taskLogs, setTaskLogs] = useState<Record<string, { prompts: PromptLog[]; totalTokens: number; totalCost: number }>>({});
  const [runOutput, setRunOutput] = useState<{ output: string; error: string | null } | null>(null);
  const [showRunModal, setShowRunModal] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runMode, setRunMode] = useState<'terminal' | 'html'>('terminal');
  const [htmlPreviewUrl, setHtmlPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taskLanguages, setTaskLanguages] = useState<Record<string, string>>({});
  const [showModelDropUp, setShowModelDropUp] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dropUpRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(sessionKey(sessionId));
    if (!stored) { setScreen('not-found'); return; }

    const s: Session = JSON.parse(stored);
    if (s.status === 'submitted') {
      router.push(`/candidate/${sessionId}`);
      return;
    }

    setSession(s);

    const initCode: Record<string, string> = {};
    const initTimers: Record<string, number> = {};
    const initLogs: Record<string, { prompts: PromptLog[]; totalTokens: number; totalCost: number }> = {};
    const initLangs: Record<string, string> = {};
    s.tasks.forEach(t => {
      initCode[t.id] = t.starterCode || '';
      initTimers[t.id] = 0;
      initLogs[t.id] = { prompts: [], totalTokens: 0, totalCost: 0 };
      initLangs[t.id] = t.language || 'javascript';
    });
    setEditorCode(initCode);
    setTaskTimers(initTimers);
    setTaskLogs(initLogs);
    setTaskLanguages(initLangs);
    const allowed = (s.allowedModels?.length ? s.allowedModels : getDefaultAllowedModels()) as ModelId[];
    setSelectedModel(pickDefaultModelFromAllowed(allowed));
    setScreen(s.status === 'active' ? 'editor' : 'welcome');
  }, [sessionId, router]);

  useEffect(() => {
    if (screen !== 'editor' || !session) return;
    timerRef.current = setInterval(() => {
      const taskId = session.tasks[activeIdx]?.id;
      if (!taskId) return;
      setTaskTimers(prev => ({ ...prev, [taskId]: (prev[taskId] ?? 0) + 1 }));
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [screen, session, activeIdx]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, activeIdx]);

  useEffect(() => {
    if (!showModelDropUp) return;
    const handler = (e: MouseEvent) => {
      if (dropUpRef.current && !dropUpRef.current.contains(e.target as Node)) {
        setShowModelDropUp(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showModelDropUp]);

  useEffect(() => {
    return () => {
      if (htmlPreviewUrl) URL.revokeObjectURL(htmlPreviewUrl);
    };
  }, [htmlPreviewUrl]);

  useEffect(() => {
    if (screen !== 'editor' || !session) return;
    const liveState = session.tasks.reduce<Record<string, {
      code: string;
      language: string;
      promptCount: number;
      timeSpent: number;
      lastUpdatedAt: string;
    }>>((acc, task) => {
      acc[task.id] = {
        code: editorCode[task.id] ?? '',
        language: taskLanguages[task.id] ?? task.language ?? 'javascript',
        promptCount: taskLogs[task.id]?.prompts.length ?? 0,
        timeSpent: taskTimers[task.id] ?? 0,
        lastUpdatedAt: new Date().toISOString(),
      };
      return acc;
    }, {});

    const stored = localStorage.getItem(sessionKey(sessionId));
    if (stored) {
      const parsed = JSON.parse(stored) as Session;
      parsed.candidateLiveState = liveState;
      localStorage.setItem(sessionKey(sessionId), JSON.stringify(parsed));
    }
  }, [screen, session, editorCode, taskLanguages, taskLogs, taskTimers, sessionId]);

  const activeTask = session?.tasks[activeIdx];
  const activeTaskId = activeTask?.id ?? '';
  const currentChat = chatHistory[activeTaskId] ?? [];
  const currentCode = editorCode[activeTaskId] ?? '';
  const currentLanguage = taskLanguages[activeTaskId] ?? activeTask?.language ?? 'javascript';
  const allowedModels = ((session?.allowedModels?.length ? session.allowedModels : getDefaultAllowedModels()) as ModelId[])
    .filter((id) => Boolean(MODEL_CONFIGS[id]));
  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const persist = useCallback((updated: Partial<Session>) => {
    if (!session) return;
    const next = { ...session, ...updated };
    setSession(next);
    localStorage.setItem(sessionKey(sessionId), JSON.stringify(next));
  }, [session, sessionId]);

  const handleStart = () => {
    persist({ status: 'active', startedAt: new Date().toISOString() });
    if (session?.tasks[0]) {
      setTaskStartTimes({ [session.tasks[0].id]: Date.now() });
    }
    setScreen('editor');
  };

  const handleTaskSwitch = (idx: number) => {
    if (!session) return;
    const newTask = session.tasks[idx];
    if (!newTask) return;
    if (!taskStartTimes[newTask.id]) {
      setTaskStartTimes(prev => ({ ...prev, [newTask.id]: Date.now() }));
    }
    setActiveIdx(idx);
  };

  const handleSend = async () => {
    if (!prompt.trim() || !activeTask || isLoading) return;
    const userMsg: ChatMessage = { role: 'user', content: prompt };
    const nextChat = [...currentChat, userMsg];
    setChatHistory(prev => ({ ...prev, [activeTaskId]: nextChat }));
    const sent = prompt;
    setPrompt('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: sent, model: selectedModel,
          taskContext: `Task: ${activeTask.title}. ${activeTask.description}\n\nCurrent code:\n${currentCode}`,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const aiMsg: ChatMessage = {
        role: 'assistant', content: data.response,
        inputTokens: data.inputTokens, outputTokens: data.outputTokens,
        cost: data.cost, model: selectedModel,
      };
      setChatHistory(prev => ({ ...prev, [activeTaskId]: [...nextChat, aiMsg] }));

      const log: PromptLog = {
        prompt: sent, response: data.response, model: selectedModel,
        inputTokens: data.inputTokens, outputTokens: data.outputTokens,
        cost: data.cost, timestamp: new Date().toISOString(),
      };
      setTaskLogs((prev) => {
        const cur = prev[activeTaskId] ?? { prompts: [], totalTokens: 0, totalCost: 0 };
        return { ...prev, [activeTaskId]: { prompts: [...cur.prompts, log], totalTokens: cur.totalTokens + data.inputTokens + data.outputTokens, totalCost: cur.totalCost + data.cost } };
      });
    } catch (err) {
      setChatHistory(prev => ({ ...prev, [activeTaskId]: [...nextChat, { role: 'assistant', content: `Error: ${err instanceof Error ? err.message : 'Something went wrong'}` }] }));
    } finally { setIsLoading(false); }
  };

  const handleApply = (code: string) => setEditorCode(prev => ({ ...prev, [activeTaskId]: code }));

  const closeRunModal = () => {
    setShowRunModal(false);
    setRunOutput(null);
    setIsRunning(false);
    if (htmlPreviewUrl) {
      URL.revokeObjectURL(htmlPreviewUrl);
      setHtmlPreviewUrl(null);
    }
  };

  const handleRun = async () => {
    if (!activeTask || isRunning) return;
    setShowRunModal(true);
    setRunOutput(null);

    if (currentLanguage === 'html') {
      setRunMode('html');
      setIsRunning(false);
      if (htmlPreviewUrl) URL.revokeObjectURL(htmlPreviewUrl);
      if (!currentCode.trim()) {
        setRunOutput({ output: '', error: 'Add HTML code to preview.' });
        setHtmlPreviewUrl(null);
        return;
      }
      const blob = new Blob([currentCode], { type: 'text/html' });
      setHtmlPreviewUrl(URL.createObjectURL(blob));
      return;
    }

    setRunMode('terminal');
    setIsRunning(true);
    try {
      const res = await fetch('/api/execute', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: currentCode, language: currentLanguage }) });
      setRunOutput(await res.json());
    } catch { setRunOutput({ output: '', error: 'Failed to execute' }); }
    finally { setIsRunning(false); }
  };

  const handleSubmit = async () => {
    if (!session || isSubmitting) return;
    setIsSubmitting(true);
    const logs: TaskLog[] = session.tasks.map(task => {
      const log = taskLogs[task.id] ?? { prompts: [], totalTokens: 0, totalCost: 0 };
      return { taskId: task.id, prompts: log.prompts, finalCode: editorCode[task.id] ?? '', totalTokens: log.totalTokens, totalCost: log.totalCost, timeSpent: taskTimers[task.id] ?? 0 };
    });
    const liveState = session.tasks.reduce<Record<string, {
      code: string;
      language: string;
      promptCount: number;
      timeSpent: number;
      lastUpdatedAt: string;
    }>>((acc, task) => {
      acc[task.id] = {
        code: editorCode[task.id] ?? '',
        language: taskLanguages[task.id] ?? task.language ?? 'javascript',
        promptCount: taskLogs[task.id]?.prompts.length ?? 0,
        timeSpent: taskTimers[task.id] ?? 0,
        lastUpdatedAt: new Date().toISOString(),
      };
      return acc;
    }, {});

    persist({ candidateLogs: logs, candidateLiveState: liveState, status: 'submitted', submittedAt: new Date().toISOString() });
    router.push(`/candidate/${sessionId}`);
  };

  // ── Loading ──────────────────────────────────────────────────
  if (screen === 'loading') return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F5F4EE' }}>
      <div style={{ width: '36px', height: '36px', border: '2.5px solid #1B3A2D', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ── Not found ─────────────────────────────────────────────────
  if (screen === 'not-found') return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#F5F4EE', fontFamily: "'Inter', sans-serif", textAlign: 'center', gap: '14px' }}>
      <div style={{ fontSize: '48px' }}>🔍</div>
      <h2 style={{ color: '#1A1A1A', fontSize: '20px', fontWeight: '700', margin: 0 }}>Session not found</h2>
      <p style={{ color: '#656560', fontSize: '14px', margin: 0 }}>
        Code <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#1B3A2D', fontWeight: '700' }}>{sessionId}</span> doesn&apos;t match any active session.
      </p>
      <a href="/" style={{ color: '#1B3A2D', fontSize: '14px', textDecoration: 'none', border: '1.5px solid #1B3A2D', padding: '9px 22px', borderRadius: '9999px', fontWeight: '600', marginTop: '6px' }}>
        ← Back to Home
      </a>
    </div>
  );

  // ── Welcome ───────────────────────────────────────────────────
  if (screen === 'welcome' && session) return (
    <div style={{ minHeight: '100vh', background: '#F5F4EE', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '520px' }}>

        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '5px 14px', background: 'rgba(76,175,130,0.1)', border: '1px solid rgba(76,175,130,0.3)', borderRadius: '9999px', marginBottom: '18px', fontSize: '12px', color: '#2D5C45', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4CAF82', display: 'inline-block' }} />
            Assessment Ready
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#1A1A1A', marginBottom: '8px', letterSpacing: '-0.02em' }}>
            Welcome to your CTO Assessment
          </h1>
          <p style={{ color: '#656560', fontSize: '15px', margin: 0 }}>
            {session.companyName}
            {session.candidateName ? ` · for ${session.candidateName}` : ''}
          </p>
        </div>

        {/* Tasks */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px', padding: '22px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '11px', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700', marginBottom: '16px' }}>Your Tasks</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {session.tasks.map((task, i) => (
              <div key={task.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ width: '22px', height: '22px', background: '#F5F4EE', border: '1.5px solid #E2E2DA', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#656560' }}>{i + 1}</span>
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#1A1A1A' }}>{task.title}</div>
                  <div style={{ fontSize: '12px', color: '#656560', lineHeight: 1.5, marginTop: '2px' }}>{task.description}</div>
                  <div style={{ fontSize: '11px', color: '#9A9A90', marginTop: '3px' }}>Level: {task.difficulty || 'Not specified'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px', padding: '18px 20px', marginBottom: '28px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '11px', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700', marginBottom: '12px' }}>How It Works</div>
          {[
            ['🤖', 'Use the AI assistant and choose from the models enabled for this assessment.'],
            ['🏷️', 'Each model includes a tag and color for easy recognition.'],
            ['✍️', 'Write code in the Monaco editor. AI suggestions have an "Apply to Editor" button.'],
            ['▶', 'Run your code at any time to test it. Submit when done with all tasks.'],
          ].map(([icon, text]) => (
            <div key={String(text)} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '14px', flexShrink: 0, marginTop: '1px' }}>{icon}</span>
              <span style={{ fontSize: '13px', color: '#656560', lineHeight: 1.55 }}>{text}</span>
            </div>
          ))}
        </div>

        <button
          onClick={handleStart}
          style={{
            width: '100%', padding: '15px',
            background: '#1B3A2D', border: 'none',
            borderRadius: '10px', color: '#FFFFFF',
            fontSize: '16px', fontWeight: '800', cursor: 'pointer',
            fontFamily: "'Inter', sans-serif", letterSpacing: '0.01em',
            boxShadow: '0 4px 20px rgba(27,58,45,0.25)',
            transition: 'all 0.15s',
          }}
          onMouseOver={e => { e.currentTarget.style.background = '#2D5C45'; }}
          onMouseOut={e => { e.currentTarget.style.background = '#1B3A2D'; }}
        >
          Start Assessment →
        </button>
        <p style={{ textAlign: 'center', color: '#CACAC0', fontSize: '12px', marginTop: '12px' }}>
          Timer starts when you click Start
        </p>
      </div>
    </div>
  );

  // ── Editor ────────────────────────────────────────────────────
  if (!session) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#F5F4EE', overflow: 'hidden', fontFamily: "'Inter', sans-serif" }}>

      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '48px', padding: '0 14px', background: '#FFFFFF', borderBottom: '1px solid #E2E2DA', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '7px', marginRight: '16px' }}>
            <div style={{ width: '24px', height: '24px', background: '#1B3A2D', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#4CAF82', fontSize: '12px', fontWeight: '900' }}>C</span>
            </div>
            <span style={{ color: '#1A1A1A', fontWeight: '700', fontSize: '13px' }}>CTO</span>
          </a>
          {session.tasks.map((task, i) => {
            const isActive = i === activeIdx;
            return (
              <button key={task.id} onClick={() => handleTaskSwitch(i)} style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '6px 14px', height: '48px',
                background: 'transparent', border: 'none',
                borderBottom: `2.5px solid ${isActive ? '#1B3A2D' : 'transparent'}`,
                color: isActive ? '#1A1A1A' : '#9A9A90',
                fontSize: '13px', fontFamily: "'Inter', sans-serif",
                fontWeight: isActive ? '600' : '400',
                cursor: 'pointer', transition: 'all 0.12s',
              }}>
                <span>{task.title}</span>
                <span style={{ color: '#CACAC0', fontSize: '10px', fontFamily: "'JetBrains Mono', monospace", marginLeft: '2px' }}>
                  {task.difficulty || 'Level'}
                </span>
                {(taskTimers[task.id] ?? 0) > 0 && (
                  <span style={{ color: '#CACAC0', fontSize: '10px', fontFamily: "'JetBrains Mono', monospace" }}>
                    {formatTime(taskTimers[task.id] ?? 0)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: '#9A9A90', fontSize: '12px', fontFamily: "'JetBrains Mono', monospace" }}>
            <span style={{ color: '#1B3A2D' }}>⏱</span> {formatTime(taskTimers[activeTaskId] ?? 0)}
          </span>
          <div style={{ width: '1px', height: '18px', background: '#E2E2DA' }} />
          <span style={{ color: '#CACAC0', fontSize: '12px' }}>{session.companyName}</span>
        </div>
      </div>

      {/* Main: Editor + Chat */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Editor column */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid #E2E2DA', overflow: 'hidden' }}>
          {activeTask && (
            <div style={{ padding: '10px 16px', background: '#FFFFFF', borderBottom: '1px solid #F5F4EE', flexShrink: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#1A1A1A' }}>{activeTask.title}</div>
              <div style={{ fontSize: '12px', color: '#656560', lineHeight: 1.5, marginTop: '2px' }}>{activeTask.description}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
                <div style={{ fontSize: '11px', color: '#9A9A90' }}>Level: {activeTask.difficulty || 'Not specified'}</div>
                <div style={{ display: 'flex', gap: '4px' }}>
                  {currentLanguage === 'html' ? (
                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#1B3A2D', color: '#FFFFFF', fontSize: '10px', fontWeight: '600', fontFamily: "'JetBrains Mono', monospace" }}>HTML</span>
                  ) : (
                    (['javascript', 'typescript', 'python'] as const).map(lang => (
                      <button
                        key={lang}
                        onClick={() => setTaskLanguages(prev => ({ ...prev, [activeTaskId]: lang }))}
                        style={{
                          padding: '2px 8px', borderRadius: '4px',
                          background: currentLanguage === lang ? '#1B3A2D' : 'transparent',
                          border: `1px solid ${currentLanguage === lang ? '#1B3A2D' : '#E2E2DA'}`,
                          color: currentLanguage === lang ? '#FFFFFF' : '#9A9A90',
                          fontSize: '10px', fontWeight: '600', cursor: 'pointer',
                          fontFamily: "'JetBrains Mono', monospace",
                        }}
                      >
                        {lang === 'javascript' ? 'JS' : lang === 'typescript' ? 'TS' : 'PY'}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <MonacoEditor
              height="100%"
              language={currentLanguage}
              value={currentCode}
              onChange={val => { if (val !== undefined) setEditorCode(prev => ({ ...prev, [activeTaskId]: val })); }}
              theme="vs"
              options={{ fontSize: 14, fontFamily: "'JetBrains Mono', monospace", fontLigatures: true, lineNumbers: 'on', minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2, wordWrap: 'on', padding: { top: 12, bottom: 12 }, smoothScrolling: true }}
            />
          </div>
        </div>

        {/* Chat Panel */}
        <div style={{ width: '400px', display: 'flex', flexDirection: 'column', background: '#FFFFFF', flexShrink: 0 }}>

          {/* Active model indicator */}
          {MODEL_CONFIGS[selectedModel] && (
            <div style={{ padding: '7px 14px', borderBottom: '1px solid #F5F4EE', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ color: '#9A9A90', fontSize: '11px' }}>AI Assistant</span>
              <span style={{ color: '#E2E2DA', fontSize: '11px' }}>·</span>
              <span style={{ color: '#656560', fontSize: '11px' }}>{MODEL_CONFIGS[selectedModel].description}</span>
            </div>
          )}

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#FAFAF8' }}>
            {currentChat.length === 0 && (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: '#9A9A90', fontSize: '13px', lineHeight: 1.6 }}>
                <div style={{ fontSize: '28px', marginBottom: '10px' }}>🤖</div>
                Ask the AI for help and switch models as needed.
              </div>
            )}
            {currentChat.map((msg, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '92%', padding: '10px 12px', borderRadius: '10px',
                  background: msg.role === 'user' ? '#EEF3F0' : '#FFFFFF',
                  border: `1px solid ${msg.role === 'user' ? 'rgba(27,58,45,0.15)' : '#E2E2DA'}`,
                }}>
                  {msg.role === 'assistant' ? <MessageContent content={msg.content} onApply={handleApply} /> : (
                    <p style={{ margin: 0, fontSize: '13px', color: '#1A1A1A', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{msg.content}</p>
                  )}
                </div>
                {msg.role === 'assistant' && msg.model && (
                  <div style={{ display: 'flex', gap: '5px', marginTop: '3px' }}>
                    <span style={{ background: '#F5F4EE', border: '1px solid #E2E2DA', borderRadius: '4px', padding: '1px 6px', fontSize: '9px', color: MODEL_CONFIGS[msg.model as ModelId]?.color ?? '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontWeight: '600' }}>
                      {MODEL_CONFIGS[msg.model as ModelId]?.label ?? msg.model}
                    </span>
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div style={{ display: 'flex' }}>
                <div style={{ padding: '10px 14px', background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '10px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                  {[0, 1, 2].map(i => <div key={i} style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#1B3A2D', animation: `bounce 1.2s ${i * 0.2}s infinite` }} />)}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Cursor-style composer */}
          <div ref={dropUpRef} style={{ padding: '10px', borderTop: '1px solid #E2E2DA', background: '#FFFFFF', flexShrink: 0, position: 'relative' }}>

            {/* Drop-up model menu */}
            {showModelDropUp && (() => {
              const providerOrder: Array<{ key: string; label: string }> = [
                { key: 'anthropic', label: 'Anthropic' },
                { key: 'openai', label: 'OpenAI' },
                { key: 'gemini', label: 'Google Gemini' },
                { key: 'groq', label: 'Groq' },
                { key: 'open-source', label: 'Open Source' },
              ];
              const speedLabel = (tag: string) => {
                if (tag === 'Fast')   return { icon: '⚡', text: 'Fast' };
                if (tag === 'Reasoning' || tag === 'Frontier') return { icon: '🧠', text: 'High' };
                if (tag === 'Preview') return { icon: '🔬', text: 'Preview' };
                if (tag === 'Free')   return { icon: '✦', text: 'Free' };
                if (tag === 'Coding') return { icon: '💻', text: 'Coding' };
                return { icon: '◈', text: 'Medium' };
              };
              return (
                <div style={{
                  position: 'absolute', bottom: '100%', left: '10px', right: '10px',
                  marginBottom: '6px', background: '#FFFFFF',
                  border: '1px solid #E2E2DA', borderRadius: '12px',
                  overflow: 'hidden', boxShadow: '0 -8px 32px rgba(0,0,0,0.1)',
                  zIndex: 200, maxHeight: '60vh', overflowY: 'auto',
                }}>
                  {providerOrder.map(({ key, label }) => {
                    const group = allowedModels.filter(id => MODEL_CONFIGS[id]?.provider === key);
                    if (group.length === 0) return null;
                    return (
                      <div key={key}>
                        <div style={{ padding: '8px 14px 4px', fontSize: '10px', fontWeight: '700', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                          {label}
                        </div>
                        {group.map(id => {
                          const cfg = MODEL_CONFIGS[id];
                          const speed = speedLabel(cfg.tag);
                          const isActive = selectedModel === id;
                          return (
                            <button
                              key={id}
                              onClick={() => { setSelectedModel(id); setShowModelDropUp(false); }}
                              style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                width: '100%', padding: '9px 14px',
                                background: isActive ? '#EEF3F0' : 'transparent',
                                border: 'none', borderBottom: '1px solid #F5F4EE',
                                color: isActive ? '#1B3A2D' : '#1A1A1A',
                                fontSize: '13px', cursor: 'pointer',
                                fontFamily: "'Inter', sans-serif", textAlign: 'left',
                                transition: 'background 0.1s',
                              }}
                              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = '#F5F4EE'; }}
                              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: isActive ? '600' : '400' }}>{cfg.label}</span>
                                {isActive && <span style={{ fontSize: '10px', color: '#1B3A2D' }}>✓</span>}
                              </div>
                              <span style={{ fontSize: '11px', color: '#9A9A90', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                                {speed.icon} {speed.text}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* Input box */}
            <div style={{
              border: '1.5px solid #E2E2DA', borderRadius: '10px',
              background: '#F9F9F7', overflow: 'hidden',
              transition: 'border-color 0.15s',
            }}
              onFocusCapture={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#1B3A2D'; }}
              onBlurCapture={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#E2E2DA'; }}
            >
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Ask the AI… (Enter ↵ to send, Shift+Enter for newline)"
                rows={3}
                style={{
                  width: '100%', background: 'transparent', border: 'none',
                  padding: '10px 12px', color: '#1A1A1A', fontSize: '13px',
                  fontFamily: "'Inter', sans-serif", resize: 'none', outline: 'none',
                  lineHeight: 1.55, boxSizing: 'border-box', display: 'block',
                }}
              />
              {/* Toolbar row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 8px', borderTop: '1px solid #EBEBEA', background: '#FFFFFF' }}>
                {/* Model selector button */}
                <button
                  onClick={() => setShowModelDropUp(prev => !prev)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: showModelDropUp ? '#EEF3F0' : '#F5F4EE',
                    border: `1px solid ${showModelDropUp ? '#1B3A2D' : '#E2E2DA'}`, borderRadius: '6px',
                    padding: '4px 10px',
                    color: '#1A1A1A',
                    fontSize: '12px', fontWeight: '500',
                    cursor: 'pointer', fontFamily: "'Inter', sans-serif",
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontWeight: '600' }}>{MODEL_CONFIGS[selectedModel]?.label ?? selectedModel}</span>
                  <span style={{
                    fontSize: '9px', color: '#9A9A90',
                    transform: showModelDropUp ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s', display: 'inline-block',
                  }}>▲</span>
                </button>

                {/* Send button */}
                <button
                  onClick={handleSend}
                  disabled={!prompt.trim() || isLoading}
                  style={{
                    background: prompt.trim() && !isLoading ? '#1B3A2D' : '#E2E2DA',
                    border: 'none', borderRadius: '6px', padding: '5px 14px',
                    color: prompt.trim() && !isLoading ? '#FFFFFF' : '#9A9A90',
                    fontWeight: '700', fontSize: '12px',
                    cursor: prompt.trim() && !isLoading ? 'pointer' : 'default',
                    fontFamily: "'Inter', sans-serif", transition: 'all 0.12s',
                    display: 'flex', alignItems: 'center', gap: '4px',
                  }}
                >
                  {isLoading ? '…' : <>Send <span style={{ fontSize: '14px', lineHeight: 1 }}>↑</span></>}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Status Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '38px', padding: '0 14px', background: '#1B3A2D', borderTop: '1px solid rgba(255,255,255,0.08)', flexShrink: 0, fontFamily: "'JetBrains Mono', monospace", fontSize: '12px' }}>
        <div style={{ display: 'flex', gap: '18px' }}>
          <span><span style={{ color: 'rgba(255,255,255,0.4)' }}>task: </span><span style={{ color: '#FFFFFF' }}>{activeTask?.title ?? '—'}</span></span>
          <span><span style={{ color: 'rgba(255,255,255,0.4)' }}>level: </span><span style={{ color: '#4CAF82' }}>{activeTask?.difficulty ?? '—'}</span></span>
          <span><span style={{ color: 'rgba(255,255,255,0.4)' }}>models: </span><span style={{ color: '#FFFFFF' }}>{allowedModels.length}</span></span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button onClick={handleRun} disabled={isRunning} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '5px', padding: '3px 12px', color: '#4CAF82', fontSize: '11px', cursor: 'pointer', fontFamily: "'JetBrains Mono', monospace", display: 'flex', alignItems: 'center', gap: '5px', fontWeight: '600' }}>
            ▶ {isRunning ? 'Running…' : 'Run'}
          </button>
          <button onClick={handleSubmit} disabled={isSubmitting} style={{ background: isSubmitting ? 'rgba(255,255,255,0.08)' : '#FFFFFF', border: 'none', borderRadius: '5px', padding: '3px 14px', color: isSubmitting ? 'rgba(255,255,255,0.3)' : '#1B3A2D', fontSize: '11px', fontWeight: '800', cursor: isSubmitting ? 'default' : 'pointer', fontFamily: "'Inter', sans-serif" }}>
            {isSubmitting ? 'Submitting…' : 'Submit All Tasks'}
          </button>
        </div>
      </div>

      {/* Run Modal */}
      {showRunModal && (
        <div onClick={e => { if (e.target === e.currentTarget) closeRunModal(); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '24px' }}>
          <div style={{
            background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px',
            width: runMode === 'html' ? 'min(980px, 95vw)' : '580px',
            height: runMode === 'html' ? 'min(82vh, 760px)' : 'auto',
            maxHeight: runMode === 'html' ? undefined : '65vh',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
            boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 16px', borderBottom: '1px solid #E2E2DA' }}>
              <span style={{ color: '#1B3A2D', fontWeight: '700', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {runMode === 'html' ? '▶ Live Preview' : '▶ Output'}
              </span>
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
                <button onClick={closeRunModal} style={{ background: 'none', border: 'none', color: '#9A9A90', cursor: 'pointer', fontSize: '20px', lineHeight: 1, padding: 0 }}>×</button>
              </div>
            </div>
            <div style={{ padding: runMode === 'html' ? '12px' : '16px', overflow: runMode === 'html' ? 'hidden' : 'auto', flex: 1 }}>
              {runMode === 'html' ? (
                htmlPreviewUrl ? (
                  <iframe title="HTML Preview" src={htmlPreviewUrl} sandbox="allow-scripts allow-same-origin" style={{ width: '100%', height: '100%', minHeight: '480px', border: '1px solid #E2E2DA', borderRadius: '10px', background: '#FFFFFF' }} />
                ) : runOutput?.error ? (
                  <pre style={{ background: '#1A1A25', border: '1px solid rgba(224,90,43,0.3)', borderRadius: '8px', padding: '12px', color: '#E05A2B', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, lineHeight: 1.6 }}>{runOutput.error}</pre>
                ) : (
                  <span style={{ color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontSize: '13px' }}>No HTML preview available.</span>
                )
              ) : isRunning ? (
                <span style={{ color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontSize: '13px' }}>Executing…</span>
              ) : runOutput ? (
                <>
                  {runOutput.output && <pre style={{ background: '#1A1A25', border: '1px solid #E2E2DA', borderRadius: '8px', padding: '12px', color: '#4CAF82', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: '0 0 10px', lineHeight: 1.6 }}>{runOutput.output}</pre>}
                  {runOutput.error && <pre style={{ background: '#1A1A25', border: '1px solid rgba(224,90,43,0.3)', borderRadius: '8px', padding: '12px', color: '#E05A2B', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, lineHeight: 1.6 }}>{runOutput.error}</pre>}
                  {!runOutput.output && !runOutput.error && <span style={{ color: '#9A9A90', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px' }}>No output.</span>}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}
