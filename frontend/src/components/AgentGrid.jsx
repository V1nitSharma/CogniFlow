import React from 'react';

const AgentGrid = ({ data, loading }) => {
  const insights = data?.insights || {};
  const demand = insights.demand || {};
  const inventory = insights.inventory || {};
  
  const agents = [
    {
      id: '01',
      name: 'Scout Agent',
      status: loading ? 'Syncing' : (data ? 'Verified' : 'Idle'),
      statusColor: 'var(--primary)',
      borderColor: 'var(--primary)',
      pulsing: loading,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 700, textTransform: 'uppercase' }}>Historical Avg</span>
            <span style={{ fontSize: '1.125rem', fontWeight: 900, color: 'white' }}>{demand.historical_avg ? demand.historical_avg.toFixed(0) : '0'}</span>
          </div>
          <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '1.5rem' }}>
            {(demand.time_series ? demand.time_series.slice(-10).map(ts => ts.actual !== undefined ? ts.actual : (ts.forecast !== undefined ? ts.forecast : 0)) : [0,0,0,0,0,0,0,0,0,0]).map((v, i) => {
               const allVals = (demand.time_series || []).map(p => p.actual !== undefined ? p.actual : (p.forecast !== undefined ? p.forecast : 0));
               const max = Math.max(...allVals, 1);
               const height = Math.min(100, (v / max) * 100);
               return <div key={i} style={{ flex: 1, background: 'var(--primary)', height: `${Math.max(10, height)}%`, opacity: 0.2 + (i*0.08), borderRadius: '1px' }} />
            })}
          </div>
        </div>
      ),
      footer: { label: 'Signal Stream', value: demand.data_source || 'Live SQL Mesh' },
    },
    {
      id: '02',
      name: 'Demand Agent',
      status: loading ? 'Inferencing' : (data ? 'Dynamic' : 'Idle'),
      statusColor: 'var(--tertiary)',
      borderColor: 'var(--tertiary)',
      pulsing: loading,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 700, textTransform: 'uppercase' }}>Forecast Confidence</span>
            <span style={{ fontSize: '1.125rem', fontWeight: 900, color: 'var(--tertiary)' }}>{demand.confidence ? (demand.confidence * 100).toFixed(0) + '%' : '0%'}</span>
          </div>
          <div style={{
            width: '100%',
            height: '6px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '99px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: demand.confidence ? `${demand.confidence * 100}%` : '0%',
              background: 'linear-gradient(to right, var(--tertiary), var(--primary))',
              boxShadow: '0 0 10px var(--tertiary)',
              transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
            }} />
          </div>
        </div>
      ),
      footer: { label: 'Target Output', value: `${(demand.forecasted_demand || 0).toFixed(0)} Units` },
    },
    {
      id: '03',
      name: 'Inventory Agent',
      status: loading ? 'Scanning' : (data ? 'Optimized' : 'Idle'),
      statusColor: 'var(--accent)',
      borderColor: 'var(--accent)',
      pulsing: loading,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 700, textTransform: 'uppercase' }}>Buffer Protocol</span>
            <span style={{ fontSize: '0.875rem', fontWeight: 900, color: 'var(--accent)' }}>
              {inventory.decision?.split(' ')[0] || 'NOMINAL'}
            </span>
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0, fontWeight: 500, lineHeight: 1.4 }}>
            {inventory.reason || 'AI-Driven Heuristics Enabled'}
          </p>
        </div>
      ),
      footer: { label: 'Actionable Delta', value: (inventory.restock_qty || 0).toFixed(0) },
    },
    {
      id: '04',
      name: 'Anomaly Agent',
      status: loading ? 'Listening' : (data ? (insights.anomaly?.is_anomaly ? 'ALERT' : 'CLEAN') : 'Idle'),
      statusColor: insights.anomaly?.is_anomaly ? 'var(--error)' : 'var(--secondary)',
      borderColor: insights.anomaly?.is_anomaly ? 'var(--error)' : 'var(--secondary)',
      pulsing: loading,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 700, textTransform: 'uppercase' }}>Risk Integrity</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 900, color: insights.anomaly?.is_anomaly ? 'var(--error)' : 'var(--secondary)', letterSpacing: '-0.02em' }}>
              {insights.anomaly?.is_anomaly ? 'OUTLIER' : 'STABLE'}
            </span>
          </div>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--on-surface-variant)', textAlign: 'right', opacity: 0.7 }}>
            {insights.anomaly?.reason || 'Verified Operational Baseline'}
          </div>
        </div>
      ),
      footer: { label: 'Stability Index', value: insights.anomaly?.is_anomaly ? 'Critical' : 'Verified' },
    },
  ];

  return (
    <section style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
      gap: '1.5rem',
      marginBottom: '3rem'
    }} className="fade-in">
      {agents.map((agent) => (
        <div
          key={agent.id}
          className="glass-card"
          style={{
            padding: '1.75rem',
            borderRadius: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
            <div>
              <span style={{
                fontSize: '0.625rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.15em',
                color: agent.statusColor,
                display: 'block',
                marginBottom: '0.4rem',
                opacity: 0.8
              }}>
                STEP {agent.id}
              </span>
              <h4 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white', letterSpacing: '-0.03em' }}>{agent.name}</h4>
            </div>
            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              padding: '0.5rem 0.8rem', 
              borderRadius: '99px', 
              border: '1px solid var(--outline)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <div
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: agent.statusColor,
                  boxShadow: `0 0 12px ${agent.statusColor}`
                }}
              />
              <span style={{
                fontSize: '0.625rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                color: 'white',
                letterSpacing: '0.05em'
              }}>
                {agent.status}
              </span>
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1 }}>
            {agent.content}
          </div>

          {/* Footer */}
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            paddingTop: '1.25rem', 
            borderTop: '1px solid var(--outline)',
            marginTop: 'auto'
          }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              {agent.footer.label}
            </span>
            <span style={{ fontSize: '0.875rem', fontWeight: 900, color: 'white' }}>
              {agent.footer.value}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
};

export default AgentGrid;
