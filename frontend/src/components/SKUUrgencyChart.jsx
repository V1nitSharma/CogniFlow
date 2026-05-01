import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion } from 'framer-motion';
import SkeletonLoader from './SkeletonLoader';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--background-light)',
        border: '1px solid var(--border-subtle)',
        padding: '1rem',
        borderRadius: '0.5rem',
      }}>
        <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          {payload[0].payload.name}
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          Urgency Score: {payload[0].value}%
        </p>
      </div>
    );
  }
  return null;
};

const SKUUrgencyChart = ({ data, loading }) => {
  // Mocking top 10 SKU urgency data if not present
  const chartData = data?.insights?.inventory?.urgency_list || [
    { name: 'Organic Bananas', score: 92 },
    { name: 'Whole Milk 1L', score: 85 },
    { name: 'Avocados 3pk', score: 78 },
    { name: 'Chicken Breast', score: 65 },
    { name: 'Greek Yogurt', score: 55 },
    { name: 'Sourdough Bread', score: 42 },
    { name: 'Eggs 12ct', score: 38 },
    { name: 'Baby Spinach', score: 25 },
    { name: 'Red Apples', score: 18 },
    { name: 'Blueberries', score: 12 },
  ];

  const getColor = (score) => {
    if (score > 80) return 'var(--alert-red)';
    if (score > 50) return 'var(--warning-amber)';
    return 'var(--accent-teal)';
  };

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
      <div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
          Reorder Urgency
        </h3>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          Top 10 SKUs requiring immediate attention
        </p>
      </div>

      <div style={{ height: '300px', width: '100%' }}>
        {loading ? (
          <SkeletonLoader height="100%" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 40, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
              <XAxis type="number" hide />
              <YAxis 
                dataKey="name" 
                type="category" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                width={100}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getColor(entry.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.div>
  );
};

export default SKUUrgencyChart;
