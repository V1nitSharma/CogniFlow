import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { usePipeline, useTriggerPipeline } from './hooks/useApi';
import { useAgentStatus } from './hooks/useAgentStatus';
import Sidebar from './components/Sidebar';
import OverviewPage from './components/OverviewPage';
import ExplainabilityPanel from './components/ExplainabilityPanel';
import PipelineRunner from './components/PipelineRunner';
import ErrorBoundary from './components/ErrorBoundary';
import { Zap } from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const DashboardContent = () => {
  const [selectedProductId, setSelectedProductId] = useState('502');
  const [granularity, setGranularity] = useState('daily');
  const [isExplainOpen, setIsExplainOpen] = useState(true);
  const [showToast, setShowToast] = useState(false);

  const { data: pipelineData, isLoading } = usePipeline(selectedProductId, granularity);
  const { agents: agentStatuses } = useAgentStatus();
  const triggerPipeline = useTriggerPipeline();

  const handlePipelineSuccess = () => {
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  return (
    <div style={{ 
      display: 'flex', 
      minHeight: '100vh', 
      background: 'var(--background-deep)',
      color: 'var(--text-primary)',
      fontFamily: "'Inter', sans-serif"
    }}>
      <Sidebar 
        selectedProductId={selectedProductId} 
        onProductChange={setSelectedProductId}
        statusData={agentStatuses}
      />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ 
          height: '70px', 
          borderBottom: '1px solid var(--border-subtle)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          padding: '0 2.5rem',
          background: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(10px)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Workspace</span>
            <span style={{ color: 'var(--border-subtle)' }}>/</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>Retail Intelligence Console</span>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', background: 'var(--background-light)', borderRadius: '2rem', border: '1px solid var(--border-subtle)' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-teal)', boxShadow: '0 0 8px var(--accent-teal)' }} />
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>System Live</span>
            </div>
            
            <button 
              onClick={() => setIsExplainOpen(!isExplainOpen)}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '0.75rem',
                background: isExplainOpen ? 'var(--text-primary)' : 'var(--background-mid)',
                border: '1px solid var(--border-subtle)',
                color: isExplainOpen ? 'var(--background-mid)' : 'var(--text-primary)',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: isExplainOpen ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none'
              }}
            >
              {isExplainOpen ? 'Close Insights' : 'Open Insights'}
            </button>
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <OverviewPage 
            data={pipelineData} 
            loading={isLoading} 
            granularity={granularity}
            onGranularityChange={setGranularity}
          />
        </div>

        <PipelineRunner onTrigger={() => {
          triggerPipeline.mutate(selectedProductId, {
            onSuccess: handlePipelineSuccess
          });
        }} />

        <AnimatePresence>
          {showToast && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              style={{
                position: 'fixed',
                bottom: '2.5rem',
                left: '2.5rem',
                background: 'var(--text-primary)',
                color: 'var(--background-mid)',
                padding: '1rem 1.5rem',
                borderRadius: '1rem',
                fontWeight: 700,
                fontSize: '0.875rem',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '24px', 
                height: '24px', 
                borderRadius: '50%', 
                background: 'var(--accent-teal)',
                color: '#fff'
              }}>
                <Zap size={14} fill="currentColor" />
              </div>
              Intelligence Sync Success
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <ExplainabilityPanel isOpen={isExplainOpen} data={pipelineData} />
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
