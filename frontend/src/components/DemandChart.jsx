import React, { useState, useMemo } from 'react';
import { 
  ComposedChart, 
  Area, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceArea,
  Dot
} from 'recharts';

const DemandChart = ({ data, loading, granularity, isRetailMode, onGranularityChange }) => {
  const [approved, setApproved] = useState(false);
  const insights = data?.insights || {};
  const demand = insights.demand || {};
  const inventory = insights.inventory || {};
  const timeSeries = demand.time_series || [];

  const actualSalesLabel = isRetailMode ? 'Customer Purchases' : 'Actual Sales';
  const historicalAvgLabel = isRetailMode ? 'Normal Sales Level' : 'Historical Average';
  const anticipatedDemandLabel = isRetailMode ? 'Expected Sales Speed' : 'Anticipated Demand';
  const targetInventoryLabel = isRetailMode ? 'Recommended Shelf Load' : 'Target Inventory';

  const chartData = useMemo(() => {
    if (timeSeries.length === 0) return [];
    
    // Find the last historical point index to connect the lines smoothly
    const lastHistoryIdx = timeSeries.map(pt => pt.is_future).lastIndexOf(false);
    
    return timeSeries.map((pt, idx) => {
      let forecastVal = pt.forecast !== undefined ? pt.forecast : null;
      
      // Overlap the first point of the forecast line with the last point of history
      if (idx === lastHistoryIdx && lastHistoryIdx !== -1) {
        forecastVal = pt.actual !== undefined ? pt.actual : pt.baseline;
      }
      
      return {
        name: pt.date || "Period",
        [actualSalesLabel]: pt.actual !== undefined ? pt.actual : null,
        [historicalAvgLabel]: pt.baseline !== undefined ? pt.baseline : null,
        [anticipatedDemandLabel]: forecastVal,
        [targetInventoryLabel]: pt.target_inventory !== undefined ? pt.target_inventory : null,
        'Confidence Range': pt.is_future ? [pt.p10, pt.p90] : [null, null],
        isFuture: pt.is_future,
      };
    });
  }, [timeSeries, actualSalesLabel, historicalAvgLabel, anticipatedDemandLabel, targetInventoryLabel]);

  // Find the index where future begins for the ReferenceArea
  const futureStartIndex = chartData.findIndex(d => d.isFuture);
  const firstFutureName = chartData[futureStartIndex]?.name;

  const peakValue = useMemo(() => {
    if (chartData.length === 0) return 0;
    return Math.max(...chartData.map(d => {
      const range = d['Confidence Range'] || [0, 0];
      const highBound = range[1] || 0;
      return Math.max(
        d[actualSalesLabel] || 0, 
        d[anticipatedDemandLabel] || 0,
        d[targetInventoryLabel] || 0,
        highBound
      );
    }));
  }, [chartData, actualSalesLabel, anticipatedDemandLabel, targetInventoryLabel]);

  return (
    <section style={{
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      gap: '2.5rem',
      alignItems: 'start',
      opacity: loading ? 0.6 : 1,
      transition: 'opacity 0.2s',
      marginBottom: '4rem'
    }} className="fade-in">
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
        <div className="glass-panel" style={{
          padding: '2.5rem',
          borderRadius: '2.5rem',
          position: 'relative',
          boxShadow: '0 40px 100px rgba(0,0,0,0.5)',
          background: 'rgba(10, 10, 12, 0.8)',
          overflow: 'hidden'
        }}>
          {/* Header Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '3rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                <h3 style={{ fontSize: '1.75rem', fontWeight: 900, letterSpacing: '-0.04em', color: 'white' }}>
                  {isRetailMode ? '📈 Customer Demand' : 'Demand'} <span className="text-gradient-primary">{isRetailMode ? 'Speed' : 'Velocity'}</span>
                </h3>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem',
                  background: 'rgba(255,255,255,0.03)',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '1rem',
                  border: '1px solid var(--outline)'
                }}>
                   <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--secondary)', boxShadow: '0 0 10px var(--secondary)' }}></div>
                   <span style={{ fontSize: '0.625rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{isRetailMode ? 'Active Predictions' : 'Live Intelligence'}</span>
                </div>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
                {isRetailMode ? 'Autonomous Sales Predictions for' : 'Orchestrated Analysis for'} <span style={{ color: 'white', fontWeight: 700 }}>{data?.product_name || 'System Catalog'}</span>
              </p>
            </div>
            
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.03)', padding: '0.4rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
              {['daily', 'weekly', 'monthly'].map((g) => (
                <button
                  key={g}
                  onClick={() => onGranularityChange(g)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '0.75rem',
                    fontSize: '0.6875rem',
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    border: 'none',
                    cursor: 'pointer',
                    background: granularity === g ? 'var(--primary)' : 'transparent',
                    color: granularity === g ? 'white' : 'var(--on-surface-variant)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: granularity === g ? '0 10px 20px var(--primary-glow)' : 'none'
                  }}
                >
                  {g === 'daily' ? (isRetailMode ? 'Daily' : 'daily') : g === 'weekly' ? (isRetailMode ? 'Weekly' : 'weekly') : (isRetailMode ? 'Monthly' : 'monthly')}
                </button>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
             {[
                { name: actualSalesLabel, color: '#fff', type: 'solid' },
                { name: historicalAvgLabel, color: 'rgba(148, 163, 184, 0.5)', type: 'solid' },
                { name: anticipatedDemandLabel, color: 'var(--primary)', type: 'solid' },
                { name: targetInventoryLabel, color: 'var(--accent)', type: 'solid' }
             ].map(item => (
                <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <div style={{ 
                     width: '16px', 
                     height: '3px', 
                     background: item.color, 
                     borderRadius: '2px'
                   }}></div>
                   <span style={{ fontSize: '0.625rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--on-surface-variant)' }}>{item.name}</span>
                </div>
             ))}
          </div>

          <div style={{ height: '400px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="0" vertical={false} stroke="rgba(255,255,255,0.03)" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--on-surface-variant)', fontSize: 10, fontWeight: 800 }} 
                  dy={15}
                  minTickGap={30} // Prevent overlapping for 60-point range
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: 'var(--on-surface-variant)', fontSize: 10, fontWeight: 800 }} 
                />
                <Tooltip 
                  cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const isFuture = payload[0].payload.isFuture;
                      return (
                        <div style={{ 
                          background: 'rgba(10, 10, 12, 0.95)', 
                          backdropFilter: 'blur(20px)',
                          border: '1px solid var(--outline-variant)', 
                          padding: '1.5rem', 
                          borderRadius: '1.25rem', 
                          boxShadow: 'var(--shadow-xl)',
                          minWidth: '220px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                            <p style={{ color: 'white', fontSize: '0.75rem', fontWeight: 900 }}>{label}</p>
                            <span style={{ 
                                fontSize: '0.5rem', 
                                fontWeight: 900, 
                                background: isFuture ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                                padding: '0.2rem 0.5rem',
                                borderRadius: '4px',
                                textTransform: 'uppercase'
                              }}>
                                {isFuture ? (isRetailMode ? 'Expected Sales' : 'AI Forecast') : (isRetailMode ? 'Past Sales' : 'Historical')}
                              </span>
                          </div>
                          {payload.filter(p => p.value !== null && !p.name.includes('Range')).map((entry, index) => (
                            <div key={index} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '2rem', marginBottom: '0.75rem' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: entry.color }}></div>
                                <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 600 }}>{entry.name}</span>
                              </div>
                              <span style={{ color: 'white', fontSize: '0.875rem', fontWeight: 900 }}>{entry.value.toFixed(0)}</span>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />

                {/* Region Shading */}
                {futureStartIndex > 0 && (
                  <ReferenceArea 
                    x1={firstFutureName} 
                    x2={chartData[chartData.length-1].name} 
                    fill="var(--primary)" 
                    fillOpacity={0.03} 
                  />
                )}

                {/* Confidence Range (Future Only) */}
                <Area 
                  name="Confidence Range" 
                  type="monotone" 
                  dataKey="Confidence Range" 
                  stroke="none" 
                  fill="url(#confidenceGradient)" 
                  activeDot={false}
                />

                {/* Baseline (History Only) */}
                <Line 
                  name={historicalAvgLabel} 
                  type="stepAfter" 
                  dataKey={historicalAvgLabel} 
                  stroke="rgba(148, 163, 184, 0.3)" 
                  strokeWidth={2} 
                  dot={false} 
                  connectNulls
                />

                {/* Target Inventory (Dynamic) */}
                <Line 
                  name={targetInventoryLabel} 
                  type="monotone" 
                  dataKey={targetInventoryLabel} 
                  stroke="var(--accent)" 
                  strokeWidth={2} 
                  dot={false} 
                  connectNulls
                />

                {/* Actual Sales (History) */}
                <Line 
                  name={actualSalesLabel} 
                  type="monotone" 
                  dataKey={actualSalesLabel} 
                  stroke="#fff" 
                  strokeWidth={3} 
                  dot={{ r: 5, fill: '#fff', strokeWidth: 0 }} 
                  activeDot={{ r: 7, fill: '#fff', strokeWidth: 4, stroke: 'var(--primary-glow)' }}
                  connectNulls
                />

                {/* Forecast (Future) */}
                <Line 
                  name={anticipatedDemandLabel} 
                  type="monotone" 
                  dataKey={anticipatedDemandLabel} 
                  stroke="var(--primary)" 
                  strokeWidth={4} 
                  dot={{ r: 5, fill: 'var(--primary)', strokeWidth: 0 }} 
                  activeDot={{ r: 8, fill: 'white', strokeWidth: 0 }} 
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Intelligence Context Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
          {[
            { label: isRetailMode ? '🧠 Sales Predictor Brain' : 'Intelligence Engine', value: isRetailMode ? 'TFT + XGBoost Prediction Swarm' : (demand.model_used || 'XGBoost + Temporal'), icon: 'psychology', color: 'var(--primary)' },
            { label: isRetailMode ? '📊 Expected Demand Speed' : 'Model Demand Velocity', value: `${(demand.forecasted_demand || 0).toFixed(0)} Units / ${isRetailMode ? (granularity === 'daily' ? 'Day' : granularity === 'weekly' ? 'Week' : 'Month') : granularity.slice(0,-2)}`, icon: 'speed', color: 'var(--secondary)' },
            { label: isRetailMode ? '📋 Automated Action Plan' : 'Decision Protocol', value: isRetailMode ? (inventory.decision === 'REORDER' ? '⚠️ Order Refill Now' : '🟢 Shelf Stock Healthy') : (inventory.decision || 'Scanning...'), icon: 'verified', color: 'var(--accent)' }
          ].map((tile, i) => (
            <div key={i} className="glass-card" style={{ padding: '1.5rem', borderRadius: '1.75rem', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div style={{ 
                width: '3.5rem', 
                height: '3.5rem', 
                borderRadius: '1.25rem', 
                background: `${tile.color}15`, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                color: tile.color
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.5rem' }}>{tile.icon}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.625rem', fontWeight: 900, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{tile.label}</span>
                <div style={{ fontSize: '1.0rem', fontWeight: 900, marginTop: '0.25rem', color: 'white' }}>{tile.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Restock Command Vertical Sidebar */}
      <div style={{
        background: 'linear-gradient(180deg, var(--primary) 0%, #312e81 100%)',
        padding: '2.5rem',
        borderRadius: '2.5rem',
        color: 'white',
        width: '340px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 30px 60px var(--primary-glow)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative Element */}
        <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '150px', height: '150px', background: 'white', opacity: 0.05, borderRadius: '50%' }}></div>

        <div style={{ marginBottom: '2.5rem' }}>
          <span style={{ fontSize: '0.6875rem', fontWeight: 900, textTransform: 'uppercase', opacity: 0.8, letterSpacing: '0.2em', display: 'block', marginBottom: '0.5rem' }}>
            {isRetailMode ? 'Shelf Refill' : 'Restock Optimization'}
          </span>
          <h4 style={{ fontSize: '1.25rem', fontWeight: 900 }}>{isRetailMode ? 'AI Order Recommendation' : 'Orchestrator Verdict'}</h4>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', flex: 1 }}>
          {[
            { label: isRetailMode ? 'Refill Today' : 'Immediate Restock', value: inventory.multi_verdict?.daily || 0, unit: 'Units' },
            { label: isRetailMode ? 'Refill Next Week' : 'Weekly Cycle', value: inventory.multi_verdict?.weekly || 0, unit: 'Units' },
            { label: isRetailMode ? 'Safety Reserve Window' : 'Strategic Buffer', value: Math.round((inventory.multi_verdict?.daily || 0) * 0.15), unit: isRetailMode ? 'Units' : 'Safety' }
          ].map((item, index) => (
            <div key={index} style={{ borderLeft: '3px solid rgba(255,255,255,0.2)', paddingLeft: '1.5rem' }}>
              <div style={{ fontSize: '0.625rem', fontWeight: 800, textTransform: 'uppercase', opacity: 0.7, marginBottom: '0.5rem' }}>{item.label}</div>
              <div style={{ fontSize: '2.25rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
                {item.value} <span style={{ fontSize: '0.875rem', opacity: 0.6, fontWeight: 700 }}>{item.unit}</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: '2.5rem', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', justifycontent: 'space-between', alignitems: 'center', marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>{isRetailMode ? 'Prediction Trust Level' : 'AI Confidence'}</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 900 }}>{(demand.confidence * 100 || 0).toFixed(0)}%</span>
          </div>
          <button
            onClick={() => setApproved(!approved)}
            style={{
              width: '100%',
              background: approved ? 'rgba(0,0,0,0.3)' : 'white',
              color: approved ? 'white' : 'var(--primary)',
              padding: '1.5rem',
              borderRadius: '1.25rem',
              fontWeight: 900,
              textTransform: 'uppercase',
              fontSize: '0.8125rem',
              letterSpacing: '0.05em',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              boxShadow: approved ? 'none' : '0 15px 30px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem'
            }}
          >
            {approved ? (
              <><span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>check_circle</span> {isRetailMode ? 'Order Sent Successfully!' : 'Order Confirmed'}</>
            ) : (
              isRetailMode ? 'Send Order to Supplier' : 'Execute Optimization'
            )}
          </button>
        </div>
      </div>
    </section>
  );
};

export default DemandChart;
