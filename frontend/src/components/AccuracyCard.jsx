import React from 'react';
import { useQuery } from '@tanstack/react-query';
import SkeletonLoader from './SkeletonLoader';

const fetchAccuracy = async () => {
  const res = await fetch('http://localhost:8001/api/accuracy-report', {
    headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
  });
  if (!res.ok) throw new Error('Failed to fetch accuracy');
  return res.json();
};

const AccuracyCard = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['accuracyReport'],
    queryFn: fetchAccuracy,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <SkeletonLoader width="30%" height="20px" />
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          <SkeletonLoader flex={1} height="85px" />
          <SkeletonLoader flex={1} height="85px" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.25rem', border: '1px solid rgba(229, 77, 77, 0.2)', color: 'var(--accent-red)' }}>
        Failed to load accuracy report.
      </div>
    );
  }

  if (data?.insufficient_data) {
    return (
      <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600 }}>
        Collecting forecast data — check back after more pipeline runs
      </div>
    );
  }

  const mape7 = data ? data['7d_mape'] || 0 : 0;
  const mape30 = data ? data['30d_mape'] || 0 : 0;
  const total = data?.total_forecasts || 0;
  const withActuals = data?.forecasts_with_actuals || 0;

  const getColor = (v) => {
    if (v < 10) return 'var(--accent-teal)';
    if (v <= 20) return 'var(--accent-amber)';
    return 'var(--accent-red)';
  };

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      boxShadow: 'var(--card-shadow)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem',
      transition: 'transform 0.2s ease-in-out',
    }}
    className="kpi-hover-card"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Accuracy Tracking</h4>
          <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>Forecast performance monitoring</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 200px', background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>7D MAPE</span>
          <h3 style={{ fontSize: '1.85rem', fontWeight: 900, color: getColor(mape7), margin: '0.25rem 0' }}>{mape7.toFixed(1)}%</h3>
        </div>

        <div style={{ flex: '1 1 200px', background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>30D MAPE</span>
          <h3 style={{ fontSize: '1.85rem', fontWeight: 900, color: getColor(mape30), margin: '0.25rem 0' }}>{mape30.toFixed(1)}%</h3>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
        <span>Total Forecasts: <strong style={{ color: 'var(--text-primary)' }}>{total}</strong></span>
        <span>With Actuals: <strong style={{ color: 'var(--text-primary)' }}>{withActuals}</strong></span>
      </div>
    </div>
  );
};

export default AccuracyCard;
