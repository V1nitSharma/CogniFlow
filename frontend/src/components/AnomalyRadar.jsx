import React from 'react';
import { 
  ComposedChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Scatter
} from 'recharts';
import SkeletonLoader from './SkeletonLoader';

const CustomAnomalyTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const p = payload[0].payload;
    return (
      <div style={{
        background: 'var(--bg-mid)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '0.75rem',
        borderRadius: '8px',
        boxShadow: 'var(--card-shadow)',
        fontSize: '0.75rem'
      }}>
        <p style={{ fontWeight: 700, margin: '0 0 0.25rem', color: 'var(--text-primary)' }}>Date: {p.date}</p>
        <p style={{ margin: '0.1rem 0', color: 'var(--text-secondary)' }}>
          Normal Range: <strong style={{ color: 'var(--text-primary)' }}>{p.lower} - {p.upper}</strong>
        </p>
        <p style={{ margin: '0.1rem 0', color: 'var(--text-secondary)' }}>
          Actual Demand: <strong style={{ color: p.isAnomaly ? 'var(--accent-red)' : 'var(--accent-teal)' }}>{p.actual}</strong>
        </p>
      </div>
    );
  }
  return null;
};

const AnomalyRadar = ({ data, loading }) => {
  const anomalies = data?.insights?.anomaly?.detected_anomalies || [
    { date: '04-28', actual: 235, upper: 168.75, lower: 101.25, severity: 'Critical', explanation: 'Sudden demand spike over 2x rolling p90 limits' },
    { date: '05-01', actual: 42, upper: 172.5, lower: 103.5, severity: 'Warning', explanation: 'Abnormal low demand signal compared to historical pattern' }
  ];

  const chartData = [
    { date: '04-25', actual: 120, upper: 137.5, lower: 82.5, normal: 110 },
    { date: '04-26', actual: 135, upper: 162.5, lower: 97.5, normal: 130 },
    { date: '04-27', actual: 115, upper: 156.25, lower: 93.75, normal: 125 },
    { date: '04-28', actual: 235, upper: 168.75, lower: 101.25, normal: 135, isAnomaly: true, anomalyVal: 235 },
    { date: '04-29', actual: 155, upper: 181.25, lower: 108.75, normal: 145 },
    { date: '04-30', actual: 125, upper: 175.0, lower: 105.0, normal: 140 },
    { date: '05-01', actual: 42, upper: 172.5, lower: 103.5, normal: 138, isAnomaly: true, anomalyVal: 42 },
  ];

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem',
      boxShadow: 'var(--card-shadow)',
      minHeight: '420px'
    }}>
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
          Anomaly Radar
        </h3>
        <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
          Automated retail demand outlier and noise detection
        </p>
      </div>

      <div style={{ height: '220px', width: '100%' }}>
        {loading ? (
          <SkeletonLoader height="100%" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.04)" vertical={false} />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
              <Tooltip content={<CustomAnomalyTooltip />} />
              <Bar dataKey="actual" fill="var(--bg-surface)" radius={[4, 4, 0, 0]} barSize={28} />
              <Scatter dataKey="anomalyVal" fill="var(--accent-red)" shape="diamond" />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem' }}>
        <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 0.25rem', textTransform: 'uppercase' }}>
          Recent Alert Log
        </h4>

        {anomalies.map((anom, idx) => (
          <div key={idx} style={{ background: 'var(--bg-surface)', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.02)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{
                  padding: '1px 6px',
                  borderRadius: '4px',
                  background: anom.severity === 'Critical' ? 'var(--accent-red)' : 'var(--accent-amber)',
                  color: '#000',
                  fontSize: '0.6rem',
                  fontWeight: 800
                }}>{anom.severity}</span>
                <span style={{ fontSize: '0.725rem', fontWeight: 700, color: 'var(--text-primary)' }}>Date: {anom.date}</span>
              </div>
              <span style={{ fontSize: '0.675rem', color: 'var(--text-secondary)' }}>{anom.explanation}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnomalyRadar;
