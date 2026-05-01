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
import { motion } from 'framer-motion';
import SkeletonLoader from './SkeletonLoader';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--background-light)',
        border: '1px solid var(--border-subtle)',
        padding: '1rem',
        borderRadius: '0.5rem',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
      }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ fontSize: '0.875rem', fontWeight: 600, color: p.color }}>
            {p.name}: {p.value.toLocaleString()} units
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const DemandChart = ({ data, loading, granularity, onGranularityChange }) => {
  const chartData = data?.insights?.demand?.time_series || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'var(--background-mid)',
        padding: '2rem',
        borderRadius: '1rem',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: '2rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            Demand Intelligence
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Real-time vs Predicted Market Signal
          </p>
        </div>

        <div style={{ display: 'flex', background: 'var(--background-light)', padding: '0.25rem', borderRadius: '0.5rem', gap: '0.25rem' }}>
          {['daily', 'weekly', 'monthly'].map((g) => (
            <button
              key={g}
              onClick={() => onGranularityChange(g)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '0.375rem',
                background: granularity === g ? 'var(--accent-purple)' : 'transparent',
                color: granularity === g ? '#000' : 'var(--text-secondary)',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.625rem',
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

      <div style={{ height: '300px', width: '100%' }}>
        {loading ? (
          <SkeletonLoader height="100%" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-purple)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--accent-purple)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-teal)" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="var(--accent-teal)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" align="right" height={36} iconType="circle" />
              <Area
                name="Predicted"
                type="monotone"
                dataKey="forecast"
                stroke="var(--accent-purple)"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorForecast)"
                animationDuration={1500}
              />
              <Area
                name="Actual"
                type="monotone"
                dataKey="sales"
                stroke="var(--accent-teal)"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorActual)"
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.div>
  );
};

export default DemandChart;
