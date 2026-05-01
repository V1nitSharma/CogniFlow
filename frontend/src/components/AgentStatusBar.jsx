import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const agents = [
  { id: 'scout', name: 'Scout Agent', color: '#60a5fa' },
  { id: 'demand', name: 'Demand Agent', color: '#7C6EE6' },
  { id: 'inventory', name: 'Inventory Agent', color: '#1DB887' },
  { id: 'recommend', name: 'Recommend Agent', color: '#F5A623' },
  { id: 'anomaly', name: 'Anomaly Agent', color: '#E54D4D' }
];

const AgentStatusBar = ({ statusData = {} }) => {
  const [expandedAgent, setExpandedAgent] = React.useState(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem', padding: '0 0.75rem' }}>
      <h3 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-secondary)' }}>
        Agent Status
      </h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {agents.map((agent) => {
          const status = statusData[agent.id]?.status || 'idle';
          const lastRun = statusData[agent.id]?.lastRun || '2.1s ago';
          const isExpanded = expandedAgent === agent.id;
          
          return (
            <div key={agent.id} style={{
              background: 'var(--background-light)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '0.75rem',
              padding: '0.8rem 1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onClick={() => setExpandedAgent(isExpanded ? null : agent.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: status === 'running' ? 'var(--warning-amber)' : status === 'error' ? 'var(--alert-red)' : 'var(--accent-teal)',
                    boxShadow: `0 0 10px ${status === 'running' ? 'var(--warning-amber)' : status === 'error' ? 'var(--alert-red)' : 'var(--accent-teal)'}40`
                  }} className={status === 'running' ? 'agent-pulse' : ''} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{agent.name}</span>
                </div>
                <span style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{lastRun}</span>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: 'hidden', marginTop: '0.5rem' }}
                  >
                    <div style={{ 
                      padding: '0.75rem', 
                      background: 'var(--background-mid)', 
                      borderRadius: '0.5rem',
                      fontSize: '0.65rem',
                      fontFamily: "'JetBrains Mono', monospace",
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5,
                      border: '1px solid var(--border-subtle)'
                    }}>
                      <span style={{ color: 'var(--accent-purple)' }}>[LOG]</span> {status === 'idle' ? `Standing by for commands...` : `Analyzing market volatility...`}
                      <br />
                      <span style={{ color: 'var(--accent-teal)' }}>[LAT]</span> 42ms
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AgentStatusBar;
