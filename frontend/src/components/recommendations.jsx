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
    <section style={{ marginTop: '2.5rem' }}>
      <h3 style={{ 
        fontSize: '1.75rem', 
        fontWeight: 900, 
        marginBottom: '1.5rem', 
        letterSpacing: '-0.03em', 
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--tertiary) 100%)', 
        WebkitBackgroundClip: 'text', 
        WebkitTextFillColor: 'transparent',
        display: 'inline-block'
      }}>
        {isRetailMode ? '🌟 Frequently Bought Together (Customer Synergies)' : 'Recommended Cross-sells'}
      </h3>
      <div style={{
        display: 'flex',
        gap: '2rem',
        overflowX: 'auto',
        paddingBottom: '1.5rem',
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--outline) transparent'
      }}>
        {recommendations.length > 0 ? recommendations.map((rec, i) => (
          <div key={i} style={{
            minWidth: '380px',
            background: 'var(--surface-container-low)',
            borderRadius: '1.5rem',
            padding: '2.5rem',
            border: '1px solid rgba(66,71,84,0.15)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            cursor: 'pointer'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-6px)';
            e.currentTarget.style.background = 'var(--surface-container-high)';
            e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
            e.currentTarget.style.boxShadow = '0 15px 35px rgba(99, 102, 241, 0.15)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.background = 'var(--surface-container-low)';
            e.currentTarget.style.borderColor = 'rgba(66,71,84,0.15)';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.15)';
          }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)', background: 'rgba(99,102,241,0.15)', padding: '0.25rem 0.6rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                {isRetailMode ? 'Strong Connection' : `${rec.match || 'High'} Match`}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--outline)', fontWeight: 600 }}>SKU #{rec.product_id}</span>
            </div>
            <h4 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white', marginBottom: '0.35rem', letterSpacing: '-0.02em' }}>{rec.product_name}</h4>
            <div style={{ fontSize: '1.1rem', fontWeight: 950, color: 'var(--secondary)', marginBottom: '0.75rem' }}>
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
