import React, { useEffect, useRef } from 'react';

const PipelineLogs = ({ data, loading }) => {
  const logRef = useRef(null);
  
  const reasoning = data?.insights?.reasoning || [];
  
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [reasoning, loading]);

  return (
    <section style={{
      background: 'var(--surface)',
      borderRadius: '1.25rem',
      overflow: 'hidden',
      border: '1px solid var(--outline)',
      boxShadow: 'var(--shadow-md)'
    }}>
      {/* Terminal header */}
      <div style={{
        background: 'rgba(255,255,255,0.02)',
        padding: '1rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--outline)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} />
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b' }} />
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
          <span style={{
            marginLeft: '1rem',
            fontSize: '0.625rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: 'var(--on-surface-variant)',
          }}>
            CogniFlow Agentic Reasoning Engine
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: loading ? 'var(--accent)' : 'var(--secondary)', boxShadow: loading ? '0 0 8px var(--accent)' : '0 0 8px var(--secondary)' }}></div>
          <span style={{ fontSize: '0.625rem', fontFamily: 'monospace', color: 'var(--on-surface-variant)', fontWeight: 700 }}>
            {loading ? 'PROCESSING...' : 'READY'}
          </span>
        </div>
      </div>

      {/* Log entries */}
      <div
        ref={logRef}
        style={{
          padding: '1.5rem',
          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          fontSize: '0.75rem',
          lineHeight: 1.8,
          maxHeight: '300px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          background: 'rgba(0,0,0,0.2)'
        }}
      >
        {loading ? (
          <div style={{ color: 'var(--primary)', opacity: 0.8 }}>
            [SYSTEM] Initiating Agentic Workflow for SKU_{data?.product_id || 'NULL'}...
          </div>
        ) : reasoning.length === 0 ? (
          <div style={{ color: 'var(--on-surface-variant)', opacity: 0.5 }}>
            [IDLE] Awaiting product selection for pipeline analysis.
          </div>
        ) : (
          reasoning.map((msg, i) => (
            <div
              key={i}
              className="fade-in"
              style={{ display: 'flex', gap: '1rem', color: 'var(--on-surface-variant)' }}
            >
              <span style={{ color: 'var(--primary)', flexShrink: 0, fontWeight: 700 }}>[EXEC_{i+1}]</span>
              <span style={{ color: 'white', fontWeight: 500 }}>
                {msg}
              </span>
            </div>
          ))
        )}
        {!loading && reasoning.length > 0 && (
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>[SUCCESS]</span>
            <span style={{ color: 'var(--secondary)', opacity: 0.8 }}>Pipeline analysis complete. Intelligence synchronized.</span>
          </div>
        )}
        
        {/* Blinking cursor */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
          <span style={{ color: 'var(--primary)' }}>[&gt;]</span>
          <span style={{ color: 'var(--primary)', animation: 'pulse-ring 1s ease infinite' }}>_</span>
        </div>
      </div>
    </section>
  );
};

export default PipelineLogs;
