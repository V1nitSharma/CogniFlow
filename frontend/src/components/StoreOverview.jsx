import React from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const formatCurrency = (val) => {
  if (val >= 10000000) {
    return `₹${(val / 10000000).toFixed(2)}Cr`; // Crores
  } else if (val >= 100000) {
    return `₹${(val / 100000).toFixed(2)}L`; // Lakhs
  } else if (val >= 1000) {
    return `₹${(val / 1000).toFixed(1)}k`; // Thousands
  }
  return `₹${val.toFixed(2)}`;
};

const formatNumber = (val) => {
  if (val >= 10000000) {
    return `${(val / 10000000).toFixed(2)}Cr`;
  } else if (val >= 100000) {
    return `${(val / 100000).toFixed(2)}L`;
  } else if (val >= 1000) {
    return `${(val / 1000).toFixed(1)}k`;
  }
  return val.toString();
};

const StoreOverview = ({ report, loading, isRetailMode, onSelectRandomProduct, products = [], bundles = [], liveTransactions = [], onRefetch }) => {
  const [activeDetailSection, setActiveDetailSection] = React.useState(null);
  const [isReplenishing, setIsReplenishing] = React.useState(false);
  const [isConfirmed, setIsConfirmed] = React.useState(false);
  const [txSearchQuery, setTxSearchQuery] = React.useState('');
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '500px',
        color: 'var(--on-surface-variant)'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          border: '3px solid var(--primary)',
          borderTopColor: 'transparent',
          animation: 'spin 1s linear infinite',
          marginBottom: '1.5rem',
          boxShadow: '0 0 15px var(--primary-glow)'
        }}></div>
        <p style={{ fontWeight: 900, letterSpacing: '0.15em', textTransform: 'uppercase', fontSize: '0.75rem', opacity: 0.8 }}>
          Analyzing Live SQL Catalog & Ingesting Store Diagnostics...
        </p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!report || report.status !== 'success') {
    return (
      <div style={{
        background: 'rgba(244,63,94,0.05)',
        border: '1px solid rgba(244,63,94,0.2)',
        borderRadius: '1.5rem',
        padding: '3rem',
        textAlign: 'center',
        color: 'var(--error)'
      }}>
        <span className="material-symbols-outlined" style={{ fontSize: '3rem', marginBottom: '1rem' }}>database_off</span>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '0.5rem' }}>Failed to Fetch Store Diagnostics</h3>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Ensure your PostgreSQL server and FastAPI backend on port 8000 are fully active.</p>
      </div>
    );
  }

  const metrics = report.metrics || {};
  const categories = report.category_performance || [];
  const promotions = report.promotional_lift || [];
  const advisories = report.analyst_advisory || [];

  const maxCategoryRevenue = categories.length > 0 ? Math.max(...categories.map(c => c.revenue)) : 1;
  const maxCategoryMargin = categories.length > 0 ? Math.max(...categories.map(c => c.average_margin_pct || 0)) : 1;
  const maxPromoUnits = promotions.length > 0 ? Math.max(...promotions.map(p => p.units_sold)) : 1;

  const totalInventoryValuation = products.reduce((acc, p) => acc + ((p.stock_level || 0) * (p.avg_price || 0)), 0);

  const kpis = [
    {
      type: 'revenue',
      label: isRetailMode ? '💰 Total Money Made' : 'Gross Store Revenue',
      value: formatCurrency(metrics.total_gross_revenue || 0),
      raw: metrics.total_gross_revenue,
      icon: 'payments',
      color: 'var(--primary)',
      glow: 'var(--primary-glow)',
      textGradient: 'linear-gradient(135deg, #93c5fd 0%, var(--primary) 100%)',
      sub: isRetailMode ? 'Total revenue inside our cash vault' : 'Cumulative Transaction Vault'
    },
    {
      type: 'valuation',
      label: isRetailMode ? '💰 Inventory Asset Value' : 'Inventory Valuation',
      value: formatCurrency(totalInventoryValuation),
      raw: totalInventoryValuation,
      icon: 'account_balance_wallet',
      color: 'var(--tertiary)',
      glow: 'rgba(99, 102, 241, 0.15)',
      textGradient: 'linear-gradient(135deg, #c7d2fe 0%, var(--tertiary) 100%)',
      sub: isRetailMode ? 'Total value of all in-hand stock' : 'Value of In-Hand Inventory at Cost'
    },
    {
      type: 'units_sold',
      label: isRetailMode ? '🛍️ Total Customer Purchases' : 'Total Units Sold',
      value: formatNumber(metrics.total_units_sold || 0),
      raw: metrics.total_units_sold,
      icon: 'shopping_bag',
      color: 'var(--secondary)',
      glow: 'var(--secondary-glow)',
      textGradient: 'linear-gradient(135deg, #a7f3d0 0%, var(--secondary) 100%)',
      sub: isRetailMode ? 'Aggregate customer items taken home' : 'Fulfilled Sales Velocity'
    },
    {
      type: 'margin',
      label: isRetailMode ? '📈 Take-Home Profit Rate' : 'Average Store Margin',
      value: `${(metrics.average_store_margin_pct || 0).toFixed(1)}%`,
      raw: metrics.average_store_margin_pct,
      icon: 'percent',
      color: 'var(--accent)',
      glow: 'rgba(245, 158, 11, 0.15)',
      textGradient: 'linear-gradient(135deg, #fef3c7 0%, var(--accent) 100%)',
      sub: isRetailMode ? 'Our average profit cut per sale' : 'Weighted Yield Performance'
    },
    {
      type: 'stockouts',
      label: isRetailMode ? '🚨 Dangerously Empty Shelves' : 'Critical Stockouts',
      value: `${metrics.critical_stockout_count || 0} SKUs`,
      raw: metrics.critical_stockout_count,
      icon: 'error',
      color: 'var(--error)',
      glow: 'rgba(239, 68, 68, 0.15)',
      textGradient: 'linear-gradient(135deg, #fca5a5 0%, var(--error) 100%)',
      sub: isRetailMode ? 'Empty shelves risking customer disappointment' : 'Below Safety Stock Thresholds'
    },
    {
      type: 'capital_leak',
      label: isRetailMode ? '💸 Rent on Dusty Stock' : 'Monthly Capital Leak',
      value: formatCurrency(metrics.monthly_carrying_holding_cost || 0),
      raw: metrics.monthly_carrying_holding_cost,
      icon: 'trending_down',
      color: 'var(--accent)',
      glow: 'rgba(245, 158, 11, 0.15)',
      textGradient: 'linear-gradient(135deg, #fef9c3 0%, var(--accent) 100%)',
      sub: isRetailMode ? 'Cash frozen in slow warehouse items' : 'Overstock Carrying holding cost'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }} className="fade-in">
      
      {/* Dynamic Welcome Banner */}
      <section className="glass-panel" style={{
        background: 'linear-gradient(135deg, var(--primary-glow) 0%, var(--surface) 100%)',
        padding: '2.5rem 3rem',
        borderRadius: '2.5rem',
        border: '1px solid var(--outline)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 25px 65px rgba(0,0,0,0.5)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--secondary)', boxShadow: '0 0 10px var(--secondary)' }} className="agent-pulse"></div>
            <span style={{ fontSize: '0.625rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--secondary)' }}>
              {isRetailMode ? 'Operational Store View' : 'Operational Overview Mode'}
            </span>
          </div>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 950, letterSpacing: '-0.04em', margin: 0, color: 'white', lineHeight: 1.1 }}>
            {isRetailMode ? 'Smart Shopkeeper' : 'FMCG Retail'} <span style={{ color: 'var(--primary)' }}>{isRetailMode ? 'Control Board' : 'Command Center'}</span>
          </h2>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', fontWeight: 500, marginTop: '0.5rem', maxWidth: '38rem', lineHeight: 1.5 }}>
            {isRetailMode 
              ? 'We are monitoring all our customer sales, tracking empty shelves in real time, and showing how each department is performing. Select any product from the catalog on the left to see its shelf forecasts!'
              : 'Analyzing aggregate store-wide transactions, tracking real-time stockouts, and projecting category-level volume distribution. Select a product from the sidebar to inspect dynamic forecasts.'}
          </p>
        </div>
        <button
          onClick={onSelectRandomProduct}
          style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--tertiary) 100%)',
            border: 'none',
            color: 'white',
            borderRadius: '0.75rem',
            padding: '1rem 1.75rem',
            fontSize: '0.75rem',
            fontWeight: 800,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: '0 10px 25px var(--primary-glow)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>explore</span>
          {isRetailMode ? 'Pick Random Shelf' : 'Analyze Spot SKU'}
        </button>
      </section>

      {/* KPI Cards Grid */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '2rem'
      }}>
        {kpis.map((kpi, index) => (
          <div
            key={index}
            className="glass-card"
            onClick={() => setActiveDetailSection(activeDetailSection === kpi.type ? null : kpi.type)}
            style={{
              padding: '2rem',
              borderRadius: '1.75rem',
              minHeight: '180px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: activeDetailSection === kpi.type ? `2px solid ${kpi.color}` : '1px solid rgba(255,255,255,0.04)',
              boxShadow: activeDetailSection === kpi.type ? `0 15px 35px ${kpi.glow}` : '0 10px 30px rgba(0,0,0,0.2)',
              position: 'relative',
              overflow: 'hidden',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.borderColor = kpi.color;
              e.currentTarget.style.boxShadow = `0 15px 35px ${kpi.glow}`;
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = activeDetailSection === kpi.type ? kpi.color : 'rgba(255,255,255,0.04)';
              e.currentTarget.style.boxShadow = activeDetailSection === kpi.type ? `0 15px 35px ${kpi.glow}` : '0 10px 30px rgba(0,0,0,0.2)';
            }}
          >
            {/* Glow backing */}
            <div style={{
              position: 'absolute',
              top: '-3rem',
              right: '-3rem',
              width: '8rem',
              height: '8rem',
              background: kpi.glow,
              filter: 'blur(30px)',
              borderRadius: '50%',
              pointerEvents: 'none',
              zIndex: 0
            }}></div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
              <div>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 900,
                  textTransform: 'uppercase',
                  color: 'var(--on-surface-variant)',
                  letterSpacing: '0.1em',
                  display: 'block',
                  marginBottom: '0.5rem'
                }}>
                  {kpi.label}
                </span>
                <div style={{
                  fontSize: '2.5rem',
                  fontWeight: 950,
                  letterSpacing: '-0.03em',
                  background: kpi.textGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  lineHeight: 1.0
                }}>
                  {kpi.value}
                </div>
              </div>
              <div style={{
                width: '3rem',
                height: '3rem',
                borderRadius: '1rem',
                background: `rgba(255,255,255,0.02)`,
                border: '1px solid rgba(255,255,255,0.05)',
                color: kpi.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'inset 0 0 10px rgba(255,255,255,0.01)'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.5rem' }}>{kpi.icon}</span>
              </div>
            </div>

            <div style={{
              fontSize: '0.6875rem',
              fontWeight: 600,
              color: 'var(--on-surface-variant)',
              borderTop: '1px solid rgba(255,255,255,0.04)',
              paddingTop: '1rem',
              marginTop: '1.5rem',
              position: 'relative',
              zIndex: 1,
              opacity: 0.8
            }}>
              {kpi.sub}
            </div>
          </div>
        ))}
      </section>

      {/* Dynamic Interactive Details Panel */}
      {activeDetailSection && (() => {
        let title = "";
        let icon = "";
        let color = "";
        let dataContent = null;

        if (activeDetailSection === 'revenue') {
          title = isRetailMode ? '💰 Store Revenue SKU Breakdown' : 'Store Revenue SKU Breakdown';
          icon = 'payments';
          color = 'var(--primary)';
          
          const sorted = [...products].sort((a, b) => b.total_revenue - a.total_revenue);
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                    <th style={{ padding: '1rem' }}>SKU ID</th>
                    <th style={{ padding: '1rem' }}>Product Name</th>
                    <th style={{ padding: '1rem' }}>Category</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Avg Price</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Units Sold</th>
                    <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--primary)' }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.slice(0, 15).map((p, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 900, color: 'var(--on-surface-variant)' }}>#{p.product_id}</td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{p.product_name}</td>
                      <td style={{ padding: '0.85rem 1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>₹{p.avg_price.toFixed(2)}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 700 }}>{p.total_units_sold.toLocaleString()}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--primary)' }}>₹{p.total_revenue.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sorted.length > 15 && (
                <p style={{ margin: '1rem', fontSize: '0.75rem', color: 'var(--on-surface-variant)', textAlign: 'center', fontStyle: 'italic' }}>
                  Showing top 15 revenue contributors out of {sorted.length} total SKUs.
                </p>
              )}
            </div>
          );
        } else if (activeDetailSection === 'valuation') {
          title = isRetailMode ? '💰 Shop Inventory Value Breakdown' : 'Inventory Valuation SKU Register';
          icon = 'account_balance_wallet';
          color = 'var(--tertiary)';
          
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                    <th style={{ padding: '1rem' }}>SKU ID</th>
                    <th style={{ padding: '1rem' }}>Product Name</th>
                    <th style={{ padding: '1rem' }}>Category</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Stock Level</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Unit Price</th>
                    <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--tertiary)' }}>Stock Value</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Daily Velocity</th>
                    <th style={{ padding: '1rem', textAlign: 'center' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 15).map((p, idx) => {
                    const verdict = p.stock_level <= 15 ? 'REORDER' : p.stock_level > 100 ? 'LIQUIDATE' : 'HOLD';
                    const statusColor = verdict === 'REORDER' ? 'var(--error)' : verdict === 'LIQUIDATE' ? 'var(--accent)' : 'var(--secondary)';
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 900, color: 'var(--on-surface-variant)' }}>#{p.product_id}</td>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{p.product_name}</td>
                        <td style={{ padding: '0.85rem 1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800 }}>{p.stock_level} units</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>₹{p.avg_price.toFixed(2)}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--tertiary)' }}>₹{(p.stock_level * p.avg_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>{Math.round(p.avg_daily_sales)} units/day</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                          <span style={{ 
                            fontSize: '0.625rem', 
                            fontWeight: 900, 
                            background: `${statusColor}22`, 
                            color: statusColor, 
                            border: `1px solid ${statusColor}44`,
                            padding: '0.2rem 0.5rem', 
                            borderRadius: '4px',
                            textTransform: 'uppercase'
                          }}>{verdict}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {products.length > 15 && (
                <p style={{ margin: '1rem', fontSize: '0.75rem', color: 'var(--on-surface-variant)', textAlign: 'center', fontStyle: 'italic' }}>
                  Showing first 15 products out of {products.length} total active catalog SKUs.
                </p>
              )}
            </div>
          );
        } else if (activeDetailSection === 'units_sold') {
          title = isRetailMode ? '🛍️ Highest Sales Volume Products' : 'Sales Volume Performance Analysis';
          icon = 'shopping_bag';
          color = 'var(--secondary)';
          
          const sorted = [...products].sort((a, b) => b.total_units_sold - a.total_units_sold);
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                    <th style={{ padding: '1rem' }}>SKU ID</th>
                    <th style={{ padding: '1rem' }}>Product Name</th>
                    <th style={{ padding: '1rem' }}>Category</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Daily Velocity</th>
                    <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--secondary)' }}>Units Sold</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Total Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.slice(0, 15).map((p, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 900, color: 'var(--on-surface-variant)' }}>#{p.product_id}</td>
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{p.product_name}</td>
                      <td style={{ padding: '0.85rem 1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>{Math.round(p.avg_daily_sales)} units/day</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--secondary)' }}>{p.total_units_sold.toLocaleString()}</td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>₹{p.total_revenue.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        } else if (activeDetailSection === 'margin') {
          title = isRetailMode ? '📈 Category Profit Margins & Yields' : 'Weighted Gross Profit & Margin Distribution';
          icon = 'percent';
          color = 'var(--accent)';
          
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                    <th style={{ padding: '1rem' }}>Category</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Revenue</th>
                    <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--accent)' }}>Profit Margin %</th>
                    <th style={{ padding: '1rem', textAlign: 'right' }}>Carrying Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat, idx) => {
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{cat.category}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>₹{cat.revenue.toLocaleString()}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--accent)' }}>{cat.average_margin_pct}%</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>₹{(cat.estCarryingCost || 0).toLocaleString()}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        } else if (activeDetailSection === 'stockouts') {
          title = isRetailMode ? '🚨 Critical Shelf Empty Stockouts Audit' : 'Critical Stockout Replenishment Register';
          icon = 'error';
          color = 'var(--error)';
          
          const stockouts = products.filter(p => (p.stockout_risk || 0) > 0).sort((a, b) => (b.stockout_risk || 0) - (a.stockout_risk || 0));
          
          const handleAutoReplenishAll = async () => {
            setIsReplenishing(true);
            try {
              // Replenish ALL stockout SKUs for at least a week of safety stock
              await Promise.all(
                stockouts.map(p => {
                  const targetQty = Math.ceil((p.avg_daily_sales || 0) * 7);
                  return axios.post(`${API_BASE_URL}/realtime/simulate-restock?product_id=${p.product_id}&quantity=${targetQty}`);
                })
              );
              setIsConfirmed(true);
              setTimeout(() => setIsConfirmed(false), 3000);
              if (onRefetch) onRefetch();
            } catch (err) {
              console.error('Replenishment Error:', err);
              alert('Failed to replenish some items.');
            } finally {
              setIsReplenishing(false);
            }
          };

          const handleDownloadPOCSV = () => {
            if (stockouts.length === 0) return;
            let csvContent = "data:text/csv;charset=utf-8,";
            csvContent += "SKU ID,Product Name,Category,Stock Left,Weekly Restock Qty,Unit Price (INR),Est. Total Cost (INR)\n";
            stockouts.forEach(p => {
              const orderQty = Math.ceil((p.avg_daily_sales || 0) * 7);
              const estTotal = orderQty * p.avg_price;
              const escapedName = p.product_name.replace(/"/g, '""');
              csvContent += `"${p.product_id}","${escapedName}","${p.category}","${p.stock_level}","${orderQty}","${p.avg_price.toFixed(2)}","${estTotal.toFixed(2)}"\n`;
            });
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            const today = new Date().toISOString().slice(0, 10);
            link.setAttribute("download", `Weekly_Replenishment_Purchase_Order_${today}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          };
          
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              {stockouts.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--secondary)', fontWeight: 800 }}>
                  🟢 No active stockout leaks detected! All shelves are fully stocked.
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginBottom: '1rem' }}>
                    <button 
                      onClick={handleDownloadPOCSV}
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        color: 'white',
                        padding: '0.5rem 1rem',
                        borderRadius: '0.5rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>file_download</span>
                      Download Purchase Order CSV
                    </button>
                    <button 
                      onClick={handleAutoReplenishAll}
                      disabled={isReplenishing}
                      style={{
                      background: (isReplenishing || isConfirmed) ? 'var(--secondary)' : 'var(--error)',
                      color: 'white',
                      border: 'none',
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      fontWeight: 800,
                      cursor: isReplenishing ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      boxShadow: (isReplenishing || isConfirmed) ? '0 4px 10px rgba(16, 185, 129, 0.3)' : '0 4px 10px rgba(239, 68, 68, 0.3)',
                      transition: 'all 0.3s ease'
                    }}>
                      <span className="material-symbols-outlined" style={isReplenishing ? {animation: 'spin 1s linear infinite'} : {}}>
                        {isReplenishing || isConfirmed ? 'check_circle' : 'shopping_cart'}
                      </span>
                      {isReplenishing ? 'Confirming with Distributor...' : isConfirmed ? 'Order Confirmed for Distributor' : 'Order Now (Weekly Stockout Refill)'}
                    </button>
                  </div>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                    <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                      <th style={{ padding: '1rem' }}>SKU ID</th>
                      <th style={{ padding: '1rem' }}>Product Name</th>
                      <th style={{ padding: '1rem' }}>Category</th>
                      <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--error)' }}>Stock Left</th>
                      <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--error)' }}>Weekly Revenue Leak</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>Weekly Restock Target</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockouts.slice(0, 20).map((p, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 900, color: 'var(--on-surface-variant)' }}>#{p.product_id}</td>
                        <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{p.product_name}</td>
                        <td style={{ padding: '0.85rem 1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--error)' }}>{p.stock_level} units</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--error)' }}>₹{(p.stockout_risk || 0).toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--primary)' }}>+{Math.ceil((p.avg_daily_sales || 0) * 7)} units</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {stockouts.length > 20 && (
                  <p style={{ margin: '1rem', fontSize: '0.75rem', color: 'var(--on-surface-variant)', textAlign: 'center', fontStyle: 'italic' }}>
                    Showing top 20 items causing the highest revenue leaks out of {stockouts.length} total stockout SKUs.
                  </p>
                )}
                </>
              )}
            </div>
          );
        } else if (activeDetailSection === 'capital_leak') {
          title = isRetailMode ? '💸 Rent on Dusty Stock / Overstocked Products' : 'Locked Capital & Carrying Cost Audit (Overstocked SKUs)';
          icon = 'trending_down';
          color = 'var(--accent)';
          
          const overstocks = products.filter(p => (p.holding_cost || 0) > 0).sort((a, b) => (b.holding_cost || 0) - (a.holding_cost || 0));
          
          dataContent = (
            <div style={{ overflowX: 'auto' }}>
              {overstocks.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--secondary)', fontWeight: 800 }}>
                  🟢 No overstocking detected. Shelf space allocation is perfectly balanced.
                </div>
              ) : (
                <>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8125rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'var(--on-surface-variant)' }}>
                      <th style={{ padding: '1rem' }}>SKU ID</th>
                      <th style={{ padding: '1rem' }}>Product Name</th>
                      <th style={{ padding: '1rem' }}>Category</th>
                      <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--accent)' }}>Current Stock</th>
                      <th style={{ padding: '1rem', textAlign: 'right', color: 'var(--accent)' }}>Carrying Cost / mo</th>
                      <th style={{ padding: '1rem', textAlign: 'right' }}>Locked Capital</th>
                      <th style={{ padding: '1rem', textAlign: 'center' }}>Suggested Markdown</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overstocks.slice(0, 30).map((p, idx) => {
                      const isPerishable = p.category.toLowerCase() === 'dairy' || p.category.toLowerCase() === 'bakery';
                      let markdownPct = 15; // Base markdown for slight overstock
                      if (p.holding_cost > 400) markdownPct = 45;      // Severe Overstock
                      else if (p.holding_cost > 300) markdownPct = 35;  // High Overstock
                      else if (p.holding_cost > 150) markdownPct = 25;  // Moderate Overstock
                      
                      if (isPerishable) markdownPct = markdownPct + 25; // Perishables require aggressive clearance but scales dynamically
                      
                      const lockedCash = p.stock_level * p.avg_price;
                      return (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 900, color: 'var(--on-surface-variant)' }}>#{p.product_id}</td>
                          <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: 'white' }}>{p.product_name}</td>
                          <td style={{ padding: '0.85rem 1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--accent)' }}>{p.stock_level} units</td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 900, color: 'var(--accent)' }}>₹{(p.holding_cost || 0).toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800 }}>₹{lockedCash.toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                          <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                            <span style={{ 
                              fontSize: '0.625rem', 
                              fontWeight: 900, 
                              background: isPerishable ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)', 
                              color: isPerishable ? '#ef4444' : '#3b82f6', 
                              border: isPerishable ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(59,130,246,0.3)',
                              padding: '0.2rem 0.5rem', 
                              borderRadius: '4px',
                              textTransform: 'uppercase'
                            }}>{markdownPct}% Discount</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {overstocks.length > 30 && (
                  <p style={{ margin: '1rem', fontSize: '0.75rem', color: 'var(--on-surface-variant)', textAlign: 'center', fontStyle: 'italic' }}>
                    Showing top 30 items causing carrying cost leaks out of {overstocks.length} overstocked SKUs.
                  </p>
                )}
                </>
              )}
            </div>
          );
        }

        return (
          <section className="glass-panel fade-in" style={{
            padding: '2.5rem',
            borderRadius: '2.25rem',
            boxShadow: '0 25px 65px rgba(0,0,0,0.5)',
            border: `2px solid ${color}`,
            background: 'rgba(11, 15, 25, 0.95)',
            marginTop: '2rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '2.5rem',
                  height: '2.5rem',
                  borderRadius: '0.75rem',
                  background: `${color}22`,
                  color: color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>{icon}</span>
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 950, color: 'white', margin: 0, letterSpacing: '-0.02em' }}>
                  {title}
                </h3>
              </div>
              <button
                onClick={() => setActiveDetailSection(null)}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  color: 'white',
                  borderRadius: '0.75rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
              >
                ❌ Close Details
              </button>
            </div>
            {dataContent}
          </section>
        );
      })()}



      {/* Visual Charts Layout */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '2.5rem'
      }}>
        
        {/* Horizontal Category Revenue Breakdown Chart */}
        <div className="glass-panel" style={{
          padding: '2.5rem',
          borderRadius: '2.25rem',
          boxShadow: '0 25px 55px rgba(0,0,0,0.4)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.25rem' }}>
                {isRetailMode ? 'Department Money Share' : 'Category Revenue Breakdown'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0, fontWeight: 500 }}>
                {isRetailMode ? 'How much sales revenue each department is bringing in' : 'Historical volume performance & weighted profit yields'}
              </p>
            </div>
            <span style={{ fontSize: '0.625rem', fontWeight: 900, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--outline)', padding: '0.4rem 0.8rem', borderRadius: '0.5rem', color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>
              {isRetailMode ? 'Live Store Data' : 'Live SQL Mesh'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            {categories.map((cat, i) => {
              const widthPct = Math.max(5, ((cat.average_margin_pct || 0) / maxCategoryMargin) * 100);
              return (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700 }}>
                    <span style={{ color: 'white' }}>{cat.category}</span>
                    <div style={{ display: 'flex', gap: '1.5rem' }}>
                      <span style={{ color: 'var(--on-surface-variant)', fontWeight: 600 }}>
                        {formatNumber(cat.units_sold)} units
                      </span>
                      <span style={{ color: 'var(--secondary)', fontWeight: 800 }}>
                        {cat.average_margin_pct.toFixed(0)}% {isRetailMode ? 'Profit' : 'Margin'}
                      </span>
                      <span style={{ color: 'var(--primary)', fontWeight: 900 }}>
                        {formatCurrency(cat.revenue)}
                      </span>
                    </div>
                  </div>
                  
                  <div style={{
                    width: '100%',
                    height: '10px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.03)',
                    borderRadius: '99px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${widthPct}%`,
                      height: '100%',
                      background: 'linear-gradient(to right, var(--primary), var(--tertiary))',
                      borderRadius: '99px',
                      boxShadow: '0 0 10px var(--primary-glow)',
                      transition: 'width 1s ease-out'
                    }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </section>


      {/* NEW SECTION: Live Store Transaction Stream */}
      <section className="glass-panel" style={{
        padding: '3rem',
        borderRadius: '2.5rem',
        boxShadow: '0 25px 65px rgba(0,0,0,0.5)',
        border: '1px solid rgba(59, 130, 246, 0.15)',
        background: 'rgba(10, 10, 12, 0.7)'
      }}>
        <style>{`
          .tx-row-hover {
            transition: all 0.2s ease-in-out;
          }
          .tx-row-hover:hover {
            background: rgba(255, 255, 255, 0.02) !important;
            transform: translateX(4px);
          }
          .custom-scrollbar::-webkit-scrollbar {
            width: 6px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.01);
            border-radius: 99px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: rgba(255, 255, 255, 0.08);
            border-radius: 99px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: rgba(255, 255, 255, 0.15);
          }
          
          @keyframes slideInDown {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
          .animate-tx-row {
            animation: slideInDown 0.4s ease-out forwards;
          }
        `}</style>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '1.25rem' }}>receipt_long</span>
              <span style={{ fontSize: '0.625rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--secondary)' }}>
                {isRetailMode ? 'Real-Time Register Activity' : 'Live Store Transaction Stream'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 950, color: 'white', margin: 0, letterSpacing: '-0.03em' }}>
              {isRetailMode ? 'Store Ledger & Activity Stream' : 'Live Transaction Ledger'}
            </h3>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 500, marginTop: '0.35rem', margin: 0 }}>
              {isRetailMode 
                ? 'Dynamic stream of sales transactions and stock refills updated live as customers check out.'
                : 'Real-time database checkouts and warehouse restocking events with margin tracking and stock depth gauges.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {/* Search Input */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <span className="material-symbols-outlined" style={{ 
                position: 'absolute', 
                left: '1rem', 
                color: 'var(--on-surface-variant)', 
                fontSize: '1.1rem' 
              }}>search</span>
              <input
                type="text"
                placeholder={isRetailMode ? "Search transactions..." : "Search by SKU, Category, Event..."}
                value={txSearchQuery}
                onChange={(e) => setTxSearchQuery(e.target.value)}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '0.6rem 1rem 0.6rem 2.5rem',
                  fontSize: '0.8125rem',
                  color: 'white',
                  outline: 'none',
                  width: '240px',
                  transition: 'border 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
              />
              {txSearchQuery && (
                <button 
                  onClick={() => setTxSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    background: 'none',
                    border: 'none',
                    color: 'var(--on-surface-variant)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    padding: 0
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>close</span>
                </button>
              )}
            </div>

            {/* Total events counter */}
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              background: 'rgba(255,255,255,0.05)',
              color: 'white',
              padding: '0.6rem 1rem',
              borderRadius: '12px',
              border: '1px solid rgba(255,255,255,0.08)'
            }}>
              Events: {liveTransactions.length}
            </span>

            {/* Status Pulse */}
            <span style={{
              fontSize: '0.625rem',
              fontWeight: 900,
              background: 'rgba(16,185,129,0.1)',
              color: 'var(--secondary)',
              padding: '0.6rem 1.2rem',
              borderRadius: '99px',
              border: '1px solid rgba(16,185,129,0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              animation: 'pulse 2s infinite'
            }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--secondary)' }}></span>
              STREAM ACTIVE
            </span>
          </div>
        </div>

        <div className="custom-scrollbar" style={{ maxHeight: '420px', overflowY: 'auto', paddingRight: '0.5rem' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '1rem' }}>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  🕒 Time
                </th>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  ⚡ Event Type
                </th>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  🍎 Product Name & SKU
                </th>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  🛍️ Quantity
                </th>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  🛒 Current Shelf Stock
                </th>
                <th style={{ padding: '1rem', fontSize: '0.6875rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em', textAlign: 'right' }}>
                  💼 Cash Impact
                </th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const filteredTxs = liveTransactions.filter(tx => {
                  if (!txSearchQuery) return true;
                  const query = txSearchQuery.toLowerCase();
                  return (
                    tx.product_name?.toLowerCase().includes(query) ||
                    tx.product_id?.toString().includes(query) ||
                    tx.category?.toLowerCase().includes(query) ||
                    tx.event?.toLowerCase().includes(query)
                  );
                });

                if (filteredTxs.length === 0) {
                  return (
                    <tr>
                      <td colSpan={6} style={{ padding: '4rem', textAlign: 'center', color: 'var(--on-surface-variant)', fontSize: '0.875rem', fontWeight: 600 }}>
                        No transactions found matching your search.
                      </td>
                    </tr>
                  );
                }

                return filteredTxs.map((tx, idx) => {
                  const isSale = tx.event === 'sale';
                  const prodData = products.find(p => p.product_id === tx.product_id);
                  const category = tx.category || prodData?.category || 'Grocery';
                  
                  // Margin & Financials lookup / calculation
                  const margin = tx.margin !== undefined ? tx.margin : (prodData?.profit_margin_pct || (12 + (tx.product_id % 15)));
                  const finalRev = tx.revenue || (isSale ? (tx.transacted_qty * (prodData?.avg_price || 35.00)) : 0);
                  const unitPrice = prodData ? prodData.avg_price : 45.00;
                  const qtyVolume = isSale ? tx.transacted_qty : tx.added_qty;
                  const restockCost = tx.added_qty ? (tx.added_qty * unitPrice * 0.75) : 0;

                  return (
                    <tr 
                      key={tx.id || idx} 
                      className="tx-row-hover animate-tx-row"
                      style={{ 
                        borderBottom: '1px solid rgba(255,255,255,0.02)',
                        background: isSale ? 'rgba(16, 185, 129, 0.005)' : 'rgba(99, 102, 241, 0.005)'
                      }}
                    >
                      {/* Timestamp */}
                      <td style={{ padding: '1.25rem 1rem', fontSize: '0.8125rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--on-surface-variant)', letterSpacing: '0.02em' }}>
                        {tx.timestamp}
                      </td>

                      {/* Event Pill */}
                      <td style={{ padding: '1.25rem 1rem' }}>
                        <span style={{
                          fontSize: '0.625rem',
                          fontWeight: 900,
                          background: isSale ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                          color: isSale ? 'var(--secondary)' : 'var(--primary)',
                          padding: '0.35rem 0.75rem',
                          borderRadius: '99px',
                          border: isSale ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(99, 102, 241, 0.2)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          <span style={{ 
                            width: '4px', 
                            height: '4px', 
                            borderRadius: '50%', 
                            background: isSale ? 'var(--secondary)' : 'var(--primary)' 
                          }}></span>
                          {isSale ? (isRetailMode ? 'SALE 🛍️' : 'SALE 💰') : (isRetailMode ? 'REFILL 🚚' : 'RESTOCK 📦')}
                        </span>
                      </td>

                      {/* Product SKU and Name */}
                      <td style={{ padding: '1.25rem 1rem', fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{ color: 'var(--primary)', fontSize: '0.75rem', fontFamily: 'monospace' }}>#{tx.product_id}</span>
                            <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.04)', color: 'var(--on-surface-variant)', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                              {category}
                            </span>
                          </div>
                          <span>{tx.product_name || `SKU #${tx.product_id}`}</span>
                        </div>
                      </td>

                      {/* Volume details */}
                      <td style={{ padding: '1.25rem 1rem', fontSize: '0.875rem', fontWeight: 800, color: isSale ? 'white' : 'var(--primary)' }}>
                        {isSale ? `${tx.transacted_qty} units` : `+${tx.added_qty} units`}
                      </td>

                      {/* Stock recovery with progress bar */}
                      <td style={{ padding: '1.25rem 1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <span style={{ fontSize: '0.875rem', fontWeight: 900, color: tx.new_stock <= 15 ? 'var(--error)' : 'white' }}>
                            {tx.new_stock} left
                          </span>
                          <div style={{ width: '50px', height: '4px', background: 'rgba(255,255,255,0.03)', borderRadius: '99px', overflow: 'hidden' }}>
                            <div style={{ 
                              width: `${Math.min(100, (tx.new_stock / 150) * 100)}%`, 
                              height: '100%', 
                              background: tx.new_stock <= 15 ? 'var(--error)' : (isSale ? 'var(--secondary)' : 'var(--primary)'),
                              borderRadius: '99px'
                            }}></div>
                          </div>
                        </div>
                      </td>

                      {/* Cash impact and Margin */}
                      <td style={{ padding: '1.25rem 1rem', textAlign: 'right', fontSize: '0.875rem', fontWeight: 800 }}>
                        {isSale ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.15rem' }}>
                            <span style={{ color: 'var(--secondary)' }}>+{formatCurrency(finalRev)}</span>
                            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 650, letterSpacing: '0.05em' }}>
                              {margin.toFixed(0)}% MARGIN
                            </span>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.15rem' }}>
                            <span style={{ color: 'var(--primary-glow)' }}>-{formatCurrency(restockCost)}</span>
                            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 650, letterSpacing: '0.05em' }}>
                              STOCK COST
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </section>



    </div>
  );
};

export default StoreOverview;
