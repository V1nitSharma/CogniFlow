import React, { useState } from 'react';
import { 
  Search, 
  Zap, 
  LayoutDashboard, 
  Bot, 
  Package, 
  Compass, 
  AlertTriangle, 
  Database,
  BarChart2 
} from 'lucide-react';
import { useProducts } from '../hooks/useApi';
import AgentNerveCenter from './AgentNerveCenter';

const Sidebar = ({ selectedProductId, onProductChange, activeTab, onTabChange }) => {
  const { data: products, isLoading } = useProducts();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = (products || []).filter(p => {
    const nameStr = p.product_name ? String(p.product_name).toLowerCase() : '';
    const idStr = p.product_id ? String(p.product_id).toLowerCase() : '';
    const query = searchQuery.toLowerCase();
    return nameStr.includes(query) || idStr.includes(query);
  });

  const navItems = [
    { icon: LayoutDashboard, label: 'Overview', id: 'Overview' },
    { icon: Bot, label: 'Demand Forecast', id: 'Overview' },
    { icon: Package, label: 'Inventory Health', id: 'Overview' },
    { icon: Compass, label: 'Recommendations', id: 'Overview' },
    { icon: AlertTriangle, label: 'Anomaly Radar', id: 'Overview' },
    { icon: Database, label: 'Upload Data', id: 'Upload' },
    { icon: BarChart2, label: 'Accuracy Report', id: 'Accuracy' },
  ];

  return (
    <aside style={{
      width: '260px',
      height: '100vh',
      background: 'var(--bg-mid)',
      borderRight: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      padding: '1.5rem 1rem',
      position: 'sticky',
      top: 0,
      zIndex: 200,
      gap: '1.5rem'
    }}>
      {/* Brand Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0 0.5rem' }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
          <Zap size={16} fill="currentColor" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1, margin: 0 }}>
            CogniFlow
          </h1>
          <span style={{ fontSize: '0.625rem', color: 'var(--accent-purple)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>v2.0 Enterprise</span>
        </div>
      </div>

      {/* Product search */}
      <div style={{ padding: '0 0.25rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Quick SKU search..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'var(--bg-surface)',
              border: '1px solid rgba(255, 255, 255, 0.03)',
              borderRadius: '10px',
              padding: '0.6rem 0.6rem 0.6rem 2.25rem',
              color: 'var(--text-primary)',
              fontSize: '0.75rem',
              fontWeight: 600,
              outline: 'none',
              transition: 'all 0.2s',
            }}
          />
        </div>

        {/* Dropdown for products */}
        {searchQuery && (
          <div style={{
            background: 'var(--bg-surface)',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: '8px',
            marginTop: '0.35rem',
            maxHeight: '140px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {filteredProducts.slice(0, 5).map(p => (
              <button
                key={p.product_id}
                onClick={() => {
                  onProductChange(p.product_id);
                  setSearchQuery('');
                }}
                style={{
                  padding: '0.45rem 0.65rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                  color: selectedProductId === p.product_id ? 'var(--accent-purple)' : 'var(--text-secondary)',
                  fontSize: '0.675rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {p.product_name || `ID: ${p.product_id}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Navigation Pills */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => onTabChange(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                background: isActive ? 'var(--bg-surface)' : 'transparent',
                color: isActive ? 'var(--accent-purple)' : 'var(--text-secondary)',
                border: '1px solid transparent',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <Icon size={16} strokeWidth={isActive ? 2.5 : 2} />
              <span style={{ fontSize: '0.75rem', fontWeight: isActive ? 700 : 600 }}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Agent Nerve Center & mini Widget */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <AgentNerveCenter />
      </div>
    </aside>
  );
};

export default Sidebar;
