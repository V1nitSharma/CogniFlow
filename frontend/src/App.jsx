import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Sidebar from './components/Sidebar';
import OverviewPage from './components/OverviewPage';
import UploadPage from './components/UploadPage';
import AccuracyReportPage from './components/AccuracyReportPage';
import ExplainabilityPanel from './components/ExplainabilityPanel';
import PipelineRunner from './components/PipelineRunner';
import ErrorBoundary from './components/ErrorBoundary';
import { usePipeline } from './hooks/useApi';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const DashboardContent = () => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [selectedProductId, setSelectedProductId] = useState('1001');
  const [granularity, setGranularity] = useState('daily');
  const [isExplainOpen, setIsExplainOpen] = useState(true);

  const { data: pipelineData, isLoading } = usePipeline(selectedProductId, granularity);

  const handleProductChange = (newId) => {
    setSelectedProductId(String(newId));
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: 'var(--bg-deep)',
      color: 'var(--text-primary)',
      fontFamily: "'Inter', sans-serif"
    }}>
      {/* 1. SIDEBAR COLUMN */}
      <Sidebar
        selectedProductId={selectedProductId}
        onProductChange={handleProductChange}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* 2. CENTER CONTENT COLUMN */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top Header */}
        <header style={{
          height: '65px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 2.5rem',
          background: 'var(--bg-mid)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Intelligence Terminal</span>
            <span style={{ color: 'rgba(255, 255, 255, 0.1)' }}>/</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-purple)' }}>{activeTab} Console</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.4rem 0.85rem', background: 'var(--bg-surface)', borderRadius: '2rem', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-teal)', boxShadow: '0 0 8px var(--accent-teal)' }} />
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Connected</span>
            </div>

            <button
              onClick={() => setIsExplainOpen(!isExplainOpen)}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                background: isExplainOpen ? 'var(--text-primary)' : 'var(--bg-surface)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                color: isExplainOpen ? 'var(--bg-mid)' : 'var(--text-primary)',
                fontSize: '0.7rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {isExplainOpen ? 'Close Insights' : 'Explain Decisions'}
            </button>
          </div>
        </header>

        {/* Tab switching content */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {activeTab === 'Overview' && (
            <OverviewPage
              data={pipelineData}
              loading={isLoading}
              granularity={granularity}
              onGranularityChange={setGranularity}
              productId={selectedProductId}
              onTabChange={setActiveTab}
            />
          )}

          {activeTab === 'Upload' && <UploadPage onTabChange={setActiveTab} />}

          {activeTab === 'Accuracy' && <AccuracyReportPage />}
        </div>

        <PipelineRunner productId={selectedProductId} />
      </main>

      {/* 3. RIGHT COLLAPSIBLE PANEL */}
      <ExplainabilityPanel isOpen={isExplainOpen} data={pipelineData} loading={isLoading} />
    </div>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <DashboardContent />
      </ErrorBoundary>
    </QueryClientProvider>
  );
};

export default App;
