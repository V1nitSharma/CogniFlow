import React, { useState, useEffect } from 'react';
import { useProducts } from '../hooks/useApi';

const HeroSection = ({ data, loading, isRetailMode, onProductChange }) => {
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const { products } = useProducts();

  useEffect(() => {
    if (data) {
      setQuery(data.product_name || '');
      setSelectedId(data.product_id || '');
    } else {
      setQuery('');
      setSelectedId('');
    }
  }, [data]);

  const productName = data?.product_name || (isRetailMode ? "Shelf Intelligence" : "Agentic Intelligence");

  const filtered = products.filter(p => {
    const nameStr = p.product_name ? String(p.product_name).toLowerCase() : '';
    const idStr = p.product_id ? String(p.product_id).toLowerCase() : '';
    const q = query.toLowerCase();
    return nameStr.includes(q) || idStr.includes(q);
  }).slice(0, 10); // Show top 10 matches

  const handleExecute = () => {
    if (selectedId) {
      onProductChange(selectedId);
    } else if (filtered.length > 0) {
      onProductChange(filtered[0].product_id);
    }
  };

  return (
    <section style={{ position: 'relative' }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute',
        top: '-6rem',
        left: '-6rem',
        width: '24rem',
        height: '24rem',
        background: 'rgba(173,198,255,0.06)',
        filter: 'blur(80px)',
        borderRadius: '50%',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.5rem',
        background: 'rgba(96,165,250,0.1)',
        padding: '0.4rem 0.8rem',
        borderRadius: '99px',
        marginBottom: '1.5rem',
        border: '1px solid rgba(96,165,250,0.2)',
        position: 'relative',
        zIndex: 1,
      }}>
        <div className="agent-pulse" style={{ width: '6px', height: '6px', background: 'var(--primary)', borderRadius: '50%' }} />
        <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {isRetailMode ? '🤖 Smart Store Assistant Swarm Online' : 'Multi-Agent System Active'}
        </span>
      </div>

      <h1 style={{
        fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
        fontWeight: 900,
        letterSpacing: '-0.04em',
        color: 'var(--on-surface)',
        lineHeight: 0.95,
        marginBottom: '1rem',
        position: 'relative',
        zIndex: 1,
      }}>
        {productName}<span style={{ color: 'var(--primary)' }}>.</span>
      </h1>

      <p style={{
        fontSize: '1.125rem',
        color: 'var(--on-surface-variant)',
        fontWeight: 400,
        letterSpacing: '0.01em',
        maxWidth: '40rem',
        lineHeight: 1.6,
        marginBottom: '2.5rem',
        position: 'relative',
        zIndex: 1,
      }}>
        {isRetailMode 
          ? 'CogniFlow scours store sales records, calculates fast shelf speeds, and recommends optimized restocking actions using dynamic smart AI assistants.'
          : 'CogniFlow scours historical databases, predicts demand distributions, and optimizes inventory levels through an autonomous swarm of specialized agents.'}
      </p>

      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', position: 'relative', zIndex: 2, maxWidth: '44rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <span className="material-symbols-outlined" style={{
            position: 'absolute',
            left: '1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--outline)',
            fontSize: '1.2rem',
            pointerEvents: 'none',
          }}>
            search
          </span>
          <input
            type="text"
            placeholder={isRetailMode ? 'Search by product name, barcode, or category...' : 'Analyze specific SKU, category, or trend...'}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedId('');
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 200)}
            style={{
              width: '100%',
              background: 'var(--surface-container-low)',
              border: 'none',
              outline: focused ? '2px solid rgba(173,198,255,0.4)' : '2px solid transparent',
              borderRadius: '0.75rem',
              padding: '1rem 1rem 1rem 3rem',
              color: 'var(--on-surface)',
              fontSize: '0.875rem',
              fontFamily: 'Inter',
              transition: 'all 0.2s',
            }}
          />

          {/* Autocomplete dropdown */}
          {focused && query.length > 0 && filtered.length > 0 && (
            <div className="glass-panel" style={{
              position: 'absolute',
              top: 'calc(100% + 0.5rem)',
              left: 0,
              width: '100%',
              maxHeight: '300px',
              overflowY: 'auto',
              borderRadius: '0.75rem',
              border: '1px solid rgba(66,71,84,0.4)',
              padding: '0.5rem',
              zIndex: 20,
              background: '#0a192f',
              boxShadow: '0 10px 50px rgba(0,0,0,0.8)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
            }}>
              {filtered.map((item) => (
                <div
                  key={item.product_id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  onClick={() => {
                    setQuery(item.product_name);
                    setSelectedId(item.product_id);
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--on-surface)' }}>
                    <span style={{ color: 'var(--primary)', fontWeight: 800, marginRight: '0.5rem' }}>#{item.product_id}</span>
                    {item.product_name}
                  </span>
                  <span style={{
                    fontSize: '0.625rem',
                    background: 'rgba(96,165,250,0.15)',
                    color: 'var(--primary)',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '0.25rem',
                    fontWeight: 700,
                  }}>
                    ID-{item.product_id}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleExecute}
          disabled={loading}
          style={{
            background: 'var(--primary)',
            color: 'var(--on-primary)',
            padding: '1rem 2rem',
            borderRadius: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontSize: '0.75rem',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.2s',
            opacity: loading ? 0.6 : 1,
          }}
          onMouseEnter={(e) => { if (!loading) e.currentTarget.style.boxShadow = '0 0 25px rgba(173,198,255,0.4)'; }}
          onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
          onMouseDown={(e) => { if (!loading) e.currentTarget.style.transform = 'scale(0.95)'; }}
          onMouseUp={(e) => { if (!loading) e.currentTarget.style.transform = 'scale(1)'; }}
        >
          {loading ? 'Processing...' : (isRetailMode ? 'Start AI Scan' : 'Execute Pipeline')}
        </button>
      </div>
    </section>
  );
};

export default HeroSection;
