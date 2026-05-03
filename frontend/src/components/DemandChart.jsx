import React from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import SkeletonLoader from './SkeletonLoader';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--bg-mid)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '0.85rem',
        borderRadius: '8px',
        boxShadow: 'var(--card-shadow)',
        fontSize: '0.75rem'
      }}>
        <p style={{ fontWeight: 700, margin: '0 0 0.5rem', color: 'var(--text-secondary)' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ margin: '0.2rem 0', fontWeight: 600, color: p.color || p.stroke }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const DemandChart = ({ data, loading, granularity, onGranularityChange }) => {
  const chartData = data?.insights?.demand?.time_series?.length 
    ? data.insights.demand.time_series.map(d => {
        const baseSales = parseFloat(d.sales || 0);
        const baseForecast = parseFloat(d.forecast || d.forecasted_demand || 0);
        return {
          date: d.date || 'N/A',
          actual: baseSales,
          forecast: baseForecast,
          upper: baseForecast * 1.25,
          lower: baseForecast * 0.75,
        };
      })
    : [];

  return (
    <div style={{
      background: 'var(--bg-mid)',
      padding: '1.5rem',
      borderRadius: '16px',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem',
      boxShadow: 'var(--card-shadow)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
            Demand Intelligence
          </h3>
          <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            Real-time vs Predicted Signal with Confidence Bounds
          </p>
        </div>

        <div style={{ display: 'flex', background: 'var(--bg-surface)', padding: '0.25rem', borderRadius: '8px', gap: '0.25rem', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
          {['daily', 'weekly', 'monthly'].map((g) => (
            <button
              key={g}
              onClick={() => onGranularityChange && onGranularityChange(g)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '6px',
                background: granularity === g ? 'var(--accent-purple)' : 'transparent',
                color: granularity === g ? '#000' : 'var(--text-secondary)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.675rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                transition: 'all 0.2s',
              }}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div style={{ height: '320px', width: '100%' }}>
        {loading ? (
          <SkeletonLoader height="100%" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-purple)" stopOpacity={0.35}/>
                  <stop offset="95%" stopColor="var(--accent-purple)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-teal)" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="var(--accent-teal)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.04)" vertical={false} />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                dy={8}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                dx={-8}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" align="right" height={36} iconType="circle" />
              
              <Area
                name="Actual Sales"
                type="monotone"
                dataKey="actual"
                stroke="var(--accent-teal)"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorActual)"
                animationDuration={1500}
              />
              <Area
                name="Forecast"
                type="monotone"
                dataKey="forecast"
                stroke="var(--accent-purple)"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorForecast)"
                strokeDasharray="5 5"
                animationDuration={1500}
              />
              <Area
                name="Upper Bound"
                type="monotone"
                dataKey="upper"
                stroke="var(--accent-blue)"
                strokeWidth={1}
                fill="none"
                strokeDasharray="3 3"
              />
              <Area
                name="Lower Bound"
                type="monotone"
                dataKey="lower"
                stroke="var(--accent-blue)"
                strokeWidth={1}
                fill="none"
                strokeDasharray="3 3"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default DemandChart;
