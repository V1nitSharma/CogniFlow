import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { useProducts } from '../hooks/useApi';

const HeroSection = ({ data, loading, onProductChange }) => {
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const { products } = useProducts();
  
  const productName = data?.product_name || "Agentic Intelligence";

  const filtered = products.filter(p => 
    p.product_name.toLowerCase().includes(query.toLowerCase()) || 
    p.product_id.toString().includes(query)
  ).slice(0, 10); // Show top 10 matches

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

      <motion.h1 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          fontWeight: 900,
          letterSpacing: '-0.04em',
          color: 'var(--on-surface)',
          lineHeight: 1,
          marginBottom: '0.5rem',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {productName}<span style={{ color: 'var(--primary)' }}>.</span>
      </motion.h1>

      <motion.p 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{
          fontSize: '1.125rem',
          color: 'var(--on-surface-variant)',
          fontWeight: 300,
          letterSpacing: '0.01em',
          maxWidth: '42rem',
          marginBottom: '2rem',
          position: 'relative',
          zIndex: 1,
        }}
      >
        Autonomous demand forecasting and supply chain optimization powered by agentic intelligence.
      </motion.p>

      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', position: 'relative', zIndex: 2, maxWidth: '44rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search 
            size={18}
            style={{
              position: 'absolute',
              left: '1rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--outline)',
              pointerEvents: 'none',
            }} 
          />
          <input
            type="text"
            placeholder="Analyze specific SKU, category, or trend..."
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
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel" 
              style={{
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
                background: 'var(--surface-container-low)',
                boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
              }}
            >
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
            </motion.div>
          )}
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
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
            transition: 'opacity 0.2s',
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? 'Processing...' : 'Execute Pipeline'}
        </motion.button>
      </div>
    </section>
  );
};

export default HeroSection;
