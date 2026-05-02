import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const agentsList = [
  { id: 'scout', name: 'Scout Agent', key: 'Scout' },
  { id: 'demand', name: 'Demand Agent', key: 'Demand' },
  { id: 'inventory', name: 'Inventory Agent', key: 'Inventory' },
  { id: 'recommend', name: 'Recommend Agent', key: 'Recommendation' },
  { id: 'anomaly', name: 'Anomaly Agent', key: 'Anomaly' }
];

const formatTimeAgo = (isoStr) => {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

const AgentStatusBar = () => {
  const [agentStatus, setAgentStatus] = useState({});
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [agentMemories, setAgentMemories] = useState({});
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch('http://localhost:8001/api/agent-status');
      if (res.ok) {
        const data = await res.json();
        setAgentStatus(data);
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching agent status:', err);
      setError('Connection lost');
    }
  };

  const fetchMemory = async (agentKey) => {
    try {
      const res = await fetch(`http://localhost:8001/api/agent-memory/${agentKey}?limit=5`);
      if (res.ok) {
        const data = await res.json();
        setAgentMemories(prev => ({ ...prev, [agentKey]: data }));
      }
    } catch (err) {
      console.error('Error fetching agent memories:', err);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleAgentClick = (agentKey) => {
    if (expandedAgent === agentKey) {
      setExpandedAgent(null);
    } else {
      setExpandedAgent(agentKey);
      fetchMemory(agentKey);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0 0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-secondary)' }}>
          Agent Status
        </h3>
        {error && <span style={{ fontSize: '0.6rem', color: 'var(--alert-red)' }}>{error}</span>}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {agentsList.map((agent) => {
          const info = agentStatus[agent.key] || agentStatus[agent.name] || {};
          const status = info.status || 'idle';
          const isExpanded = expandedAgent === agent.key;
          const memories = agentMemories[agent.key] || [];

          return (
            <div key={agent.id} style={{
              background: 'var(--background-light)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '0.75rem',
              padding: '0.75rem 0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onClick={() => handleAgentClick(agent.key)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: status === 'running' ? '#F5A623' : status === 'error' ? '#E54D4D' : '#1DB887',
                    boxShadow: `0 0 10px ${status === 'running' ? '#F5A623' : status === 'error' ? '#E54D4D' : '#1DB887'}40`
                  }} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{agent.name}</span>
                </div>
                <span style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', textTransform: 'capitalize', fontWeight: 600 }}>
                  {status}
                </span>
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
                      padding: '0.6rem',
                      background: 'var(--background-mid)',
                      borderRadius: '0.5rem',
                      fontSize: '0.65rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.4,
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem'
                    }}>
                      {memories.length === 0 ? (
                        <div>No recent memory logs available</div>
                      ) : (
                        memories.map((m, idx) => (
                          <div key={m.id || idx} style={{ borderBottom: idx < memories.length - 1 ? '1px dashed var(--border-subtle)' : 'none', paddingBottom: '0.25rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, alignItems: 'center' }}>
                              <span style={{
                                padding: '1px 5px',
                                borderRadius: '4px',
                                background: m.confidence_score >= 0.8 ? '#1DB88720' : m.confidence_score >= 0.5 ? '#F5A62320' : '#E54D4D20',
                                color: m.confidence_score >= 0.8 ? '#1DB887' : m.confidence_score >= 0.5 ? '#F5A623' : '#E54D4D',
                                fontSize: '0.6rem'
                              }}>
                                Score: {m.confidence_score}
                              </span>
                              <span style={{ fontSize: '0.6rem' }}>{formatTimeAgo(m.timestamp)}</span>
                              <span>{m.was_correct ? '✔️' : '❌'}</span>
                            </div>
                            <div style={{ wordBreak: 'break-word', marginTop: '0.25rem' }}>
                              {m.output_summary ? (m.output_summary.length > 60 ? m.output_summary.substring(0, 57) + '...' : m.output_summary) : 'No summary'}
                            </div>
                          </div>
                        ))
                      )}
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
