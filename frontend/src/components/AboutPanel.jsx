import React from 'react';
import PropTypes from 'prop-types';

const AboutPanel = ({ isRetailMode }) => {
  return (
    <section style={{
      background: 'var(--surface-container)',
      borderRadius: '1.5rem',
      padding: '2.5rem',
      border: '1px solid var(--outline)',
      marginBottom: '2rem',
      boxShadow: 'var(--shadow-xl)'
    }} className="fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }}></div>
        <h2 style={{
          fontSize: '1.5rem',
          fontWeight: 900,
          color: 'white',
          margin: 0,
          letterSpacing: '-0.03em'
        }}>
          {isRetailMode ? 'Smart Shopkeeper Team Assistants' : 'Multi-Agent Retail Intelligence Swarm'}
        </h2>
      </div>
      
      <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '2.5rem', maxWidth: '52rem' }}>
        {isRetailMode
          ? 'CogniFlow acts as a team of virtual shop assistant brains looking after your retail store. Each automated assistant monitors shelves, tracks customer baskets, and gives real-time recommendations to keep stock loaded and profits high.'
          : 'CogniFlow distributes operational analysis across a collaborative network of specialized AI agents. Each agent processes database telemetry, interacts with persistent storage, and runs high-fidelity heuristics in real time to coordinate supply chains.'}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        
        {/* 1. Scout */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--primary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.25rem' }}>manage_search</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Stock Tracker (Scout)' : 'Scout Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Shelf Monitoring:</b> Watches our active billing logs and immediately recalculates product sales counts, shelf statistics, and stock volumes without any delay.</span>
              : <span><b>Real-time Feature Pipeline:</b> Scours the live PostgreSQL `sales` logs, dynamically re-calculates product rollups, standard deviations, and updates baseline tables with zero data-caching lag.</span>}
          </p>
        </div>

        {/* 2. Demand */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--secondary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '1.25rem' }}>trending_up</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Sales Predictor (Demand)' : 'Demand Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Smart Buying Forecast:</b> Runs high-tech AI forecasting models to predict exactly how many items customer shoppers will buy next week, filtering by weekday sales speeds.</span>
              : <span><b>Deep Predictive Modeling:</b> Orchestrates a 60-40 weighted ensemble model of PyTorch <b>Temporal Fusion Transformers (TFT)</b> and XGBoost, adjusted by cyclical weekday seasonality filters.</span>}
          </p>
        </div>

        {/* 3. Inventory */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--tertiary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', fontSize: '1.25rem' }}>inventory_2</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Shelf Filler (Inventory)' : 'Inventory Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Smart Refill Orders:</b> Calculates exact safety stock quantities and issues automatic supplier order suggestions before critical empty-shelf conditions strike.</span>
              : <span><b>Replenishment Optimizations:</b> Computes immediate daily restocking numbers, weekly safety stocks, and monthly coverage, matching lead-time metrics to prevent stockout spikes.</span>}
          </p>
        </div>

        {/* 4. Analyst */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--accent)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1.25rem' }}>analytics</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Shop Accountant (Analyst)' : 'Business Analyst Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Profit Tracker:</b> Measures shelf-life freshness of products, estimates cash locked in stagnant boxes, and warns you to run BOGO discounts on dusty products.</span>
              : <span><b>Financial Performance Swarm:</b> Tracks product-specific shelf-life decays, calculates Monthly Profit Margin Yields, and monitors carrying costs to trigger smart promotional clearance offsets.</span>}
          </p>
        </div>

        {/* 5. Anomaly */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--error)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontSize: '1.25rem' }}>warning</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Watchdog Guard (Anomaly)' : 'Anomaly Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Disruption Watchdog:</b> Watches live store transactions in real time and instantly triggers alarm bells if shipping delays or unexpected stock drop-outs happen.</span>
              : <span><b>Real-time Risk Watchdog:</b> Intercepts transactional activity streams using dynamic mathematical thresholds to block pipeline drift and issue instant reorder alarms.</span>}
          </p>
        </div>

        {/* 6. Recommendation */}
        <div style={{
          background: 'rgba(255,255,255,0.01)',
          padding: '1.75rem',
          borderRadius: '1.25rem',
          border: '1px solid var(--outline)',
          borderLeft: '4px solid var(--primary)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.25rem' }}>hub</span>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: 'white' }}>
              {isRetailMode ? 'Shelf Organizer (Synergies)' : 'Recommendation Agent'}
            </h3>
          </div>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', lineHeight: 1.6, margin: 0 }}>
            {isRetailMode
              ? <span><b>Frequently Bought Together:</b> Scans common customer purchase patterns to suggest cross-selling deals and bundle offers to optimize shelf layouts.</span>
              : <span><b>Synergistic Cross-Sells:</b> Maps product affinities using unsupervised GNN link models to generate highly relevant cross-product bundling lists to optimize shelf layouts.</span>}
          </p>
        </div>

      </div>
    </section>
  );
};

AboutPanel.propTypes = {
  isRetailMode: PropTypes.bool.isRequired
};

export default AboutPanel;
