'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Session, sessionKey } from '@/lib/types';

export default function CandidatePage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = (params.sessionId as string).toUpperCase();
  const [screen, setScreen] = useState<'loading' | 'not-found' | 'active' | 'submitted'>('loading');
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(sessionKey(sessionId));
    if (!stored) {
      setScreen('not-found');
      return;
    }
    const parsed = JSON.parse(stored) as Session;
    setSession(parsed);
    if (parsed.status === 'submitted') {
      setScreen('submitted');
      return;
    }
    setScreen('active');
  }, [sessionId]);

  useEffect(() => {
    if (screen === 'active') {
      router.replace(`/editor/${sessionId}`);
    }
  }, [screen, router, sessionId]);

  if (screen === 'loading') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: '#F5F4EE' }}>
        <div style={{ width: '32px', height: '32px', border: '2.5px solid #1B3A2D', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (screen === 'not-found') {
    return (
      <div style={{ minHeight: '100vh', background: '#F5F4EE', color: '#1A1A1A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", padding: '24px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
          <div style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', color: '#1A1A1A' }}>Session not found</div>
          <p style={{ color: '#656560', fontSize: '14px', marginBottom: '20px' }}>Check your session code and try again.</p>
          <a href="/" style={{ color: '#1B3A2D', textDecoration: 'none', fontSize: '14px', fontWeight: '600', border: '1.5px solid #1B3A2D', padding: '9px 20px', borderRadius: '9999px' }}>
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  if (screen === 'active') {
    return null;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F5F4EE', color: '#1A1A1A', fontFamily: "'Inter', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '520px', background: '#FFFFFF', border: '1px solid #E2E2DA', borderRadius: '20px', padding: '40px', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '9999px', border: '1px solid rgba(76,175,130,0.3)', background: 'rgba(76,175,130,0.08)', color: '#2D5C45', fontSize: '12px', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '20px', fontWeight: '700' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4CAF82' }} />
          Submitted
        </div>

        <h1 style={{ margin: '0 0 10px', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.02em', color: '#1A1A1A' }}>
          Assessment submitted
        </h1>
        <p style={{ color: '#656560', fontSize: '14px', lineHeight: 1.65, margin: '0 0 24px' }}>
          Your response has been recorded successfully.
          <br />
          Results and evaluation are shared only with the hiring team.
        </p>

        <div style={{ background: '#F5F4EE', border: '1px solid #E2E2DA', borderRadius: '10px', padding: '12px 16px', marginBottom: '24px', display: 'inline-flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ color: '#9A9A90', fontSize: '11px', fontFamily: "'JetBrains Mono', monospace", fontWeight: '500' }}>Session</span>
          <span style={{ color: '#1B3A2D', fontSize: '14px', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.08em', fontWeight: '700' }}>{sessionId}</span>
          {session?.companyName && (
            <>
              <span style={{ color: '#E2E2DA' }}>·</span>
              <span style={{ color: '#656560', fontSize: '13px' }}>{session.companyName}</span>
            </>
          )}
        </div>

        <div>
          <a
            href="/"
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              padding: '12px 24px', borderRadius: '9999px',
              background: '#1B3A2D', color: '#FFFFFF',
              textDecoration: 'none', fontSize: '14px', fontWeight: '700',
              boxShadow: '0 4px 16px rgba(27,58,45,0.2)',
            }}
          >
            Back to Home
          </a>
        </div>
      </div>
    </div>
  );
}
