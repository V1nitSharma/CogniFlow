import React, { useState } from 'react';
import { useProducts } from '../hooks/useApi';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const navItems = [
  { icon: 'insights', label: 'Intelligence' },
  { icon: 'smart_toy', label: 'Agents' },
  { icon: 'terminal', label: 'Reports' },
  { icon: 'admin_panel_settings', label: 'Manager' },
  { icon: 'query_stats', label: 'Business Analyst' },
];

const Sidebar = ({ selectedProductId, onProductChange, activePage, onPageChange, user, onLogout }) => {
  const { products, loading } = useProducts();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = products.filter(p => {
    const nameStr = p.product_name ? String(p.product_name).toLowerCase() : '';
    const idStr = p.product_id ? String(p.product_id).toLowerCase() : '';
    const query = searchQuery.toLowerCase();
    return nameStr.includes(query) || idStr.includes(query);
  });

  return (
    <aside style={{
      width: '18rem',
      position: 'fixed',
      left: 0,
      top: 0,
      height: '100vh',
      background: 'var(--surface)',
      borderRight: '1px solid var(--outline)',
      display: 'flex',
      flexDirection: 'column',
      padding: '2rem 1.25rem',
      zIndex: 40,
    }}>
      {/* Logo */}
      <div style={{
        fontSize: '1.25rem',
        fontWeight: 900,
        color: 'white',
        marginBottom: '2.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        letterSpacing: '-0.02em',
      }}>
        <div style={{ 
          width: '32px', 
          height: '32px', 
          background: 'linear-gradient(135deg, var(--primary), var(--tertiary))',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px var(--primary-glow)'
        }}>
          <span className="material-symbols-outlined" style={{ color: 'white', fontSize: '1.25rem' }}>webhook</span>
        </div>
        Cogni<span style={{ color: 'var(--primary)' }}>Flow</span>
      </div>

      {/* Nav */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {selectedProductId && (
          <a
            href="#"
            onClick={(e) => { 
              e.preventDefault(); 
              onProductChange && onProductChange(''); 
              onPageChange && onPageChange('Intelligence'); 
            }}
            style={{
              background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.25) 100%)',
              border: '1px solid var(--primary)',
              color: 'white',
              borderRadius: '0.75rem',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              textDecoration: 'none',
              marginBottom: '1rem',
              boxShadow: '0 4px 12px rgba(59,130,246,0.15)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(59,130,246,0.25)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(59,130,246,0.15)';
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '1.25rem', color: 'var(--primary)' }}>storefront</span>
            <span style={{ fontWeight: 800, fontSize: '0.8125rem' }}>🏪 Live Store Dashboard</span>
          </a>
        )}
        <div style={{ padding: '0 0.75rem', fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>
          Intelligence Hub
        </div>
        {navItems.map((item) => {
          const isActive = activePage === item.label;
          return (
            <a
              key={item.label}
              href="#"
              onClick={(e) => { e.preventDefault(); onPageChange && onPageChange(item.label); }}
              style={{
                background: isActive ? 'var(--primary-glow)' : 'transparent',
                color: isActive ? 'white' : 'var(--on-surface-variant)',
                borderRadius: '0.75rem',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                textDecoration: 'none',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.color = 'white';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = 'var(--on-surface-variant)';
                }
              }}
            >
              <span
                className="material-symbols-outlined"
                style={{ 
                  fontSize: '1.25rem',
                  color: isActive ? 'var(--primary)' : 'inherit'
                }}
              >
                {item.icon}
              </span>
              <span style={{ fontWeight: isActive ? 700 : 500, fontSize: '0.8125rem' }}>
                {item.label}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Product Catalog */}
      <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <div style={{ padding: '0 0.75rem', fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1rem' }}>
          Product Catalog
        </div>
        
        {/* Search */}
        <div style={{ padding: '0 0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ position: 'relative', marginBottom: '0.75rem' }}>
            <span className="material-symbols-outlined" style={{
              position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)',
              color: 'var(--on-surface-variant)', fontSize: '1.125rem', pointerEvents: 'none'
            }}>search</span>
            <input 
              type="text" 
              placeholder="Search catalog..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--outline)',
                borderRadius: '0.75rem',
                padding: '0.625rem 0.625rem 0.625rem 2.5rem',
                color: 'white',
                fontSize: '0.8125rem',
                outline: 'none',
                transition: 'all 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--outline)'}
            />
          </div>
          
          <button 
            onClick={async () => {
              const btn = document.getElementById('sync-btn');
              const originalContent = btn.innerHTML;
              btn.innerText = 'Syncing...';
              try {
                await fetch(`${API_BASE_URL}/ingest/sync`, { method: 'POST' });
                btn.innerText = 'Complete';
                setTimeout(() => btn.innerHTML = originalContent, 2000);
              } catch (e) {
                btn.innerText = 'Error';
                setTimeout(() => btn.innerHTML = originalContent, 2000);
              }
            }}
            id="sync-btn"
            style={{
              width: '100%',
              background: 'var(--primary-glow)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              color: 'var(--primary)',
              borderRadius: '0.75rem',
              padding: '0.625rem',
              fontSize: '0.625rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s'
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '1rem' }}>sync</span>
            Sync Intelligence
          </button>
        </div>

        {/* Product List */}
        <div style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '0.125rem', 
          padding: '0 0.375rem',
          scrollbarWidth: 'none'
        }}>
          {loading ? (
            <div style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', padding: '1rem', textAlign: 'center' }}>Loading...</div>
          ) : filteredProducts.length === 0 ? (
            <div style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', padding: '1rem', textAlign: 'center' }}>No results</div>
          ) : (
            filteredProducts.map(p => {
              const isSelected = selectedProductId === p.product_id;
              return (
                <div 
                  key={p.product_id}
                  onClick={() => {
                    onProductChange && onProductChange(p.product_id);
                    onPageChange && onPageChange('Intelligence');
                    setSearchQuery('');
                  }}
                  style={{
                    padding: '0.75rem 1rem',
                    borderRadius: '0.625rem',
                    background: isSelected ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    border: isSelected ? '1px solid var(--outline)' : '1px solid transparent'
                  }}
                  onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
                  onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent' }}
                >
                  <div style={{ 
                    width: '6px', 
                    height: '6px', 
                    borderRadius: '50%', 
                    background: isSelected ? 'var(--primary)' : 'var(--outline)',
                    boxShadow: isSelected ? '0 0 8px var(--primary)' : 'none'
                  }}></div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ 
                      fontSize: '0.8125rem', 
                      fontWeight: isSelected ? 700 : 500, 
                      color: isSelected ? 'white' : '#a1a1aa', 
                      whiteSpace: 'nowrap', 
                      overflow: 'hidden', 
                      textOverflow: 'ellipsis' 
                    }}>
                      <span style={{ color: 'var(--primary)', fontWeight: 800, marginRight: '0.5rem' }}>#{p.product_id}</span>
                      {p.product_name}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Profile */}
      <div style={{ marginTop: 'auto', paddingTop: '1.5rem', borderTop: '1px solid var(--outline)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 0.5rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--surface-variant)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {user && user.picture ? (
              <img src={user.picture} alt="profile" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <span className="material-symbols-outlined" style={{ fontSize: '1.25rem', color: 'var(--on-surface-variant)' }}>account_circle</span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'white', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user ? user.name : 'System Admin'}
            </div>
            <div style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user ? user.email : 'ENTERPRISE'}
            </div>
          </div>
          <span 
            className="material-symbols-outlined" 
            style={{ fontSize: '1.25rem', color: 'var(--on-surface-variant)', cursor: 'pointer', transition: 'color 0.2s' }}
            title="Sign Out"
            onClick={() => {
              if (onLogout) onLogout();
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--error)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--on-surface-variant)'}
          >
            logout
          </span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
