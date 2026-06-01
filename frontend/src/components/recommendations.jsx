import React from 'react';

const Recommendations = ({ data, loading, isRetailMode }) => {
  const recommendations = data?.insights?.suggestions?.cross_sell_products || [];

  if (loading) {
    return (
      <section style={{ opacity: 0.6 }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '1rem', color: 'var(--on-surface)' }}>
          {isRetailMode ? '🌟 Frequently Bought Together' : 'Recommended Cross-sells'}
        </h3>
        <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto' }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ minWidth: '250px', height: '120px', background: 'var(--surface-container-low)', borderRadius: '1rem' }} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '1rem', color: 'var(--on-surface)' }}>
        {isRetailMode ? '🌟 Frequently Bought Together (Customer Synergies)' : 'Recommended Cross-sells'}
      </h3>
      <div style={{
        display: 'flex',
        gap: '2rem',
        overflowX: 'auto',
        paddingBottom: '1rem',
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--outline) transparent'
      }}>
        {recommendations.length > 0 ? recommendations.map((rec, i) => (
          <div key={i} style={{
            minWidth: '320px',
            background: 'var(--surface-container-low)',
            borderRadius: '1rem',
            padding: '2rem',
            border: '1px solid rgba(66,71,84,0.15)',
            transition: 'transform 0.2s, background 0.2s',
            cursor: 'pointer'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-4px)';
            e.currentTarget.style.background = 'var(--surface-container-high)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.background = 'var(--surface-container-low)';
          }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--primary)', background: 'rgba(96,165,250,0.15)', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>
                {isRetailMode ? 'Strong Connection' : `${rec.match || 'High'} Match`}
              </span>
              <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>SKU #{rec.product_id}</span>
            </div>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--on-surface)', marginBottom: '0.25rem' }}>{rec.product_name}</h4>
            <div style={{ fontSize: '0.875rem', fontWeight: 900, color: 'var(--secondary)', marginBottom: '0.5rem' }}>
              {rec.unit_price ? `₹${rec.unit_price.toFixed(2)}` : '--'}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0, lineHeight: 1.4 }}>
              {isRetailMode 
                ? (rec.reason || `Spotted via Customer Purchase Behavior Map`).replace("GNN Node embedding affinity", "Strong shopping synergy with this product line")
                : (rec.reason || `Identified via ${data?.insights?.suggestions?.strategy || 'Graph Analysis'}`)}
            </p>
          </div>
        )) : (
          <div style={{
            width: '100%',
            padding: '2rem',
            textAlign: 'center',
            background: 'var(--surface-container-low)',
            borderRadius: '1rem',
            border: '1px dashed rgba(66,71,84,0.3)',
            color: 'var(--outline)',
            fontSize: '0.875rem'
          }}>
            <span className="material-symbols-outlined" style={{ display: 'block', fontSize: '2rem', marginBottom: '0.5rem' }}>inventory_2</span>
            {isRetailMode ? 'No shopper connection patterns found for this item yet.' : 'No cross-sell recommendations available for this product category.'}
          </div>
        )}
      </div>
    </section>
  );
};

export default Recommendations;
