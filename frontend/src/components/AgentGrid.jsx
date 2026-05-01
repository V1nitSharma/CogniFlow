import React from 'react';
import { motion } from 'framer-motion';
import { Radar, Activity, Box, Zap, CheckCircle2, ShieldCheck } from 'lucide-react';

const AgentGrid = ({ data, loading }) => {
  const insights = data?.insights || {};
  const demand = insights.demand || {};
  const inventory = insights.inventory || {};
  
  const agents = [
    {
      id: '01',
      name: 'Scout Agent',
      icon: Radar,
      status: loading ? 'Processing' : (data ? 'Completed' : 'Idle'),
      statusColor: 'var(--secondary)',
      borderColor: 'var(--primary)',
      pulsing: loading,
      statusIcon: !loading && data ? CheckCircle2 : null,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>Historical Avg</span>
            <span style={{ fontSize: '1rem', fontWeight: 900 }}>{demand.historical_avg ? demand.historical_avg.toFixed(1) : '--'}</span>
          </div>
          <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '1.5rem' }}>
            {(demand.time_series ? demand.time_series.slice(-10).map(ts => ts.sales || 0) : [5, 8, 4, 12, 10, 6, 9]).map((v, i) => (
              <motion.div 
                key={i} 
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(20, (v/20)*100)}%` }}
                style={{ flex: 1, background: 'var(--primary)', opacity: 0.3 + (i*0.05), borderRadius: '1px' }} 
              />
            ))}
          </div>
        </div>
      ),
      footer: { label: 'Data Source', value: 'SQL Feature Layer', valueColor: 'var(--on-surface)' },
    },
    {
      id: '02',
      name: 'Demand Agent',
      icon: Activity,
      status: loading ? 'Analyzing' : (data ? 'Completed' : 'Idle'),
      statusColor: '#4ade80',
      borderColor: '#4ade80',
      pulsing: loading,
      statusIcon: !loading && data ? CheckCircle2 : null,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
           <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>AI Confidence</span>
            <span style={{ fontSize: '1rem', fontWeight: 900, color: '#4ade80' }}>{demand.confidence ? (demand.confidence * 100).toFixed(1) + '%' : '--'}</span>
          </div>
          <div style={{
            width: '100%',
            height: '6px',
            background: 'var(--surface-container-highest)',
            borderRadius: '99px',
            overflow: 'hidden',
          }}>
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: demand.confidence ? `${demand.confidence * 100}%` : '0%' }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{
                height: '100%',
                background: 'linear-gradient(to right, #4ade80, var(--primary))',
              }} 
            />
          </div>
        </div>
      ),
      footer: { label: 'Forecasted Units', value: demand.forecasted_demand ? demand.forecasted_demand.toFixed(1) : '--', valueColor: 'var(--on-surface)' },
    },
    {
      id: '03',
      name: 'Inventory Agent',
      icon: Box,
      status: loading ? 'Scanning' : (data ? 'Completed' : 'Idle'),
      statusColor: '#facc15',
      borderColor: '#facc15',
      pulsing: loading,
      statusIcon: !loading && data ? CheckCircle2 : null,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>Stock Position</span>
            <span style={{ fontSize: '1rem', fontWeight: 900, color: '#facc15' }}>STABLE</span>
          </div>
          <p style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', margin: 0, opacity: 0.8 }}>
            Running ROP Formula: (Avg Demand × Lead Time) + Safety Stock
          </p>
        </div>
      ),
      footer: { label: 'Target Action', value: inventory.decision || '--', valueColor: inventory.decision?.includes('INCREASE') ? 'var(--error)' : '#facc15' },
    },
    {
      id: '04',
      name: 'Decision Agent',
      icon: Zap,
      status: loading ? 'Orchestrating' : (data ? 'Finalized' : 'Idle'),
      statusColor: '#fb7185',
      borderColor: '#fb7185',
      pulsing: loading,
      statusIcon: !loading && data ? ShieldCheck : null,
      content: (
        <div style={{ height: '4.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '0.25rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>ORDER QTY</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#fb7185', letterSpacing: '-0.02em' }}>
              {inventory.restock_qty || '0'}
            </span>
          </div>
          <div style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--outline)', textAlign: 'right' }}>UNITS TO SHIP</div>
        </div>
      ),
      footer: { label: 'Risk Protocol', value: 'Active', valueColor: '#4ade80' },
    },
  ];
  return (
    <section style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '1.5rem',
    }}>
      {agents.map((agent, index) => {
        const Icon = agent.icon;
        const StatusIcon = agent.statusIcon;
        return (
          <motion.div
            key={agent.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ y: -4, background: 'var(--surface-container-high)' }}
            style={{
              background: 'var(--surface-container-low)',
              padding: '1.5rem',
              borderRadius: '0.75rem',
              borderLeft: `4px solid ${agent.borderColor}`,
              position: 'relative',
              overflow: 'hidden',
              cursor: 'default',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
              <div>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  color: 'var(--outline)',
                  display: 'block',
                  marginBottom: '0.25rem',
                }}>
                  Agent {agent.id}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Icon size={18} color={agent.borderColor} />
                  <h4 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--on-surface)' }}>{agent.name}</h4>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {agent.pulsing ? (
                  <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [1, 0.6, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: agent.statusColor,
                    }}
                  />
                ) : StatusIcon ? (
                  <StatusIcon size={16} color={agent.statusColor} />
                ) : null}
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: agent.statusColor,
                }}>
                  {agent.status}
                </span>
              </div>
            </div>

            {/* Content */}
            {agent.content}

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.625rem', color: 'var(--outline)', fontWeight: 500 }}>
                {agent.footer.label}
              </span>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: agent.footer.valueColor }}>
                {agent.footer.value}
              </span>
            </div>
          </motion.div>
        );
      })}
    </section>
  );
};

export default AgentGrid;
