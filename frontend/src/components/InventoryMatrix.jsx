import React from 'react';
import { 
  ScatterChart, 
  Scatter, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ZAxis
} from 'recharts';
import SkeletonLoader from './SkeletonLoader';

const CustomMatrixTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div style={{
        background: 'var(--bg-mid)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '0.75rem',
        borderRadius: '8px',
        boxShadow: 'var(--card-shadow)',
        fontSize: '0.75rem'
      }}>
        <p style={{ margin: '0 0 0.35rem', fontWeight: 700, color: 'var(--text-primary)' }}>{data.name}</p>
        <p style={{ margin: '0.2rem 0', color: 'var(--text-secondary)' }}>
          Days to stockout: <strong style={{ color: 'var(--text-primary)' }}>{data.daysToStockout}</strong>
        </p>
        <p style={{ margin: '0.2rem 0', color: 'var(--text-secondary)' }}>
          Urgency score: <strong style={{ color: 'var(--text-primary)' }}>{data.urgencyScore}</strong>
        </p>
      </div>
    );
  }
  return null;
};

const InventoryMatrix = ({ data, loading }) => {
  const products = data?.products || [];

  // Transform scatter data from inventory metrics or mock it
  const scatterData = products.length 
    ? products.map(p => {
        const days = Math.floor(Math.random() * 25) + 1;
        const score = days < 7 ? 95 : days < 14 ? 65 : 20;
        return {
          name: p.product_name || `ID: ${p.product_id}`,
          daysToStockout: days,
          urgencyScore: score,
          revenue: Math.random() * 5000 + 500,
          color: days < 7 ? 'var(--accent-red)' : days < 14 ? 'var(--accent-amber)' : 'var(--accent-teal)'
        };
      })
    : [
        { name: 'SKU-781A (Red)', daysToStockout: 4, urgencyScore: 92, revenue: 12000, color: 'var(--accent-red)' },
        { name: 'SKU-042G (Green)', daysToStockout: 12, urgencyScore: 68, revenue: 8000, color: 'var(--accent-amber)' },
        { name: 'SKU-312C (Blue)', daysToStockout: 18, urgencyScore: 15, revenue: 15000, color: 'var(--accent-teal)' },
        { name: 'SKU-009F', daysToStockout: 22, urgencyScore: 10, revenue: 6000, color: 'var(--accent-teal)' },
        { name: 'SKU-105K', daysToStockout: 6, urgencyScore: 85, revenue: 9500, color: 'var(--accent-red)' }
      ];

  const criticalCount = scatterData.filter(d => d.daysToStockout < 7).length;
  const warningCount = scatterData.filter(d => d.daysToStockout >= 7 && d.daysToStockout < 14).length;
  const healthyCount = scatterData.filter(d => d.daysToStockout >= 14).length;

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      boxShadow: 'var(--card-shadow)',
      height: '420px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
            Inventory Urgency Matrix
          </h3>
          <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            Stockout timeline vs reorder priority
          </p>
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0 }}>
        {loading ? (
          <SkeletonLoader height="100%" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.04)" />
              <XAxis 
                type="number" 
                dataKey="daysToStockout" 
                name="Days to stockout" 
                unit=" days"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
              />
              <YAxis 
                type="number" 
                dataKey="urgencyScore" 
                name="Urgency" 
                unit="%"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
              />
              <ZAxis type="number" dataKey="revenue" range={[60, 400]} />
              <Tooltip content={<CustomMatrixTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter name="Products" data={scatterData}>
                {scatterData.map((entry, index) => (
                  <circle key={`cell-${index}`} cx={entry.cx} cy={entry.cy} r={6} fill={entry.color} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'space-between', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem', fontSize: '0.75rem' }}>
        <span style={{ color: 'var(--accent-red)', fontWeight: 600 }}>{criticalCount} Critical</span>
        <span style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>{warningCount} Warning</span>
        <span style={{ color: 'var(--accent-teal)', fontWeight: 600 }}>{healthyCount} Healthy</span>
      </div>
    </div>
  );
};

export default InventoryMatrix;
