import React from 'react';
import SkeletonLoader from './SkeletonLoader';

const ExplainabilityPanel = ({ isOpen, data, loading }) => {
  // Use either the real SHAP/explainability data from backend or dynamic fallback
  const shapFeatures = data?.insights?.explainability?.shap_features || [];
  const logs = data?.insights?.decision_log || [];

  return (
    <div style={{
      width: '340px',
      height: '100vh',
      background: 'var(--bg-mid)',
      borderLeft: '1px solid rgba(255, 255, 255, 0.05)',
      padding: '2rem 1.25rem',
      display: isOpen ? 'flex' : 'none',
      flexDirection: 'column',
      gap: '1.75rem',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: 'var(--card-shadow)',
      overflowY: 'auto'
    }}>
      <div>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
          Decision Explainability
        </h3>
        <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
          Interpretable AI Drivers via SHAP Waterfall
        </p>
      </div>

      {/* SHAP section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: 0, textTransform: 'uppercase' }}>
          SHAP Drivers
        </h4>
        
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <SkeletonLoader height="22px" />
            <SkeletonLoader height="22px" />
            <SkeletonLoader height="22px" />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {shapFeatures.length > 0 ? (
              shapFeatures.map((f, idx) => {
                const val = f.value || f.impact || 0;
                const isPos = val >= 0;
                const pct = Math.min(100, Math.abs(val) * 120);

                return (
                  <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{f.feature || f.name}</span>
                      <span style={{ color: isPos ? 'var(--accent-teal)' : 'var(--accent-red)', fontWeight: 700 }}>
                        {isPos ? '+' : ''}{(val * 100).toFixed(0)}%
                      </span>
                    </div>
                    
                    {/* Progress bar */}
                    <div style={{ width: '100%', background: 'var(--bg-surface)', height: '6px', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
                      <div style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: isPos ? 'var(--accent-teal)' : 'var(--accent-red)',
                        borderRadius: '3px',
                        transition: 'width 1s ease-in-out'
                      }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', fontWeight: 600 }}>
                Select a product to view AI drivers
              </div>
            )}
          </div>
        )}
      </div>

      {/* Decision logs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: 0, textTransform: 'uppercase' }}>
          Model Decision Logs
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {logs.length > 0 ? (
            logs.map((log, i) => (
              <div key={i} style={{ background: 'var(--bg-surface)', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.03)', fontSize: '0.675rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {log}
              </div>
            ))
          ) : (
            <div style={{ background: 'var(--bg-surface)', padding: '0.75rem', borderRadius: '8px', color: 'var(--text-tertiary)', fontSize: '0.7rem' }}>
              Waiting for agent activity...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExplainabilityPanel;
