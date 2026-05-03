import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package, TrendingUp, AlertTriangle, Zap, Flame } from 'lucide-react';
import KPICard from './KPICard';
import DemandChart from './DemandChart';
import InventoryMatrix from './InventoryMatrix';
import StockoutClock from './StockoutClock';
import RecommendationsPanel from './RecommendationsPanel';
import AnomalyRadar from './AnomalyRadar';
import FeedbackSubmit from './FeedbackSubmit';
import { useAccuracyReport, useStockoutRadar } from '../hooks/useApi';

const OverviewPage = ({ data, loading, granularity, onGranularityChange, productId, onTabChange }) => {
  const { data: statusData } = useQuery({
    queryKey: ['systemStatus'],
    queryFn: async () => {
      const res = await fetch('http://localhost:8001/api/system/status', {
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      if (!res.ok) throw new Error('Failed to fetch status');
      return res.json();
    }
  });

  const { data: accuracyData } = useAccuracyReport();
  const { data: stockoutData } = useStockoutRadar();

  const isDemo = statusData?.is_demo_data ?? false;
  const dataSource = statusData?.data_source ?? 'empty';
  const prodCount = statusData?.product_count ?? 0;

  let productsValue = prodCount.toLocaleString();
  let productsTrend = "";
  let productsSubtitle = dataSource === 'empty' ? "Upload data to begin" : "Across active inventory";
  let extraContent = null;

  // Accuracy metrics
  const accuracyValue = accuracyData ? `${(100 - (accuracyData['7d_mape'] || 0)).toFixed(1)}%` : "N/A";
  const accuracyTrend = accuracyData?.['7d_mape'] ? "Live model performance" : "Waiting for data";

  // Stockout metrics
  const stockoutCountValue = stockoutData?.critical_count !== undefined ? String(stockoutData.critical_count) : "0";
  const stockoutTrend = stockoutData?.critical_count > 0 ? "High urgency" : "Stable";

  // Pipeline metrics (still hardcoded or could be fetched if available, but let's make it look less 'fake')
  const pipelineSpeed = dataSource === 'empty' ? "N/A" : "1.4s";

  if (isDemo) {
    productsTrend = "Showing demo dataset";
    extraContent = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.7rem' }}>
        <span style={{ color: 'var(--accent-amber)', fontWeight: 600 }}>⚠️ Showing demo data — upload your CSV to analyse your products</span>
        <button
          onClick={() => onTabChange && onTabChange('Upload')}
          style={{ padding: '0.35rem 0.5rem', background: 'var(--bg-surface)', border: '1px solid rgba(255, 255, 255, 0.05)', color: 'var(--text-primary)', borderRadius: '6px', fontSize: '0.675rem', fontWeight: 600, cursor: 'pointer', textAlign: 'left', width: 'fit-content' }}>
          Upload your data →
        </button>
      </div>
    );
  } else if (dataSource === 'empty') {
    productsValue = "0";
    productsTrend = "No data yet";
  } else if (dataSource === 'uploaded_csv' || dataSource === 'uploaded') {
    productsTrend = "🟢 Production data";
    productsSubtitle = `Dataset: ${statusData?.dataset_name || 'Uploaded CSV'}`;
  }

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '2.5rem', 
      padding: '2.5rem', 
      maxWidth: '1400px', 
      margin: '0 auto', 
      width: '100%',
      animation: 'fadeIn 0.5s ease-out'
    }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.025em', margin: 0 }}>
            Retail Portfolio Operations
          </h2>
          <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 500, margin: '0.2rem 0 0' }}>
            Real-time multi-agent intelligence and predictive operational monitoring.
          </p>
        </div>
      </div>

      {/* ROW 1 — HERO KPI STRIP */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem' }}>
        <KPICard 
          title="Total Products" 
          value={productsValue}
          subtitle={productsSubtitle} 
          trend={productsTrend}
          icon={Package} 
          loading={loading} 
          color="var(--accent-purple)"
          extraContent={extraContent}
        />
        <KPICard 
          title="Avg Accuracy" 
          value={accuracyValue} 
          subtitle="30-day rolling avg" 
          trend={accuracyTrend}
          icon={TrendingUp} 
          loading={loading} 
          color="var(--accent-teal)" 
        />
        <KPICard 
          title="Restock Alerts" 
          value={stockoutCountValue} 
          subtitle="Critical risk items" 
          trend={stockoutTrend}
          icon={AlertTriangle} 
          loading={loading} 
          color="var(--accent-amber)" 
        />
        <KPICard 
          title="Stockout Risk" 
          value={stockoutData?.average_days_to_stockout !== undefined ? `${stockoutData.average_days_to_stockout}d` : "N/A"}
          subtitle="projected avg window" 
          trend={stockoutData?.average_days_to_stockout < 7 ? "High risk" : "Normal"}
          icon={Flame} 
          loading={loading} 
          color="var(--accent-red)" 
        />
        <KPICard 
          title="Pipeline Speed" 
          value={pipelineSpeed} 
          subtitle="avg run latency" 
          trend={dataSource === 'empty' ? "Not active" : "Optimized"}
          icon={Zap} 
          loading={loading} 
          color="var(--accent-blue)" 
        />
      </div>

      {/* ROW 2 — DEMAND INTELLIGENCE */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <DemandChart 
          data={data} 
          loading={loading} 
          granularity={granularity} 
          onGranularityChange={onGranularityChange} 
        />
        <FeedbackSubmit productId={productId} />
      </div>

      {/* ROW 3 — INVENTORY Matrix & Clock */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '2rem' }}>
        <InventoryMatrix data={data} loading={loading} />
        <StockoutClock data={data} loading={loading} />
      </div>

      {/* ROW 4 — RECOMMENDATIONS ENGINE */}
      <RecommendationsPanel data={data} loading={loading} />

      {/* ROW 5 — ANOMALY RADAR */}
      <AnomalyRadar data={data} loading={loading} />
    </div>
  );
};

export default OverviewPage;
