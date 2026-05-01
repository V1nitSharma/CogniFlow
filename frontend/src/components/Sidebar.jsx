import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, 
  Bot, 
  Package, 
  Banknote, 
  Terminal, 
  Settings,
  Database,
  Search,
  Zap
} from 'lucide-react';
import { useProducts } from '../hooks/useApi';
import AgentStatusBar from './AgentStatusBar';
import CSVUploadModal from './CSVUploadModal';

const navItems = [
  { icon: LayoutDashboard, label: 'Overview' },
  { icon: Bot, label: 'Demand Forecast' },
  { icon: Package, label: 'Inventory' },
  { icon: Banknote, label: 'Recommendations' },
  { icon: Terminal, label: 'Anomalies' },
  { icon: Database, label: 'Upload Data' },
  { icon: Settings, label: 'Settings' },
];

const Sidebar = ({ selectedProductId, onProductChange, statusData }) => {
  const [activeNav, setActiveNav] = useState('Overview');
  const [isCSVModalOpen, setCSVModalOpen] = useState(false);
  const { data: products, isLoading } = useProducts();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = (products || []).filter(p => {
    const nameStr = p.product_name ? String(p.product_name).toLowerCase() : '';
    const idStr = p.product_id ? String(p.product_id).toLowerCase() : '';
    const query = searchQuery.toLowerCase();
    return nameStr.includes(query) || idStr.includes(query);
  });

  return (
    <aside style={{
      width: '240px',
      height: '100vh',
      background: 'var(--background-mid)',
      borderRight: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      padding: '2.5rem 1.25rem',
      position: 'sticky',
      top: 0,
      zIndex: 200,
      boxShadow: '4px 0 24px rgba(15, 23, 42, 0.02)'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '3rem', padding: '0 0.5rem' }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '0.5rem', background: 'var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
          <Zap size={18} fill="currentColor" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>
            CogniFlow
          </h1>
          <span style={{ fontSize: '0.6rem', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>v2.4 Pro</span>
        </div>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {navItems.map((item) => {
          const isActive = activeNav === item.label;
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => {
                if (item.label === 'Upload Data') setCSVModalOpen(true);
                else setActiveNav(item.label);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.8rem 1rem',
                borderRadius: '0.75rem',
                background: isActive ? 'var(--background-light)' : 'transparent',
                color: isActive ? 'var(--accent-purple)' : 'var(--text-secondary)',
                border: isActive ? '1px solid var(--border-subtle)' : '1px solid transparent',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span style={{ fontSize: '0.8125rem', fontWeight: isActive ? 700 : 600 }}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div style={{ marginTop: '2.5rem', flex: 1, overflowY: 'auto', margin: '2.5rem -0.5rem 0', padding: '0 0.5rem' }}>
        <div style={{ padding: '0 0.5rem', marginBottom: '1.5rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search products..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: 'var(--background-light)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '0.75rem',
                padding: '0.6rem 0.6rem 0.6rem 2.5rem',
                color: 'var(--text-primary)',
                fontSize: '0.75rem',
                fontWeight: 600,
                outline: 'none',
                transition: 'all 0.2s',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {isLoading ? (
             <div style={{ color: 'var(--text-secondary)', fontSize: '0.7rem', padding: '1.5rem', textAlign: 'center', fontWeight: 600 }}>Syncing catalog...</div>
          ) : filteredProducts.slice(0, 10).map(p => (
            <button
              key={p.product_id}
              onClick={() => onProductChange(p.product_id)}
              style={{
                padding: '0.6rem 0.75rem',
                borderRadius: '0.6rem',
                background: selectedProductId === p.product_id ? 'rgba(124, 110, 230, 0.05)' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: selectedProductId === p.product_id ? 'var(--accent-purple)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {p.product_name}
              </div>
              <div style={{ fontSize: '0.625rem', color: 'var(--text-secondary)', fontWeight: 500 }}>ID: {p.product_id}</div>
            </button>
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem', marginTop: '1rem' }}>
        <AgentStatusBar statusData={statusData} />
      </div>

      <CSVUploadModal isOpen={isCSVModalOpen} onClose={() => setCSVModalOpen(false)} />
    </aside>
  );
};

export default Sidebar;
