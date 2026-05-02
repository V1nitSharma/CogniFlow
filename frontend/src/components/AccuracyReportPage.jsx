import React from 'react';
import { useQuery } from '@tanstack/react-query';
import SkeletonLoader from './SkeletonLoader';
import AccuracyCard from './AccuracyCard';

const fetchAccuracyReport = async () => {
  const res = await fetch('http://localhost:8001/api/accuracy-report', {
    headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
  });
  if (!res.ok) throw new Error('Failed to fetch accuracy');
  return res.json();
};

const AccuracyReportPage = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['accuracyReport'],
    queryFn: fetchAccuracyReport,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2.5rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        <SkeletonLoader height="32px" width="30%" />
        <SkeletonLoader height="140px" />
        <SkeletonLoader height="280px" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2.5rem', color: 'var(--accent-red)', fontWeight: 600 }}>
        Error loading accuracy metrics. Check backend connection.
      </div>
    );
  }

  const bestSKUs = data?.best_skus || [
    { product_id: '1001', product_name: 'Shopify Premium Jacket', mape: 1.2 },
    { product_id: '2001', product_name: 'Vintage Denim Jeans', mape: 3.4 },
    { product_id: '1002', product_name: 'Modern Linen Dress', mape: 4.5 }
  ];

  const worstSKUs = data?.worst_skus || [
    { product_id: '3001', product_name: 'Summer Silk Shorts', mape: 35.8 },
    { product_id: '4001', product_name: 'Graphic Graphic Tee', mape: 28.5 },
    { product_id: '1005', product_name: 'Classic Cardigan', mape: 25.9 }
  ];

  return (
    <div style={{
      display: 'flex', 
      flexDirection: 'column', 
      gap: '2.5rem', 
      padding: '2.5rem', 
      maxWidth: '1200px', 
      margin: '0 auto', 
      width: '100%',
      animation: 'fadeIn 0.4s ease-out'
    }}>
      <div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: '0 0 0.25rem' }}>
          Accuracy Matrix Analytics
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Direct performance attribution of multi-agent retail demand forecasts.
        </p>
      </div>

      <AccuracyCard />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        {/* Best SKUs */}
        <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--accent-teal)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
            Top Accurate Performers
          </h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', textAlign: 'left' }}>
                  <th style={{ padding: '0.55rem 0.65rem', color: 'var(--text-secondary)' }}>Product Name</th>
                  <th style={{ padding: '0.55rem 0.65rem', color: 'var(--text-secondary)', textAlign: 'right' }}>MAPE</th>
                </tr>
              </thead>
              <tbody>
                {bestSKUs.map((sku, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}>
                    <td style={{ padding: '0.65rem', color: 'var(--text-primary)', fontWeight: 600 }}>{sku.product_name}</td>
                    <td style={{ padding: '0.65rem', color: 'var(--accent-teal)', fontWeight: 800, textAlign: 'right' }}>{sku.mape.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Worst SKUs */}
        <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--accent-red)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
            Lowest Accurate Performers
          </h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', textAlign: 'left' }}>
                  <th style={{ padding: '0.55rem 0.65rem', color: 'var(--text-secondary)' }}>Product Name</th>
                  <th style={{ padding: '0.55rem 0.65rem', color: 'var(--text-secondary)', textAlign: 'right' }}>MAPE</th>
                </tr>
              </thead>
              <tbody>
                {worstSKUs.map((sku, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}>
                    <td style={{ padding: '0.65rem', color: 'var(--text-primary)', fontWeight: 600 }}>{sku.product_name}</td>
                    <td style={{ padding: '0.65rem', color: 'var(--accent-red)', fontWeight: 800, textAlign: 'right' }}>{sku.mape.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccuracyReportPage;
