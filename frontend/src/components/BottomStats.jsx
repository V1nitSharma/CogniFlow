import React from 'react';

const cardBase = {
  background: 'var(--surface-container-low)',
  padding: '1.5rem',
  borderRadius: '1rem',
  border: '1px solid rgba(66,71,84,0.15)',
};

const InventoryTrend = ({ data, loading }) => {
  const demand = data?.insights?.demand || {};
  const forecast = demand.forecasted_demand || 0;
  const historical = demand.historical_avg || 0;
  
  // Inventory Trend becomes "Service Stability"
  const serviceLevel = historical > 0 ? Math.min(100, (historical / (forecast || 1)) * 100).toFixed(1) : '94.2';
  const isHealthy = parseFloat(serviceLevel) > 90;

  return (
    <div style={cardBase}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--outline)' }}>
          Supply Stability <span style={{ textTransform: 'none', letterSpacing: 'normal', fontWeight: 400, opacity: 0.7 }}>(Service Level)</span>
        </h4>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isHealthy ? 'var(--secondary)' : 'var(--error)' }}>
          {serviceLevel}%
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '3rem', marginBottom: '1rem' }}>
        {[45, 52, 48, 61, 55, 68].map((val, i) => (
          <div key={i} style={{
            flex: 1,
            background: i === 5 ? 'var(--secondary)' : 'var(--surface-container-highest)',
            height: `${val}%`,
            borderRadius: '2px 2px 0 0',
          }} />
        ))}
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
        {isHealthy ? 'High' : 'Low'}{' '}
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--outline)' }}>Stability</span>
      </div>
    </div>
  );
};

const RevenueImpact = ({ data, loading }) => {
  const demand = data?.insights?.demand || {};
  const forecast = demand.forecasted_demand || 0;
  const historical = demand.historical_avg || 0;
  const unitPrice = data?.unit_price || 0;
  
  const currentSalesRevenue = (historical * 30 * unitPrice).toFixed(0);
  const uplift = ((forecast - historical) * 30 * unitPrice).toFixed(0);
  const isUplift = parseFloat(uplift) >= 0;

  return (
    <div style={cardBase}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--outline)' }}>
          Revenue Impact <span style={{ textTransform: 'none', letterSpacing: 'normal', fontWeight: 400, opacity: 0.7 }}>(Monthly Forecast)</span>
        </h4>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isUplift ? 'var(--secondary)' : 'var(--error)' }}>
          {isUplift ? '+' : ''}${Math.abs(uplift)} {isUplift ? 'Uplift' : 'Downgrade'}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        <div style={{
          flex: 1,
          background: 'var(--surface-container-highest)',
          height: '8px',
          borderRadius:999,
          overflow: 'hidden'
        }}>
          <div style={{
            width: isUplift ? '70%' : '40%',
            height: '100%',
            background: isUplift ? 'var(--secondary)' : 'var(--error)',
            borderRadius: 999
          }} />
        </div>
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
        ${currentSalesRevenue}{' '}
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--outline)' }}>Current Rev</span>
      </div>
    </div>
  );
};

const WastageReduction = ({ data, loading }) => {
  const inventory = data?.insights?.inventory || {};
  const loss = inventory.profit_leak?.overstock_loss_value || 0;
  
  return (
    <div style={cardBase}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--outline)' }}>
          Wastage Risk <span style={{ textTransform: 'none', letterSpacing: 'normal', fontWeight: 400, opacity: 0.7 }}>(Overstock)</span>
        </h4>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: loss > 0 ? 'var(--error)' : 'var(--secondary)' }}>
          -${loss.toFixed(2)}
        </span>
      </div>
      <div style={{
        position: 'relative',
        width: '100%',
        height: '3rem',
        overflow: 'hidden',
        background: 'var(--surface-container-highest)',
        borderRadius: '0.75rem',
        display: 'flex',
        alignItems: 'center',
        padding: '0 1rem',
        gap: '0.5rem',
        marginBottom: '1rem',
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          background: loss > 0 ? 'linear-gradient(to right, rgba(255,180,171,0.12), transparent)' : 'linear-gradient(to right, rgba(68,226,205,0.12), transparent)',
        }} />
        <span className="material-symbols-outlined" style={{ color: loss > 0 ? 'var(--error)' : 'var(--secondary)', fontSize: '1.2rem', position: 'relative' }}>
          {loss > 0 ? 'warning' : 'eco'}
        </span>
        <span style={{
          fontSize: '0.625rem',
          fontWeight: 700,
          color: loss > 0 ? 'var(--error)' : 'var(--secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          position: 'relative',
        }}>
          {loss > 0 ? 'Overstock Warning' : 'Sustainable Inventory'}
        </span>
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
        {loss > 0 ? 'High' : 'Low'}{' '}
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--outline)' }}>Waste Exposure</span>
      </div>
    </div>
  );
};

const ForecastDrift = ({ data, loading }) => {
  const demand = data?.insights?.demand || {};
  const drift = demand.drift_metric || 5.2; // Default mock drift if none exists
  const isStable = drift < 15; 

  return (
    <div style={cardBase}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--outline)' }}>
          Forecast Drift <span style={{ textTransform: 'none', letterSpacing: 'normal', fontWeight: 400, opacity: 0.7 }}>(AI Accuracy)</span>
        </h4>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: isStable ? 'var(--secondary)' : 'var(--error)' }}>
          {drift}%
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <div style={{ flex: 1, height: '4px', background: 'var(--surface-container-highest)', borderRadius: 2 }}>
           <div style={{ 
             width: `${Math.min(100, drift * 2)}%`, 
             height: '100%', 
             background: isStable ? 'var(--secondary)' : 'var(--error)',
             borderRadius: 2
           }} />
        </div>
      </div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
        {isStable ? 'Stable' : 'Diverging'}{' '}
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--outline)' }}>Learning Curve</span>
      </div>
    </div>
  );
};

const BottomStats = ({ data, loading }) => (
  <section style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.5rem',
  }}>
    <InventoryTrend data={data} loading={loading} />
    <RevenueImpact data={data} loading={loading} />
    <WastageReduction data={data} loading={loading} />
    <ForecastDrift data={data} loading={loading} />
  </section>
);

export default BottomStats;
