import React, { useState } from 'react';
import { useProducts } from '../hooks/useApi';

const tabs = ['Overview', 'Inventory', 'Demand', 'Reports'];

const TopBar = ({ selectedProductId, onProductChange }) => {
  const [activeTab, setActiveTab] = useState('Overview');
  const { products, loading: productsLoading } = useProducts();

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      right: 0,
      left: '18rem',
      zIndex: 30,
      height: '4rem',
      background: 'var(--surface)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0 2rem',
      boxShadow: '0 4px 30px rgba(0,0,0,0.4)',
    }}>
      {/* Nav Tabs */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <a
              key={tab}
              href="#"
              onClick={(e) => { e.preventDefault(); setActiveTab(tab); }}
              style={{
                color: isActive ? '#60a5fa' : 'var(--outline)',
                borderBottom: isActive ? '2px solid #60a5fa' : '2px solid transparent',
                paddingBottom: '2px',
                textDecoration: 'none',
                fontFamily: 'Inter',
                fontWeight: 500,
                fontSize: '0.875rem',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = '#93c5fd'; }}
              onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--outline)'; }}
            >
              {tab}
            </a>
          );
        })}
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Product Selector */}
        <select
          value={selectedProductId}
          onChange={(e) => onProductChange(e.target.value)}
          style={{
            background: 'var(--surface-container-high)',
            color: 'var(--on-surface)',
            border: '1px solid var(--outline-variant)',
            borderRadius: '0.5rem',
            padding: '0.5rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
            maxWidth: '15rem',
          }}
        >
          <option value="">Select a Product</option>
          {products.map((p) => (
            <option key={p.product_id} value={p.product_id}>
              {p.product_name} ({p.product_id})
            </option>
          ))}
        </select>

        <button
          style={{
            background: 'var(--primary-container)',
            color: 'var(--on-primary-container)',
            padding: '0.5rem 1rem',
            borderRadius: '9999px',
            fontSize: '0.625rem',
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            border: 'none',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 0 15px rgba(77,142,255,0.5)'}
          onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.95)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          Run Analysis
        </button>
        <span
          className="material-symbols-outlined"
          style={{ color: 'var(--outline)', cursor: 'pointer', fontSize: '1.5rem', transition: 'color 0.2s' }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--on-surface)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--outline)'}
        >
          notifications
        </span>
        <div style={{
          width: '2rem',
          height: '2rem',
          borderRadius: '9999px',
          overflow: 'hidden',
          border: '1px solid rgba(173,198,255,0.3)',
          background: 'var(--surface-container-highest)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.2rem', color: 'var(--primary)' }}>person</span>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
