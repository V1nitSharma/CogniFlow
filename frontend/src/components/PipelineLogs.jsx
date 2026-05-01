import React, { useState, useEffect, useRef } from 'react';

const initialLogs = [
  { time: '14:20:01', level: 'INF', color: 'var(--primary)', msg: 'Scout Agent initialized. Scanning 42 global retail marketplaces.' },
  { time: '14:20:05', level: 'INF', color: 'var(--primary)', msg: 'Demand Agent cross-referencing CSV ingestion with seasonal social trends.' },
  { time: '14:21:12', level: 'SUC', color: 'var(--secondary)', msg: 'Pattern Match Found: "Gaming peripheral surge in Northeast Region" (Confidence 0.94).' },
  { time: '14:22:45', level: 'WRN', color: 'var(--tertiary)', msg: 'Inventory Agent reports SKU-4921 below critical safety threshold (4.2 days remaining).' },
  { time: '14:23:10', level: 'INF', color: 'var(--primary)', msg: 'Decision Agent calculating optimal restock batch size for SKU-4921...' },
];

const liveLogs = [
  { level: 'INF', color: 'var(--primary)', msg: 'Scout Agent re-scanning Northeast Region marketplaces for price fluctuations.' },
  { level: 'SUC', color: 'var(--secondary)', msg: 'Demand spike confirmed. Confidence elevated to 0.97.' },
  { level: 'WRN', color: 'var(--tertiary)', msg: 'SKU-8833 approaching reorder point. Estimated 6.1 days remaining.' },
  { level: 'INF', color: 'var(--primary)', msg: 'Pipeline sync complete. Next analysis cycle in 60 seconds.' },
  { level: 'SUC', color: 'var(--secondary)', msg: 'Restock order for SKU-4921 queued. Awaiting final approval.' },
];

const PipelineLogs = () => {
  const [logs, setLogs] = useState(initialLogs);
  const [liveIdx, setLiveIdx] = useState(0);
  const logRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const newLog = liveLogs[liveIdx % liveLogs.length];
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
      setLogs((prev) => [...prev.slice(-20), { ...newLog, time }]);
      setLiveIdx((i) => i + 1);
    }, 3500);
    return () => clearInterval(interval);
  }, [liveIdx]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <section style={{
      background: 'var(--surface-container-low)',
      borderRadius: '1rem',
      overflow: 'hidden',
      border: '1px solid rgba(66,71,84,0.15)',
    }}>
      {/* Terminal header */}
      <div style={{
        background: 'var(--surface-container-low)',
        padding: '0.75rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(66,71,84,0.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'rgba(255,180,171,0.25)', border: '1px solid rgba(255,180,171,0.5)', display: 'inline-block' }} />
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'rgba(255,185,95,0.25)', border: '1px solid rgba(255,185,95,0.5)', display: 'inline-block' }} />
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'rgba(68,226,205,0.25)', border: '1px solid rgba(68,226,205,0.5)', display: 'inline-block' }} />
          <span style={{
            marginLeft: '1rem',
            fontSize: '0.625rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.2em',
            color: 'var(--outline)',
          }}>
            CogniFlow Pipeline Logs
          </span>
        </div>
        <span style={{ fontSize: '0.625rem', fontFamily: 'monospace', color: 'var(--outline)' }}>
          Instance: Oracle-A7
        </span>
      </div>

      {/* Log entries */}
      <div
        ref={logRef}
        style={{
          padding: '1.5rem',
          fontFamily: 'monospace',
          fontSize: '0.6875rem',
          lineHeight: 1.8,
          maxHeight: '220px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        {logs.map((log, i) => (
          <div
            key={i}
            className="log-entry"
            style={{ display: 'flex', gap: '1rem', color: log.color === 'var(--primary)' ? undefined : log.color }}
          >
            <span style={{ color: log.color, flexShrink: 0 }}>[{log.time}]</span>
            <span style={{ color: log.level === 'INF' ? 'var(--on-surface-variant)' : log.color }}>
              {log.level}: {log.msg}
            </span>
          </div>
        ))}
        {/* Blinking cursor */}
        <div style={{ display: 'flex', gap: '1rem' }}>
          <span style={{ color: 'var(--primary)' }}>[&gt;]</span>
          <span style={{ color: 'var(--outline)', animation: 'pulse-ring 1s ease infinite' }}>█</span>
        </div>
      </div>
    </section>
  );
};

export default PipelineLogs;
