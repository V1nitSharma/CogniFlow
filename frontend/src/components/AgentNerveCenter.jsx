import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const agentsList = [
  { id: 'scout', name: 'Scout — data ingest', key: 'Scout' },
  { id: 'demand', name: 'Demand — forecast engine', key: 'Demand' },
  { id: 'inventory', name: 'Inventory — health manager', key: 'Inventory' },
  { id: 'recommend', name: 'Recommend — bundles', key: 'Recommendation' },
  { id: 'anomaly', name: 'Anomaly — radar scan', key: 'Anomaly' }
];

const formatTimeAgo = (isoStr) => {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const AgentNerveCenter = () => {
  const [agentStatus, setAgentStatus] = useState({});
  const [expandedAgent, setExpandedAgent] = useState(null);
  const [agentMemories, setAgentMemories] = useState({});

  const fetchStatus = async () => {
    try {
      const res = await fetch('http://localhost:8001/api/agent-status', {
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      if (res.ok) {
        const data = await res.json();
        setAgentStatus(data);
      }
    } catch (err) {
      console.error('Error fetching status:', err);
    }
  };

  const fetchMemory = async (agentKey) => {
    try {
      const res = await fetch(`http://localhost:8001/api/agent-memory/${agentKey}?limit=3`, {
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      if (res.ok) {
        const data = await res.json();
        setAgentMemories(prev => ({ ...prev, [agentKey]: data }));
      }
    } catch (err) {
      console.error('Error fetching memory logs:', err);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <style>{`
        @keyframes pulse-ring {
          0% { transform: scale(0.65); opacity: 0.9; }
          50% { opacity: 0.45; }
          100% { transform: scale(1.4); opacity: 0; }
        }
      `}</style>
      <div>
        <h4 style={{ fontSize: '0.675rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-secondary)', margin: 0 }}>
          Agent Nerve Center
        </h4>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {agentsList.map((agent) => {
          const info = agentStatus[agent.key] || agentStatus[agent.name] || {};
          const status = info.status || 'idle';
          const isExpanded = expandedAgent === agent.key;
          const memories = agentMemories[agent.key] || [];

          let statusColor = 'var(--accent-teal)';
          if (status === 'running') statusColor = 'var(--accent-amber)';
          if (status === 'error') statusColor = 'var(--accent-red)';

          return (
            <div key={agent.id} style={{
              background: 'var(--bg-mid)',
              border: '1px solid rgba(255, 255, 255, 0.03)',
              borderRadius: '10px',
              padding: '0.65rem 0.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onClick={() => handleAgentClick(agent.key)}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ position: 'relative', width: '8px', height: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{
                      position: 'absolute',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: statusColor,
                      animation: 'pulse-ring 1.5s infinite ease-out'
                    }} />
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: statusColor,
                    }} />
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-primary)' }}>{agent.name}</span>
                  </div>
                </div>

                <span style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  {status}
                </span>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: 'hidden', marginTop: '0.4rem' }}
                  >
                    <div style={{
                      padding: '0.5rem',
                      background: 'var(--bg-surface)',
                      borderRadius: '8px',
                      fontSize: '0.65rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.4,
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem'
                    }}>
                      {memories.length === 0 ? (
                        <div style={{ fontStyle: 'italic' }}>No recent memory logs available</div>
                      ) : (
                        memories.map((m, idx) => (
                          <div key={m.id || idx} style={{ borderBottom: idx < memories.length - 1 ? '1px dashed rgba(255, 255, 255, 0.05)' : 'none', paddingBottom: '0.25rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, alignItems: 'center' }}>
                              <span style={{
                                padding: '1px 4px',
                                borderRadius: '4px',
                                background: m.confidence_score >= 0.8 ? 'rgba(29, 184, 135, 0.15)' : m.confidence_score >= 0.5 ? 'rgba(245, 166, 35, 0.15)' : 'rgba(229, 77, 77, 0.15)',
                                color: m.confidence_score >= 0.8 ? 'var(--accent-teal)' : m.confidence_score >= 0.5 ? 'var(--accent-amber)' : 'var(--accent-red)',
                                fontSize: '0.55rem'
                              }}>
                                Score: {m.confidence_score}
                              </span>
                              <span>{m.was_correct ? '✔️' : '❌'}</span>
                            </div>
                            <div style={{ wordBreak: 'break-word', marginTop: '0.2rem', color: 'var(--text-primary)' }}>
                              {m.output_summary ? (m.output_summary.length > 55 ? m.output_summary.substring(0, 52) + '...' : m.output_summary) : 'No summary'}
                            </div>
                            <div style={{ fontSize: '0.55rem', color: 'var(--text-tertiary)', textAlign: 'right' }}>{formatTimeAgo(m.timestamp)}</div>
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

export default AgentNerveCenter;
