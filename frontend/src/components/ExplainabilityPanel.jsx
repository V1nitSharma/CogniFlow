import React from 'react';
import { motion } from 'framer-motion';
import { Info, Cpu } from 'lucide-react';

const ExplainabilityPanel = ({ isOpen, data }) => {
  const shapFeatures = [
    { label: 'Unit Price', value: 42, type: 'pos' },
    { label: 'Day of Week', value: 28, type: 'pos' },
    { label: 'Current Stock', value: -12, type: 'neg' },
    { label: 'Region Signal', value: 8, type: 'pos' },
    { label: 'Promo Active', value: 15, type: 'pos' },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: isOpen ? 320 : 0, opacity: isOpen ? 1 : 0 }}
      style={{
        height: '100vh',
        background: 'var(--background-mid)',
        borderLeft: '1px solid var(--border-subtle)',
        overflow: 'hidden',
        position: 'sticky',
        top: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ width: 320, padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ padding: '0.5rem', background: 'rgba(124, 110, 230, 0.1)', borderRadius: '0.5rem', color: 'var(--accent-purple)' }}>
            <Cpu size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>Explainability</h3>
            <p style={{ fontSize: '0.625rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Decision Drivers</p>
          </div>
        </header>

        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>SHAP Waterfall</h4>
            <Info size={14} style={{ color: 'var(--text-secondary)' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {shapFeatures.map((feat, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.625rem', fontWeight: 600 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{feat.label}</span>
                  <span style={{ color: feat.type === 'pos' ? 'var(--accent-teal)' : 'var(--alert-red)' }}>
                    {feat.type === 'pos' ? '+' : ''}{feat.value}%
                  </span>
                </div>
                <div style={{ height: '6px', background: 'var(--background-light)', borderRadius: 3, overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.abs(feat.value)}%` }}
                    transition={{ delay: i * 0.1, duration: 0.8 }}
                    style={{ 
                      height: '100%', 
                      background: feat.type === 'pos' ? 'var(--accent-teal)' : 'var(--alert-red)',
                      boxShadow: `0 0 10px ${feat.type === 'pos' ? 'rgba(29, 184, 135, 0.3)' : 'rgba(229, 77, 77, 0.3)'}`
                    }} 
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ marginTop: 'auto', background: 'rgba(255,255,255,0.02)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid var(--border-subtle)' }}>
          <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>Agent Reasoning</h4>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            "The model is prioritizing <strong>Unit Price</strong> and <strong>Seasonality</strong>. The recent spike in demand is 85% correlated with regional marketing efforts. We recommend maintaining current stock levels despite the price increase."
          </p>
        </section>
      </div>
    </motion.aside>
  );
};

export default ExplainabilityPanel;
