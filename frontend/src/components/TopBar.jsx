import React, { useState } from 'react';
import { useProducts } from '../hooks/useApi';

const tabs = ['Overview', 'Inventory', 'Demand', 'Reports'];

const TopBar = ({ selectedProductId, onProductChange, isRetailMode, setIsRetailMode }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { products } = useProducts();

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      right: 0,
      left: '18rem',
      zIndex: 30,
      height: '4.5rem',
      background: 'rgba(11, 15, 25, 0.75)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0 2.5rem',
      boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
    }}>
      {/* Control Center Page Title */}
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
        <div style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: '#10b981',
          boxShadow: '0 0 10px #10b981',
          animation: 'pulse 2s infinite'
        }}></div>
        <h2 style={{ 
          fontSize: '0.8125rem', 
          fontWeight: 900, 
          textTransform: 'uppercase', 
          color: 'white', 
          letterSpacing: '0.15em',
          margin: 0,
          fontFamily: "'Outfit', 'Inter', sans-serif"
        }}>
          {isRetailMode ? 'Store Control Console' : 'COGNIFLOW CONTROL CENTER'}
        </h2>
      </div>

      {/* Center/Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem' }}>

        {/* Dynamic Retail English Toggle Switch */}
        <div style={{
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '999px',
          padding: '0.2rem',
          position: 'relative',
          cursor: 'pointer',
          userSelect: 'none',
          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.4)'
        }}>
          {/* Jargon Mode Pill */}
          <div 
            onClick={() => setIsRetailMode(false)}
            style={{
              padding: '0.45rem 1.15rem',
              borderRadius: '999px',
              fontSize: '0.6875rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              color: !isRetailMode ? 'white' : 'var(--on-surface-variant)',
              background: !isRetailMode ? 'rgba(255, 255, 255, 0.06)' : 'transparent',
              boxShadow: !isRetailMode ? '0 4px 12px rgba(0,0,0,0.3)' : 'none',
              border: !isRetailMode ? '1px solid rgba(255,255,255,0.05)' : '1px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '0.95rem' }}>science</span>
            Jargon
          </div>

          {/* Retail English Mode Pill */}
          <div 
            onClick={() => setIsRetailMode(true)}
            style={{
              padding: '0.45rem 1.15rem',
              borderRadius: '999px',
              fontSize: '0.6875rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              color: isRetailMode ? 'white' : 'var(--on-surface-variant)',
              background: isRetailMode ? 'var(--primary)' : 'transparent',
              boxShadow: isRetailMode ? '0 4px 20px var(--primary-glow)' : 'none',
              border: isRetailMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid transparent',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '0.95rem' }}>storefront</span>
            Retail English
          </div>
        </div>

        {/* Custom Product Selector */}
        <div style={{ position: 'relative', width: '17rem' }}>
          <div 
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              background: 'rgba(10, 25, 47, 0.6)',
              color: 'white',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              borderRadius: '0.85rem',
              padding: '0.6rem 1.25rem',
              fontSize: '0.8125rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
              transition: 'all 0.2s',
              fontFamily: "'Outfit', sans-serif"
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--primary)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = dropdownOpen ? 'var(--primary)' : 'rgba(99, 102, 241, 0.3)'}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {products.find(p => p.product_id.toString() === selectedProductId.toString()) ? (
                <>
                  <span style={{ color: 'var(--primary)', fontWeight: 850, marginRight: '0.5rem' }}>
                    SKU #{products.find(p => p.product_id.toString() === selectedProductId.toString())?.product_id}
                  </span>
                  {products.find(p => p.product_id.toString() === selectedProductId.toString())?.product_name}
                </>
              ) : 'Select Store Product...'}
            </span>
            <span className="material-symbols-outlined" style={{ fontSize: '1.25rem', opacity: 0.7 }}>
              {dropdownOpen ? 'expand_less' : 'expand_more'}
            </span>
          </div>

          {dropdownOpen && (
            <ul style={{
              position: 'absolute',
              top: 'calc(100% + 0.5rem)',
              left: 0,
              width: '100%',
              background: 'rgba(17, 24, 39, 0.95)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '1rem',
              boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
              zIndex: 100,
              listStyle: 'none',
              padding: '0.4rem',
              maxHeight: '320px',
              overflowY: 'auto',
              scrollbarWidth: 'none',
              animation: 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}>
              {products.map((p) => (
                <li
                  key={p.product_id}
                  onClick={() => {
                    onProductChange(p.product_id);
                    setDropdownOpen(false);
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(59,130,246,0.08)';
                    e.currentTarget.style.color = 'white';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = selectedProductId.toString() === p.product_id.toString() ? 'rgba(59,130,246,0.05)' : 'transparent';
                    e.currentTarget.style.color = selectedProductId.toString() === p.product_id.toString() ? 'white' : 'var(--on-surface-variant)';
                  }}
                  style={{
                    padding: '0.75rem 1.15rem',
                    borderRadius: '0.65rem',
                    fontSize: '0.8125rem',
                    color: selectedProductId.toString() === p.product_id.toString() ? 'white' : 'var(--on-surface-variant)',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    fontWeight: selectedProductId.toString() === p.product_id.toString() ? 800 : 500,
                    background: selectedProductId.toString() === p.product_id.toString() ? 'rgba(59,130,246,0.05)' : 'transparent',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ color: 'var(--primary)', fontWeight: 900, marginRight: '0.6rem', fontSize: '0.75rem' }}>#{p.product_id}</span>
                  {p.product_name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          style={{
            background: 'var(--primary)',
            color: 'white',
            padding: '0.65rem 1.35rem',
            borderRadius: '0.75rem',
            fontSize: '0.6875rem',
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 6px 15px var(--primary-glow)',
            transition: 'all 0.2s',
            fontFamily: "'Outfit', sans-serif"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 25px var(--primary-glow)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 6px 15px var(--primary-glow)';
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.96)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          {isRetailMode ? 'Simulate Forecast' : 'Run Analysis'}
        </button>

        <span
          className="material-symbols-outlined"
          style={{ color: 'var(--outline)', cursor: 'pointer', fontSize: '1.35rem', transition: 'color 0.2s' }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--outline)'}
        >
          notifications
        </span>

        <div style={{
          width: '2.25rem',
          height: '2.25rem',
          borderRadius: '50%',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255,255,255,0.03)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '1.25rem', color: 'var(--primary)' }}>person</span>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
