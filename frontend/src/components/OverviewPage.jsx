import React from 'react';
import { Package, TrendingUp, AlertTriangle, Zap } from 'lucide-react';
import KPICard from './KPICard';
import DemandChart from './DemandChart';
import SKUUrgencyChart from './SKUUrgencyChart';
import RecommendationsTable from './RecommendationsTable';

const OverviewPage = ({ data, loading, granularity, onGranularityChange }) => {
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '2.5rem', 
      padding: '2.5rem', 
      maxWidth: '1600px', 
      margin: '0 auto', 
      width: '100%',
      animation: 'fadeIn 0.5s ease-out'
    }}>
      {/* Header Signal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: '0.25rem' }}>
            Operations Pulse
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Real-time monitoring of SKU performance and market demand.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['24h', '7d', '30d'].map(t => (
            <button key={t} style={{ 
              padding: '0.4rem 0.8rem', 
              borderRadius: '0.5rem', 
              background: t === '24h' ? 'var(--accent-purple)' : 'var(--background-mid)', 
              color: t === '24h' ? '#fff' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.7rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}>{t}</button>
          ))}
        </div>
      </div>

      {/* Top Row: KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
        <KPICard 
          title="Active Products" 
          value="49,688" 
          icon={Package} 
          loading={loading} 
          color="var(--accent-purple)" 
        />
        <KPICard 
          title="Predictive MAPE" 
          value="94.2%" 
          icon={TrendingUp} 
          loading={loading} 
          color="var(--accent-teal)" 
        />
        <KPICard 
          title="Urgent Restocks" 
          value="12" 
          icon={AlertTriangle} 
          loading={loading} 
          color="var(--warning-amber)" 
        />
        <KPICard 
          title="Inference Latency" 
          value="1.4s" 
          icon={Zap} 
          loading={loading} 
          color="var(--accent-purple)" 
        />
      </div>

      {/* Middle Row: Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: '2rem' }}>
        <div style={{ background: 'var(--background-mid)', borderRadius: '1.5rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
          <DemandChart 
            data={data} 
            loading={loading} 
            granularity={granularity} 
            onGranularityChange={onGranularityChange} 
          />
        </div>
        <div style={{ background: 'var(--background-mid)', borderRadius: '1.5rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
          <SKUUrgencyChart 
            data={data} 
            loading={loading} 
          />
        </div>
      </div>

      {/* Bottom Row: Table */}
      <div style={{ background: 'var(--background-mid)', borderRadius: '1.5rem', border: '1px solid var(--border-subtle)', boxShadow: 'var(--card-shadow)', padding: '0.5rem' }}>
        <RecommendationsTable 
          data={data} 
          loading={loading} 
        />
      </div>
    </div>
  );
};

export default OverviewPage;
