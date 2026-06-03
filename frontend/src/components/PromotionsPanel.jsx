import React, { useState } from 'react';

const PromotionsPanel = ({ bundles = [], products = [], isRetailMode }) => {
  const [activeTab, setActiveTab] = useState('bundles');

  // Filter soon-to-expire items (< 30 days remaining)
  const expiringItems = products
    .filter(p => p.days_remaining !== undefined && p.days_remaining < 30)
    .sort((a, b) => a.days_remaining - b.days_remaining);

  // Filter overstocked items (carrying cost > 0)
  const overstockItems = products
    .filter(p => (p.holding_cost || 0) > 0)
    .sort((a, b) => (b.holding_cost || 0) - (a.holding_cost || 0));

  const tabStyle = (tabId) => ({
    background: activeTab === tabId ? 'rgba(99, 102, 241, 0.15)' : 'rgba(255,255,255,0.01)',
    border: activeTab === tabId ? '1px solid var(--primary)' : '1px solid rgba(255,255,255,0.05)',
    color: activeTab === tabId ? 'white' : 'var(--on-surface-variant)',
    padding: '0.75rem 1.5rem',
    borderRadius: '0.75rem',
    fontSize: '0.75rem',
    fontWeight: 800,
    cursor: 'pointer',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem'
  });

  return (
    <section className="glass-panel" style={{
      padding: '3rem',
      borderRadius: '2.5rem',
      boxShadow: '0 25px 65px rgba(0,0,0,0.5)',
      border: '1px solid rgba(99, 102, 241, 0.15)',
      background: 'rgba(10, 10, 12, 0.65)'
    }}>
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.25rem' }}>campaign</span>
            <span style={{ fontSize: '0.625rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--primary)' }}>
              Retail Operations
            </span>
          </div>
          <h3 style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', margin: 0, letterSpacing: '-0.03em' }}>
            {isRetailMode ? '🎒 Store Promotions & Clearance Hub' : 'Store Promotions & Clearance Command Center'}
          </h3>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 500, marginTop: '0.35rem', margin: 0 }}>
            {isRetailMode
              ? 'Algorithmic bundles, expiry clearance clearances, and overstock liquidation promotions calculated dynamically.'
              : 'Dynamic marketing campaigns generated from GNN basket associations, batch shelf life status, and inventory holding costs.'}
          </p>
        </div>

        {/* Tab Buttons */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button style={tabStyle('bundles')} onClick={() => setActiveTab('bundles')}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>insights</span>
            {isRetailMode ? 'Combo Deals' : `GNN Combo Deals (${bundles.length})`}
          </button>
          <button style={tabStyle('expiry')} onClick={() => setActiveTab('expiry')}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>hourglass_empty</span>
            {isRetailMode ? 'Expiry Clearance' : `Expiry Clearance (${expiringItems.length})`}
          </button>
          <button style={tabStyle('overstock')} onClick={() => setActiveTab('overstock')}>
            <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>trending_down</span>
            {isRetailMode ? 'Overstock Markdowns' : `Overstock Markdowns (${overstockItems.length})`}
          </button>
        </div>
      </div>

      {/* Tab Contents: Bundles */}
      {activeTab === 'bundles' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '2rem'
        }} className="fade-in">
          {bundles.length === 0 ? (
            <div style={{ gridColumn: '1/-1', padding: '3rem', textAlign: 'center', color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.875rem' }}>
              No bundle deals calculated yet. Ensure overstocked products are present in the catalog.
            </div>
          ) : (
            bundles.map((bundle, index) => {
              const o = bundle.overstock_product;
              const p = bundle.partner_product;
              return (
                <div key={index} className="glass-card" style={{
                  padding: '2rem',
                  borderRadius: '1.75rem',
                  border: '1px solid rgba(255,255,255,0.03)',
                  background: 'rgba(255, 255, 255, 0.01)',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.5rem',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
                  e.currentTarget.style.boxShadow = '0 15px 35px rgba(99, 102, 241, 0.1)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.15)';
                }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Overstock product card */}
                    <div style={{
                      background: 'rgba(245, 158, 11, 0.03)',
                      padding: '1rem 1.25rem',
                      borderRadius: '1rem',
                      border: '1px solid rgba(245, 158, 11, 0.1)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>
                          Slow-Moving Overstock
                        </span>
                        <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{o.product_name}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--on-surface-variant)', display: 'block' }}>Stock: {o.stock_level}</span>
                        <span style={{ fontSize: '0.875rem', fontWeight: 900, color: 'white' }}>₹{o.avg_price.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Plus separator */}
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '0px', position: 'relative' }}>
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        fontWeight: 900,
                        color: 'var(--on-surface-variant)',
                        position: 'absolute',
                        zIndex: 2
                      }}>+</div>
                    </div>

                    {/* Recommended GNN partner */}
                    <div style={{
                      background: 'rgba(99, 102, 241, 0.03)',
                      padding: '1rem 1.25rem',
                      borderRadius: '1rem',
                      border: '1px solid rgba(99, 102, 241, 0.1)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>
                          GNN Affinity Partner
                        </span>
                        <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{p.product_name}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--secondary)', background: 'rgba(16,185,129,0.15)', padding: '0.15rem 0.35rem', borderRadius: '4px', display: 'block', marginBottom: '0.25rem', textTransform: 'uppercase' }}>High Affinity</span>
                        <span style={{ fontSize: '0.875rem', fontWeight: 900, color: 'white' }}>₹{p.unit_price.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Promo Bundle Deal Footer */}
                  <div style={{
                    borderTop: '1px dashed rgba(255,255,255,0.04)',
                    paddingTop: '1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 900,
                        background: 'rgba(16, 185, 129, 0.1)',
                        color: 'var(--secondary)',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '6px',
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        Save {bundle.discount_pct}% Combo Discount
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--on-surface-variant)', display: 'block', marginTop: '0.35rem' }}>
                        Combined total: ₹{bundle.original_total.toFixed(2)}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block' }}>Bundle Price</span>
                      <span style={{ fontSize: '1.5rem', fontWeight: 950, color: 'var(--secondary)', letterSpacing: '-0.02em' }}>₹{bundle.bundle_price.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab Contents: Expiry Clearance */}
      {activeTab === 'expiry' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2rem'
        }} className="fade-in">
          {expiringItems.length === 0 ? (
            <div style={{ gridColumn: '1/-1', padding: '3rem', textAlign: 'center', color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.875rem' }}>
              🟢 Excellent! No active shelf batches expiring within the 30-day window.
            </div>
          ) : (
            expiringItems.slice(0, 12).map((item, index) => {
              const critical = item.days_remaining < 15;
              const discount = critical ? 50 : 25;
              const type = critical ? 'Flat Clearance Markdown' : 'Cashback Promotion';
              const badgeBg = critical ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)';
              const badgeColor = critical ? 'var(--error)' : 'var(--accent)';
              const spoilValue = item.stock_level * item.avg_price;

              return (
                <div key={index} className="glass-card" style={{
                  padding: '1.75rem',
                  borderRadius: '1.5rem',
                  border: '1px solid rgba(255,255,255,0.03)',
                  background: 'rgba(255, 255, 255, 0.01)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 900,
                        background: badgeBg,
                        color: badgeColor,
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        textTransform: 'uppercase'
                      }}>
                        {item.days_remaining} Days Left
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--outline)', fontWeight: 600 }}>SKU #{item.product_id}</span>
                    </div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'white', margin: '0 0 0.25rem', letterSpacing: '-0.01em' }}>{item.product_name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Category: {item.category}</span>
                  </div>

                  <div style={{ display: 'flex', justify: 'space-between', background: 'rgba(255,255,255,0.01)', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.02)' }}>
                    <div>
                      <span style={{ fontSize: '0.55rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block' }}>Stock on Hand</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{item.stock_level} Units</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.55rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block' }}>Spoilage Risk</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--error)' }}>₹{spoilValue.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{
                    borderTop: '1px dashed rgba(255,255,255,0.04)',
                    paddingTop: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', display: 'block' }}>Suggested Deal</span>
                      <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'white' }}>{discount}% {type}</span>
                    </div>
                    <span style={{
                      fontSize: '0.625rem',
                      fontWeight: 900,
                      background: 'rgba(16, 185, 129, 0.1)',
                      color: 'var(--secondary)',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      textTransform: 'uppercase',
                      border: '1px solid rgba(16, 185, 129, 0.2)'
                    }}>
                      Activate Promo
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab Contents: Overstock Markdowns */}
      {activeTab === 'overstock' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2rem'
        }} className="fade-in">
          {overstockItems.length === 0 ? (
            <div style={{ gridColumn: '1/-1', padding: '3rem', textAlign: 'center', color: 'var(--outline)', fontStyle: 'italic', fontSize: '0.875rem' }}>
              🟢 Excellent! All warehouse allocation parameters are running at nominal sizes.
            </div>
          ) : (
            overstockItems.slice(0, 12).map((item, index) => {
              const urgent = item.holding_cost > 15.0;
              const discount = urgent ? 50 : 25;
              const lockedCash = item.stock_level * item.avg_price;

              return (
                <div key={index} className="glass-card" style={{
                  padding: '1.75rem',
                  borderRadius: '1.5rem',
                  border: '1px solid rgba(255,255,255,0.03)',
                  background: 'rgba(255, 255, 255, 0.01)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 900,
                        background: 'rgba(245, 158, 11, 0.15)',
                        color: 'var(--accent)',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        textTransform: 'uppercase'
                      }}>
                        Leak: ₹{item.holding_cost.toFixed(2)}/mo
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--outline)', fontWeight: 600 }}>SKU #{item.product_id}</span>
                    </div>
                    <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'white', margin: '0 0 0.25rem', letterSpacing: '-0.01em' }}>{item.product_name}</h4>
                    <span style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>Category: {item.category}</span>
                  </div>

                  <div style={{ display: 'flex', justify: 'space-between', background: 'rgba(255,255,255,0.01)', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1px solid rgba(255,255,255,0.02)' }}>
                    <div>
                      <span style={{ fontSize: '0.55rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block' }}>Current Stock</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{item.stock_level} Units</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.55rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block' }}>Locked Capital</span>
                      <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--accent)' }}>₹{lockedCash.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{
                    borderTop: '1px dashed rgba(255,255,255,0.04)',
                    paddingTop: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', display: 'block' }}>Suggested Liquidation</span>
                      <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'white' }}>{discount}% Liquidation Markdown</span>
                    </div>
                    <span style={{
                      fontSize: '0.625rem',
                      fontWeight: 900,
                      background: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--primary)',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '4px',
                      textTransform: 'uppercase',
                      border: '1px solid rgba(99, 102, 241, 0.2)'
                    }}>
                      Apply Discount
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};

export default PromotionsPanel;
