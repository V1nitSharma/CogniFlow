import React from 'react';

const cardBase = {
  background: 'var(--surface)',
  padding: '1.25rem',
  borderRadius: '1.25rem',
  border: '1px solid var(--outline)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  boxShadow: 'var(--shadow-sm)',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  minHeight: '120px'
};

const compactCardBase = {
  ...cardBase,
  padding: '0.85rem 1.1rem',
  minHeight: '90px'
};

const InventoryTrend = ({ data, loading, isRetailMode }) => {
  const demand = data?.insights?.demand || {};
  const historical = demand.historical_avg || 0;
  const forecast = demand.forecasted_demand || 0;
  
  const serviceLevel = historical > 0 ? Math.min(100, (historical / forecast) * 100).toFixed(1) : '0.0';
  const isHealthy = parseFloat(serviceLevel) > 90;

  return (
    <div style={cardBase} className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h4 style={{ fontSize: '0.625rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>
            {isRetailMode ? '📈 Shelf Stock Stability' : 'Supply Stability'}
          </h4>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: 'white' }}>
            {serviceLevel}<span style={{ fontSize: '1rem', color: 'var(--on-surface-variant)', marginLeft: '2px' }}>%</span>
          </div>
        </div>
        <div style={{ 
          background: isHealthy ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
          padding: '0.5rem', 
          borderRadius: '10px',
          color: isHealthy ? 'var(--secondary)' : 'var(--error)'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.5rem' }}>{isHealthy ? 'shippable' : 'emergency_home'}</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '32px', margin: '0.75rem 0' }}>
        {(demand.time_series || [0,0,0,0,0,0,0]).slice(-7).map((pt, i) => {
          const val = typeof pt === 'object' ? (pt.actual !== undefined ? pt.actual : (pt.forecast !== undefined ? pt.forecast : 0)) : pt;
          const allVals = (demand.time_series || []).map(p => p.actual !== undefined ? p.actual : (p.forecast !== undefined ? p.forecast : 0));
          const max = Math.max(...allVals, 1);
          const height = Math.min(100, (val / max) * 100);
          return (
            <div key={i} style={{
              flex: 1,
              background: i === 6 ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
              height: `${height}%`,
              borderRadius: '4px',
              boxShadow: i === 6 && height > 0 ? '0 0 12px var(--primary-glow)' : 'none'
            }} />
          );
        })}
      </div>

      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: isHealthy ? 'var(--secondary)' : 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }}></div>
        {isHealthy 
          ? (isRetailMode ? 'Perfect Shelf Flow' : 'Optimal Channel Flow') 
          : (isRetailMode ? 'Dry Shelf Warning (Low Stock)' : 'Suboptimal Buffer')}
      </div>
    </div>
  );
};

const RevenueImpact = ({ data, loading, isRetailMode }) => {
  const demand = data?.insights?.demand || {};
  const historical = demand.historical_avg || 0;
  const unitPrice = data?.unit_price || 0;
  
  const currentSalesRevenue = (historical * 30 * unitPrice).toLocaleString();
  const uplift = data?.revenue_per_product !== undefined ? data.revenue_per_product : 0;
  const isUplift = uplift >= 0;

  return (
    <div style={cardBase} className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h4 style={{ fontSize: '0.625rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>
            {isRetailMode ? '💰 Estimated Monthly Sales' : 'Monthly Revenue'}
          </h4>
          <div style={{ fontSize: '1.75rem', fontWeight: 900, color: 'white' }}>
            <span style={{ fontSize: '1rem', color: 'var(--on-surface-variant)', marginRight: '2px' }}>₹</span>{currentSalesRevenue}
          </div>
        </div>
        <div style={{ 
          background: 'rgba(99, 102, 241, 0.1)', 
          padding: '0.5rem', 
          borderRadius: '10px',
          color: 'var(--primary)'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.5rem' }}>payments</span>
        </div>
      </div>
      <div style={{ margin: '0.75rem 0' }}>
        <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '99px', overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, ((data?.metrics?.total_gross_revenue || historical * 30 * unitPrice || 0) / 500000) * 100) || 0}%`, height: '100%', background: 'linear-gradient(to right, var(--primary), var(--tertiary))', borderRadius: '99px' }}></div>
        </div>
      </div>

      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>trending_up</span>
        ₹{Math.abs(uplift).toLocaleString()} {isRetailMode ? 'Growth Opportunity' : 'Est. Growth'}
      </div>
    </div>
  );
};

const WastageReduction = ({ data, loading, isRetailMode }) => {
  const inventory = data?.insights?.inventory || {};
  const loss = inventory.profit_leak?.overstock_loss_value || 0;
  const isSafe = loss < (data?.unit_price || 50);

  return (
    <div style={compactCardBase} className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h4 style={{ fontSize: '0.55rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--on-surface-variant)', marginBottom: '0.25rem' }}>
            {isRetailMode ? '🥛 Spoilage/Wastage Risk' : 'Wastage Exposure'}
          </h4>
          <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginRight: '2px' }}>₹</span>{loss.toFixed(2)}
          </div>
        </div>
        <div style={{ 
          background: isSafe ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
          padding: '0.35rem', 
          borderRadius: '8px',
          color: isSafe ? 'var(--secondary)' : 'var(--error)'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>{isSafe ? 'park' : 'warning'}</span>
        </div>
      </div>

      <div style={{ 
        margin: '0.5rem 0',
        background: 'rgba(255,255,255,0.01)',
        padding: '0.5rem 0.75rem',
        borderRadius: '10px',
        border: '1px solid var(--outline)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <div style={{ 
          width: '24px', 
          height: '24px', 
          borderRadius: '6px', 
          background: isSafe ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: isSafe ? 'var(--secondary)' : 'var(--error)'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '0.8rem' }}>{isSafe ? 'check_circle' : 'bolt'}</span>
        </div>
        <div style={{ fontSize: '0.625rem', fontWeight: 700, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {isSafe 
            ? (isRetailMode ? 'Fresh' : 'Sustainability OK') 
            : (isRetailMode ? 'Markdown Req.' : 'Risk High')}
        </div>
      </div>

      <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: isSafe ? 'var(--secondary)' : 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
        <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'currentColor' }}></div>
        {isSafe 
          ? (isRetailMode ? 'Safe (No Waste)' : 'Safe Cycle') 
          : (isRetailMode ? 'Spoilage Danger' : 'Excess Idle Capital')}
      </div>
    </div>
  );
};

const BottomStats = ({ data, loading, isRetailMode }) => (
  <section style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '2rem',
  }}>
    <InventoryTrend data={data} loading={loading} isRetailMode={isRetailMode} />
    <RevenueImpact data={data} loading={loading} isRetailMode={isRetailMode} />
    <WastageReduction data={data} loading={loading} isRetailMode={isRetailMode} />
  </section>
);

export default BottomStats;
