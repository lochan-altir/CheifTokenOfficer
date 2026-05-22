'use client';

import { useState } from 'react';
import {
  Session,
  Task,
  getDefaultTasks,
  getDefaultAllowedModels,
  MODEL_CONFIGS,
  sessionKey,
  generateSessionCode,
} from '@/lib/types';

type Screen = 'form' | 'code';

export default function HRSetupPage() {
  const [screen, setScreen] = useState<Screen>('form');
  const [hrName, setHrName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [tasks, setTasks] = useState<Task[]>(getDefaultTasks());
  const [allowedModels, setAllowedModels] = useState<string[]>(getDefaultAllowedModels());
  const [modelToAdd, setModelToAdd] = useState<string>(Object.keys(MODEL_CONFIGS)[0] ?? '');
  const [expandedTask, setExpandedTask] = useState<string | null>('task-1');
  const [sessionCode, setSessionCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = () => {
    const code = generateSessionCode();
    const safeAllowedModels = allowedModels.length > 0 ? allowedModels : getDefaultAllowedModels();
    const session: Session = {
      id: code,
      hrName: hrName.trim() || 'Anonymous HR',
      companyName: companyName.trim() || 'Company',
      candidateName: candidateName.trim() || undefined,
      allowedModels: safeAllowedModels,
      tasks,
      candidateLogs: [],
      status: 'waiting',
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem(sessionKey(code), JSON.stringify(session));
    setSessionCode(code);
    setScreen('code');
  };

  const candidateURL = () =>
    typeof window !== 'undefined' ? `${window.location.origin}/editor/${sessionCode}` : `/editor/${sessionCode}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(candidateURL());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(sessionCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const updateTask = (id: string, field: keyof Task, value: string) =>
    setTasks(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));

  const addTask = () => {
    const taskId = `task-${Date.now()}`;
    setTasks((prev) => [
      ...prev,
      {
        id: taskId,
        title: 'New Task',
        description: 'Describe the task requirements for the candidate.',
        difficulty: 'Custom',
        starterCode: '',
        language: 'javascript',
      },
    ]);
    setExpandedTask(taskId);
  };

  const removeTask = (taskId: string) => {
    setTasks((prev) => {
      if (prev.length === 1) return prev;
      const next = prev.filter((task) => task.id !== taskId);
      if (expandedTask === taskId) {
        setExpandedTask(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const addAllowedModel = () => {
    if (!modelToAdd || allowedModels.includes(modelToAdd)) return;
    setAllowedModels((prev) => [...prev, modelToAdd]);
  };

  const removeAllowedModel = (modelId: string) => {
    setAllowedModels((prev) => {
      if (prev.length === 1) return prev;
      return prev.filter((id) => id !== modelId);
    });
  };

  const inputStyle = {
    width: '100%', background: '#F5F4EE',
    border: '1.5px solid #E2E2DA', borderRadius: '8px',
    padding: '9px 12px', color: '#1A1A1A',
    fontSize: '14px', fontFamily: "'Inter', sans-serif", outline: 'none',
    transition: 'border-color 0.15s',
  };

  // ── SESSION CODE SCREEN ──────────────────────────────────────
  if (screen === 'code') {
    return (
      <div style={{ minHeight: '100vh', background: '#F5F4EE', fontFamily: "'Inter', sans-serif", color: '#1A1A1A' }}>
        {/* Top bar */}
        <div style={{
          padding: '0 32px', background: '#FFFFFF',
          borderBottom: '1px solid #E2E2DA',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', height: '60px',
        }}>
          <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '9px' }}>
            <div style={{ width: '30px', height: '30px', background: '#1B3A2D', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ color: '#4CAF82', fontSize: '15px', fontWeight: '900' }}>C</span>
            </div>
            <span style={{ fontSize: '15px', fontWeight: '700', color: '#1A1A1A' }}>
              chief<span style={{ color: '#1B3A2D' }}>token</span>officer
            </span>
          </a>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4CAF82' }} />
            <span style={{ color: '#656560', fontSize: '14px' }}>Session created</span>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 24px', minHeight: 'calc(100vh - 60px)' }}>
          <div style={{ width: '100%', maxWidth: '520px' }}>

            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '7px',
                padding: '6px 14px', background: 'rgba(76,175,130,0.1)',
                border: '1px solid rgba(76,175,130,0.3)', borderRadius: '9999px',
                fontSize: '13px', color: '#2D5C45', fontWeight: '600', marginBottom: '14px',
              }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4CAF82' }} />
                Session Ready
              </div>
              <h1 style={{ fontSize: '26px', fontWeight: '800', letterSpacing: '-0.02em', margin: '0 0 8px' }}>
                Share with your candidate
              </h1>
              <p style={{ color: '#656560', fontSize: '14px', margin: 0 }}>
                Send this code or link to begin the assessment.
              </p>
            </div>

            {/* Session code card */}
            <div style={{
              background: '#FFFFFF', border: '1px solid #E2E2DA',
              borderRadius: '16px', overflow: 'hidden',
              marginBottom: '16px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
            }}>
              {/* Card header */}
              <div style={{
                padding: '12px 20px', background: '#F5F4EE',
                borderBottom: '1px solid #E2E2DA',
                display: 'flex', alignItems: 'center', gap: '8px',
              }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#E05A2B', opacity: 0.7 }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B', opacity: 0.7 }} />
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#4CAF82', opacity: 0.7 }} />
                <span style={{ marginLeft: '8px', color: '#9A9A90', fontSize: '12px', fontFamily: "'JetBrains Mono', monospace" }}>
                  session.code
                </span>
              </div>

              {/* Big code */}
              <div style={{ padding: '36px 40px', textAlign: 'center' }}>
                <div style={{ color: '#9A9A90', fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '12px', fontWeight: '600' }}>
                  Session Code
                </div>
                <div
                  onClick={handleCopyCode}
                  title="Click to copy"
                  style={{
                    fontSize: '60px', fontWeight: '700',
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#1B3A2D', letterSpacing: '0.18em',
                    cursor: 'pointer', userSelect: 'all',
                    lineHeight: 1, marginBottom: '10px',
                    transition: 'opacity 0.15s',
                  }}
                  onMouseOver={e => { e.currentTarget.style.opacity = '0.7'; }}
                  onMouseOut={e => { e.currentTarget.style.opacity = '1'; }}
                >
                  {sessionCode}
                </div>
                <div style={{ color: '#CACAC0', fontSize: '11px' }}>
                  click to copy code
                </div>
              </div>
            </div>

            {/* URL row */}
            <div style={{
              display: 'flex', gap: '8px', alignItems: 'center',
              background: '#FFFFFF', border: '1px solid #E2E2DA',
              borderRadius: '10px', padding: '10px 14px',
              marginBottom: '20px',
            }}>
              <span style={{ color: '#9A9A90', fontSize: '11px', fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap' }}>link:</span>
              <span style={{ flex: 1, color: '#656560', fontSize: '12px', fontFamily: "'JetBrains Mono', monospace", overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                /editor/{sessionCode}
              </span>
              <button
                onClick={handleCopyLink}
                style={{
                  padding: '5px 14px', flexShrink: 0,
                  background: copied ? 'rgba(76,175,130,0.1)' : '#F5F4EE',
                  border: `1px solid ${copied ? 'rgba(76,175,130,0.3)' : '#E2E2DA'}`,
                  borderRadius: '6px',
                  color: copied ? '#2D5C45' : '#656560',
                  fontSize: '12px', cursor: 'pointer',
                  fontFamily: "'Inter', sans-serif",
                  transition: 'all 0.15s', whiteSpace: 'nowrap', fontWeight: '500',
                }}
              >
                {copied ? '✓ Copied' : 'Copy Link'}
              </button>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <a
                href={`/hr/dashboard/${sessionCode}`}
                style={{
                  flex: 1, padding: '13px',
                  background: '#1B3A2D', borderRadius: '10px',
                  color: '#FFFFFF', fontSize: '14px', fontWeight: '700',
                  textDecoration: 'none', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', gap: '6px',
                }}
              >
                View Dashboard →
              </a>
              <a
                href={`/editor/${sessionCode}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: '13px 18px',
                  background: '#FFFFFF', border: '1.5px solid #E2E2DA',
                  borderRadius: '10px', color: '#656560',
                  fontSize: '13px', textDecoration: 'none',
                  display: 'flex', alignItems: 'center', gap: '5px',
                  fontWeight: '500',
                }}
              >
                Preview ↗
              </a>
            </div>

            <div style={{ marginTop: '18px', display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '12px', color: '#CACAC0' }}>
              <span>{tasks.length} task{tasks.length !== 1 ? 's' : ''}</span>
              <span>·</span>
              <span>{companyName || 'Company'}</span>
              {candidateName && <><span>·</span><span>for {candidateName}</span></>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── SETUP FORM ───────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#F5F4EE', color: '#1A1A1A', fontFamily: "'Inter', sans-serif" }}>

      {/* Top bar */}
      <div style={{
        padding: '0 32px', background: '#FFFFFF',
        borderBottom: '1px solid #E2E2DA',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: '60px',
      }}>
        <a href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '9px' }}>
          <div style={{ width: '30px', height: '30px', background: '#1B3A2D', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#4CAF82', fontSize: '15px', fontWeight: '900' }}>C</span>
          </div>
          <span style={{ fontSize: '15px', fontWeight: '700', color: '#1A1A1A' }}>
            chief<span style={{ color: '#1B3A2D' }}>token</span>officer
          </span>
        </a>
        <span style={{ color: '#9A9A90', fontSize: '13px' }}>New Assessment</span>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '40px 28px' }}>

        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em', margin: '0 0 6px' }}>Create Assessment</h1>
          <p style={{ color: '#656560', fontSize: '14px', margin: 0, lineHeight: 1.6 }}>
            Configure tasks and models for this session. Candidates only see models you allow.
          </p>
        </div>

        {/* Your details */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px', padding: '24px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '18px' }}>Your Details</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
            {[
              { label: 'Your Name', val: hrName, set: setHrName, ph: 'e.g. Sarah Chen' },
              { label: 'Company', val: companyName, set: setCompanyName, ph: 'e.g. Acme Corp' },
              { label: 'Candidate Name (optional)', val: candidateName, set: setCandidateName, ph: 'e.g. Raj Kumar' },
            ].map(({ label, val, set, ph }) => (
              <div key={label}>
                <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '6px' }}>{label}</label>
                <input
                  value={val}
                  onChange={e => set(e.target.value)}
                  placeholder={ph}
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#1B3A2D'; }}
                  onBlur={e => { e.target.style.borderColor = '#E2E2DA'; }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Allowed models */}
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '14px', padding: '24px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: '12px', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '18px' }}>Allowed Models for Candidate</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
            {allowedModels.map((modelId) => {
              const cfg = MODEL_CONFIGS[modelId as keyof typeof MODEL_CONFIGS];
              if (!cfg) return null;
              return (
                <div
                  key={modelId}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '8px',
                    background: '#F5F4EE', border: `1.5px solid ${cfg.color}`,
                    borderRadius: '9999px', padding: '5px 12px',
                  }}
                >
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: cfg.color }} />
                  <span style={{ fontSize: '13px', color: '#1A1A1A', fontWeight: '500' }}>{cfg.label}</span>
                  <span style={{ fontSize: '10px', color: cfg.color, border: `1px solid ${cfg.color}`, borderRadius: '9999px', padding: '1px 7px', fontWeight: '600' }}>{cfg.tag}</span>
                  <button
                    onClick={() => removeAllowedModel(modelId)}
                    style={{
                      background: 'none', border: 'none', color: '#9A9A90',
                      fontSize: '14px', cursor: allowedModels.length <= 1 ? 'default' : 'pointer',
                      opacity: allowedModels.length <= 1 ? 0.4 : 1, lineHeight: 1, padding: 0,
                    }}
                    disabled={allowedModels.length <= 1}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <select
              value={modelToAdd}
              onChange={(e) => setModelToAdd(e.target.value)}
              style={{ ...inputStyle, flex: 1, cursor: 'pointer' }}
            >
              {Object.entries(MODEL_CONFIGS).map(([id, cfg]) => (
                <option key={id} value={id}>{cfg.label} · {cfg.tag} · {cfg.provider}</option>
              ))}
            </select>
            <button
              onClick={addAllowedModel}
              disabled={allowedModels.includes(modelToAdd)}
              style={{
                padding: '9px 18px',
                background: allowedModels.includes(modelToAdd) ? '#F5F4EE' : '#1B3A2D',
                border: `1.5px solid ${allowedModels.includes(modelToAdd) ? '#E2E2DA' : '#1B3A2D'}`,
                borderRadius: '8px',
                color: allowedModels.includes(modelToAdd) ? '#9A9A90' : '#FFFFFF',
                fontSize: '13px', fontWeight: '600',
                cursor: allowedModels.includes(modelToAdd) ? 'default' : 'pointer',
              }}
            >
              + Add Model
            </button>
          </div>
        </div>

        {/* Tasks */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <div style={{ fontSize: '12px', color: '#9A9A90', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600' }}>Assessment Tasks</div>
            <button
              onClick={addTask}
              style={{
                background: '#FFFFFF', border: '1.5px solid #E2E2DA',
                borderRadius: '8px', color: '#656560',
                fontSize: '13px', padding: '6px 14px', cursor: 'pointer',
                fontWeight: '500',
              }}
            >
              + Add Task
            </button>
          </div>

          {tasks.map((task) => {
            const isOpen = expandedTask === task.id;
            return (
              <div
                key={task.id}
                style={{
                  background: '#FFFFFF', border: '1px solid #E2E2DA',
                  borderRadius: '12px', marginBottom: '10px', overflow: 'hidden',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                <button
                  onClick={() => setExpandedTask(isOpen ? null : task.id)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '14px 18px', background: 'none', border: 'none',
                    cursor: 'pointer', textAlign: 'left',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#1A1A1A' }}>{task.title}</div>
                    <div style={{ fontSize: '12px', color: '#9A9A90', marginTop: '2px' }}>
                      {task.difficulty || 'Level not set'}
                    </div>
                  </div>
                  <span
                    onClick={(e) => { e.stopPropagation(); removeTask(task.id); }}
                    style={{ color: tasks.length <= 1 ? '#E2E2DA' : '#CACAC0', fontSize: '18px', cursor: tasks.length <= 1 ? 'default' : 'pointer', padding: '0 4px', lineHeight: 1 }}
                  >
                    ×
                  </span>
                  <span style={{ color: '#9A9A90', fontSize: '12px' }}>{isOpen ? '▾' : '▸'}</span>
                </button>

                {isOpen && (
                  <div style={{ padding: '0 18px 20px', borderTop: '1px solid #F5F4EE' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px', marginBottom: '12px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '5px' }}>Title</label>
                        <input value={task.title} onChange={e => updateTask(task.id, 'title', e.target.value)}
                          style={inputStyle}
                          onFocus={e => { e.target.style.borderColor = '#1B3A2D'; }} onBlur={e => { e.target.style.borderColor = '#E2E2DA'; }} />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '5px' }}>Level</label>
                        <input value={task.difficulty} onChange={e => updateTask(task.id, 'difficulty', e.target.value)}
                          placeholder="e.g. Junior, Mid, Senior, L4"
                          style={inputStyle}
                          onFocus={e => { e.target.style.borderColor = '#1B3A2D'; }} onBlur={e => { e.target.style.borderColor = '#E2E2DA'; }} />
                      </div>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '5px' }}>Description</label>
                      <textarea value={task.description} onChange={e => updateTask(task.id, 'description', e.target.value)} rows={2}
                        style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
                        onFocus={e => { e.target.style.borderColor = '#1B3A2D'; }} onBlur={e => { e.target.style.borderColor = '#E2E2DA'; }} />
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '5px' }}>Language</label>
                      <select value={task.language} onChange={e => updateTask(task.id, 'language', e.target.value)}
                        style={{ ...inputStyle, cursor: 'pointer' }}>
                        <option value="html">HTML</option>
                        <option value="javascript">JavaScript</option>
                        <option value="typescript">TypeScript</option>
                        <option value="python">Python</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', color: '#656560', fontWeight: '500', marginBottom: '5px' }}>
                        Starter Code <span style={{ color: '#CACAC0' }}>(optional)</span>
                      </label>
                      <textarea value={task.starterCode} onChange={e => updateTask(task.id, 'starterCode', e.target.value)} rows={6}
                        style={{ ...inputStyle, background: '#1A1A25', color: '#E8E8F0', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', resize: 'vertical', lineHeight: '1.6' }}
                        onFocus={e => { e.target.style.borderColor = '#1B3A2D'; }} onBlur={e => { e.target.style.borderColor = '#E2E2DA'; }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          style={{
            width: '100%', padding: '15px',
            background: '#1B3A2D', border: 'none',
            borderRadius: '10px', color: '#FFFFFF',
            fontSize: '15px', fontWeight: '700',
            cursor: 'pointer', fontFamily: "'Inter', sans-serif",
            letterSpacing: '0.01em', transition: 'all 0.15s',
            boxShadow: '0 4px 16px rgba(27,58,45,0.2)',
          }}
          onMouseOver={e => { e.currentTarget.style.background = '#2D5C45'; }}
          onMouseOut={e => { e.currentTarget.style.background = '#1B3A2D'; }}
        >
          Generate Session →
        </button>
      </div>
    </div>
  );
}
