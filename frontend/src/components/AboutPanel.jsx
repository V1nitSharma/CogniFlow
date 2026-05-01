import React from 'react';

const AboutPanel = () => {
  return (
    <section style={{
      background: 'var(--surface-container-low)',
      borderRadius: '1rem',
      padding: '2rem',
      border: '1px solid rgba(173,198,255,0.1)',
      marginBottom: '2rem',
      boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)'
    }}>
      <h2 style={{
        fontSize: '1.5rem',
        fontWeight: 800,
        color: 'var(--primary)',
        marginBottom: '1rem',
        letterSpacing: '-0.02em'
      }}>
        Agentic Retail Intelligence Ecosystem
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        
        {/* Scout */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          borderLeft: '4px solid #60a5fa'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#60a5fa' }}>manage_search</span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--on-surface)' }}>Scout Agent</h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
            Contextual intelligence layer. Scours historical databases using <b>SQLAlchemy</b> and <b>Pandas</b> to build categorical baselines and product feature embeddings.
          </p>
        </div>

        {/* Demand (Foreman) */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          borderLeft: '4px solid #4ade80'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#4ade80' }}>trending_up</span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--on-surface)' }}>Demand Agent</h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
            Prediction engine. Employs <b>XGBoost</b> and <b>TFT (Temporal Fusion Transformers)</b> via PyTorch Forecasting to deliver probabilistic demand distributions.
          </p>
        </div>

        {/* Inventory (Supervisor) */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          borderLeft: '4px solid #c084fc'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#c084fc' }}>inventory_2</span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--on-surface)' }}>Inventory Agent</h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
            Operational strategist. Uses <b>Safety Stock Heuristics</b> and <b>Reorder Point (ROP)</b> formulas to balance stockout risk vs. overstock wastage.
          </p>
        </div>

        {/* Anomaly */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          borderLeft: '4px solid #fb7185'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#fb7185' }}>warning</span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--on-surface)' }}>Anomaly Agent</h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
            Risk watchdog. Monitors real-time sales signals using <b>Scikit-Learn IsolationForest</b> to detect outliers and supply chain disruptions early.
          </p>
        </div>

        {/* Recommendation */}
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          borderLeft: '4px solid #2dd4bf'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#2dd4bf' }}>hub</span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0, color: 'var(--on-surface)' }}>Recommendation Agent</h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
            Relational intelligence. Maps co-occurrence patterns using <b>NetworkX</b> and Graph Traversal to identify high-affinity cross-sell opportunities.
          </p>
        </div>

      </div>
    </section>
  );
};

export default AboutPanel;
