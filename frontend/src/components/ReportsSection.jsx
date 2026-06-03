import React from 'react';

const ReportsSection = ({ data, loading, granularity = 'daily' }) => {
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '400px',
        color: 'var(--on-surface-variant)'
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: '3px solid var(--primary)',
          borderTopColor: 'transparent',
          animation: 'spin 1s linear infinite',
          marginBottom: '1.5rem',
          boxShadow: '0 0 10px var(--primary-glow)'
        }}></div>
        <p style={{ fontWeight: 800, letterSpacing: '0.15em', textTransform: 'uppercase', fontSize: '0.625rem', opacity: 0.6 }}>
          Generating SKU Intelligence Report...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-panel" style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '350px',
        borderRadius: '2rem',
        border: '1px dashed rgba(255,255,255,0.08)',
        textAlign: 'center',
        padding: '3rem'
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: 'var(--primary)', marginBottom: '1.5rem' }}>bar_chart_4bars</span>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white', marginBottom: '0.5rem' }}>No SKU Selected</h3>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', maxWidth: '28rem', margin: 0, lineHeight: 1.5 }}>
          Please select a product from the Catalog sidebar on the left to compile its dedicated Multi-Agent Intelligence advisory report.
        </p>
      </div>
    );
  }

  const insights = data.insights || {};
  const demand = insights.demand || {};
  const inventory = insights.inventory || {};
  const suggestions = insights.suggestions || {};
  const anomaly = insights.anomaly || {};
  
  const reportSummary = data.consolidation || {
    inventory_health: inventory.decision || "Unknown",
    revenue_impact: `₹${(data.revenue_per_product || 0).toFixed(2)}`,
    trend: (() => {
      const hist = demand.historical_avg || 0;
      const fore = demand.forecasted_demand || 0;
      const diff = ((fore - hist) / (hist || 1));
      const TREND_THRESHOLD = 0.05;
      if (Math.abs(diff) < TREND_THRESHOLD) return "Stable";
      return diff > 0 ? "Growing" : "Declining";
    })(),
  };

  const isAnomaly = anomaly.is_anomaly;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', paddingBottom: '4rem' }} className="fade-in">
      {/* Header Card */}
      <section className="glass-card" style={{
        background: 'linear-gradient(135deg, rgba(20,20,20,0.4) 0%, rgba(10,10,10,0.6) 100%)',
        padding: '3rem',
        borderRadius: '2rem',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }}>
          <div>
            <h2 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.75rem', color: 'white', letterSpacing: '-0.03em' }}>
              Intelligence Report: <span className="text-primary-gradient">{data.product_name}</span>
            </h2>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', fontWeight: 500 }}>
              Generated on {new Date().toLocaleDateString()} • SKU: <span style={{ color: 'white' }}>{data.product_id}</span> • Unit Price: <span style={{ color: 'var(--secondary)' }}>₹{data.unit_price?.toFixed(2)}</span>
            </p>
          </div>
          <div style={{ 
            background: isAnomaly ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', 
            color: isAnomaly ? 'var(--error)' : 'var(--secondary)',
            padding: '0.75rem 1.25rem',
            borderRadius: '99px',
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            border: `1px solid ${isAnomaly ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.125rem' }}>
              {isAnomaly ? 'warning' : 'verified_user'}
            </span>
            {isAnomaly ? 'Anomaly Detected' : 'System Stable'}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
          {[
            { label: 'Inventory Health', value: reportSummary.inventory_health, sub: inventory.reason, color: 'var(--primary)', extra: `Stability Index: ${Math.min(100, (inventory.buffer_stock || 0) * 10).toFixed(0)}%` },
            { label: 'Revenue Impact', value: reportSummary.revenue_impact, sub: 'Monthly Uplift', color: 'var(--secondary)' },
            { label: 'Market Trend', value: reportSummary.trend, sub: `Confidence: ${(demand.confidence * 100).toFixed(1)}%`, color: 'var(--tertiary)' },
            { label: 'Risk Status', value: isAnomaly ? 'CRITICAL' : 'NOMINAL', sub: anomaly.reason || 'No disruptions', color: isAnomaly ? 'var(--error)' : 'var(--on-surface-variant)', extra: `Reliability Score: ${isAnomaly ? 'Low' : 'High'} (Model confidence)` },
          ].map((stat, i) => (
            <div key={i} style={{ 
              background: 'rgba(255,255,255,0.02)', 
              padding: '1.5rem', 
              borderRadius: '1.25rem', 
              border: '1px solid rgba(255,255,255,0.04)',
              transition: 'all 0.3s'
            }}>
              <h3 style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', marginBottom: '1rem', fontWeight: 800, letterSpacing: '0.1em' }}>{stat.label}</h3>
              <p style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '0.5rem', color: stat.color }}>{stat.value}</p>
              <p style={{ fontSize: '0.6875rem', color: 'var(--on-surface-variant)', lineHeight: 1.5, fontWeight: 500, marginBottom: stat.extra ? '0.5rem' : 0 }}>{stat.sub}</p>
              {stat.extra && (
                <div style={{ fontSize: '0.625rem', color: stat.color, fontWeight: 800, background: 'rgba(255,255,255,0.05)', padding: '0.2rem 0.4rem', borderRadius: '4px', display: 'inline-block' }}>
                  {stat.extra}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Detailed Analysis Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2.5rem' }}>
        <section className="glass-card" style={{ padding: '2.5rem', borderRadius: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 900, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'white' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.5rem' }}>psychology</span>
            Executive Reasoning
          </h3>
          <ul style={{ 
            color: 'var(--on-surface-variant)', 
            lineHeight: '1.8', 
            fontSize: '0.9375rem',
            background: 'rgba(255,255,255,0.02)',
            padding: '2rem 2rem 2rem 3rem',
            borderRadius: '1.25rem',
            border: '1px solid var(--outline)',
            margin: 0
          }}>
            <li style={{ marginBottom: '0.75rem' }}>
              <strong>Scout Agent</strong> detected a <strong>{reportSummary.trend.toLowerCase()}</strong> trend in market velocity for {data.product_name}.
            </li>
            <li style={{ marginBottom: '0.75rem' }}>
              <strong>Demand Agent</strong> predicts a median requirement of <strong>{demand.daily_forecast || (demand.forecasted_demand / (granularity === 'monthly' ? 30 : (granularity === 'weekly' ? 7 : 1))).toFixed(0)} units per day</strong> (approx. {demand.forecasted_demand?.toFixed(0)} units per {granularity === 'daily' ? 'day' : (granularity === 'weekly' ? 'week' : 'month')}) with a confidence interval of {((demand.confidence || 0) * 100).toFixed(0)}%.
            </li>
            <li>
              <strong>Inventory Agent</strong> recommends a <strong>{inventory.decision}</strong> strategy, ordering <strong>{inventory.restock_qty} units</strong> to mitigate ₹{inventory.profit_leak?.stockout_risk_value} stockout risk.
            </li>
          </ul>
        </section>

        <section className="glass-card" style={{ padding: '2.5rem', borderRadius: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 900, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'white' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '1.5rem' }}>hub</span>
            Growth & Synergy
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', fontWeight: 500, margin: 0, opacity: 0.8 }}>
              The <strong>Recommendation Agent</strong> has identified strategic cross-sell synergy targets:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {suggestions.cross_sell_products?.map((prod, i) => (
                <div key={i} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1.25rem',
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: '1rem',
                  border: '1px solid var(--outline)',
                  transition: 'all 0.2s'
                }}>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{prod.product_name}</div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 600 }}>ID: {prod.product_id}</div>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--secondary)' }}>
                    ₹{prod.unit_price?.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Enhanced Section: Dynamic Inventory Status & Multi-Agent Audit Report */}
      <section className="glass-card" style={{ padding: '2.5rem', borderRadius: '1.5rem', marginTop: '2.5rem' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 900, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'white' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1.5rem' }}>assignment</span>
          Detailed SKU Inventory Diagnostic & Multi-Agent Audit
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '2rem' }}>
          {/* Diagnostic Metrics */}
          <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '1rem' }}>Supply Chain Parameters</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8125rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Current Warehouse Stock:</span>
                <span style={{ color: 'white', fontWeight: 700 }}>{insights.analyst?.stock_level || 0} units</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Reorder Point (ROP):</span>
                <span style={{ color: 'white', fontWeight: 700 }}>{insights.analyst?.reorder_level || 15} units</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.5rem' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Safety Buffer Target:</span>
                <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>{inventory.buffer_stock || 0} units</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.25rem' }}>
                <span style={{ color: 'var(--on-surface-variant)' }}>Stockout Lead Risk:</span>
                <span style={{ color: (inventory.profit_leak?.stockout_risk_value || 0) > 0 ? 'var(--error)' : 'var(--secondary)', fontWeight: 700 }}>
                  ₹{(inventory.profit_leak?.stockout_risk_value || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Operational Strategy Card */}
          <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid var(--outline)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.75rem' }}>AI Advisory Strategy</span>
              <table style={{ width: '100%', fontSize: '0.8125rem', borderCollapse: 'collapse', textAlign: 'left' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.5rem 0', color: 'var(--on-surface-variant)', fontWeight: 600, width: '30%' }}>Verdict</td>
                    <td style={{ padding: '0.5rem 0', color: '#e2e8f0', fontWeight: 700 }}>
                      {insights.analyst?.advisory?.stockout?.reasoning ? 'Action Required' : 'Optimal Balance'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '0.5rem 0', color: 'var(--on-surface-variant)', fontWeight: 600 }}>Reasoning</td>
                    <td style={{ padding: '0.5rem 0', color: '#e2e8f0', lineHeight: 1.5 }}>
                      {insights.analyst?.advisory?.stockout?.reasoning || 'Inventory balance is optimal.'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {(insights.analyst?.advisory?.overstock?.carrying_cost || 0) > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.75rem', background: 'rgba(245,158,11,0.05)', borderRadius: '0.5rem', border: '1px solid rgba(245,158,11,0.2)' }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1rem' }}>warning</span>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--accent)' }}>
                  Excess holding overhead of ₹{insights.analyst.advisory.overstock.carrying_cost.toFixed(2)}/month.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Detailed Swarm Log table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left', minWidth: '600px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--outline-variant)', color: 'var(--on-surface-variant)', fontWeight: 800 }}>
                <th style={{ padding: '0.75rem 1rem' }}>Agent Identity</th>
                <th style={{ padding: '0.75rem 1rem' }}>Core Operation</th>
                <th style={{ padding: '0.75rem 1rem' }}>Parameters Evaluated</th>
                <th style={{ padding: '0.75rem 1rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: 'Scout Agent', op: 'Data Scrub & Context Engine', params: `Product ID: #${data.product_id}, rolling average calculated`, status: 'Verified Base', color: 'var(--primary)' },
                { name: 'Demand Agent', op: 'TFT + XGBoost Ensemble Forecast', params: `p10: ${demand.p10 || 0}, p50: ${demand.forecasted_demand || 0}, p90: ${demand.p90 || 0} units`, status: 'Inferenced', color: 'var(--tertiary)' },
                { name: 'Inventory Agent', op: 'ROP & Safety Stock Heuristics', params: `Buffer: ${inventory.buffer_stock || 0}, Target order: ${inventory.restock_qty || 0} units`, status: 'Optimized', color: 'var(--accent)' },
                { name: 'Anomaly Agent', op: 'IsolationForest Signal Check', params: anomaly.reason || 'Variance nominal', status: isAnomaly ? 'ALERT' : 'CLEAN', color: isAnomaly ? 'var(--error)' : 'var(--secondary)' },
                { name: 'Business Analyst', op: 'Gross revenue & margin advisory', params: `Yielding ${insights.analyst?.profit_margin_pct || 0}% store-wide margins`, status: 'Strategic', color: 'white' }
              ].map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', color: '#f8fafc' }}>
                  <td style={{ padding: '1rem', fontWeight: 800, color: row.color }}>{row.name}</td>
                  <td style={{ padding: '1rem', color: '#e2e8f0' }}>{row.op}</td>
                  <td style={{ padding: '1rem', fontFamily: 'monospace', color: 'var(--on-surface-variant)' }}>{row.params}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ fontSize: '0.625rem', fontWeight: 800, background: `${row.color}15`, color: row.color, padding: '0.2rem 0.5rem', borderRadius: '4px', border: `1px solid ${row.color}30` }}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default ReportsSection;
