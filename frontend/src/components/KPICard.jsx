import React from 'react';
import SkeletonLoader from './SkeletonLoader';

const KPICard = ({ title, value, subtitle, trend, icon: Icon, color = 'var(--accent-purple)', loading, extraContent }) => {
  if (loading) {
    return (
      <div style={{ background: 'var(--bg-mid)', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.05)', padding: '1.25rem', height: '120px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <SkeletonLoader width="60%" height="20px" />
        <SkeletonLoader width="80%" height="32px" />
        <SkeletonLoader width="40%" height="16px" />
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '14px',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      padding: '1.25rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: '0.25rem',
      boxShadow: 'var(--card-shadow)',
      transition: 'all 0.2s ease-in-out',
      cursor: 'default',
      position: 'relative',
      overflow: 'hidden'
    }}
    className="kpi-hover-card"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </span>
        {Icon && (
          <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: color }}>
            <Icon size={16} />
          </div>
        )}
      </div>

      <div style={{ marginTop: '0.25rem' }}>
        <h3 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
          {value}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', margin: '0.1rem 0 0' }}>
            {subtitle}
          </p>
        )}
      </div>

      {trend && (
        <div style={{ fontSize: '0.725rem', fontWeight: 700, color: trend.startsWith('+') || trend.includes('Good') ? 'var(--accent-teal)' : trend.startsWith('-') ? 'var(--accent-red)' : 'var(--accent-amber)', marginTop: '0.4rem' }}>
          {trend}
        </div>
      )}

      {extraContent && (
        <div style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.5rem' }}>
          {extraContent}
        </div>
      )}
    </div>
  );
};

export default KPICard;
