import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Zap, CheckCircle, RefreshCw } from 'lucide-react';

const PipelineRunner = ({ productId }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState(false);
  const queryClient = useQueryClient();

  const steps = [
    { label: 'Scout Data Source Check', duration: '0.2s' },
    { label: 'Demand Forecast Modeling', duration: '0.4s' },
    { label: 'Inventory Replenishment', duration: '0.3s' },
    { label: 'Cross-Sell Bundling', duration: '0.3s' },
    { label: 'Anomaly Defense Scan', duration: '0.2s' }
  ];

  const mutation = useMutation({
    mutationFn: async (id) => {
      const res = await fetch(`http://localhost:8001/api/pipeline/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': 'cogniflow_dev_secret_key'
        },
        body: JSON.stringify({ product_id: String(id) })
      });
      if (!res.ok) throw new Error('Pipeline failed');
      return res.json();
    },
    onSuccess: (data) => {
      setCompleted(true);
      queryClient.invalidateQueries();
      setTimeout(() => {
        setIsRunning(false);
        setCompleted(false);
        setStep(0);
      }, 5000);
    },
    onError: () => {
      setIsRunning(false);
      setStep(0);
    }
  });

  const handleRun = () => {
    if (!productId || isRunning) return;
    setIsRunning(true);
    setCompleted(false);
    setStep(0);
    mutation.mutate(productId);

    // Simulated progress bar visual increments
    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep += 1;
      setStep(currentStep);
      if (currentStep >= steps.length) {
        clearInterval(interval);
      }
    }, 600);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '1.5rem',
      right: '1.5rem',
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      padding: '1.25rem',
      boxShadow: 'var(--card-shadow)',
      width: '320px',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      zIndex: 100,
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            <h4 style={{ fontSize: '0.825rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Run Optimization Engine
            </h4>
            {productId ? (
              <p style={{ fontSize: '0.675rem', color: 'var(--text-secondary)', margin: 0 }}>
                Product SKU: <strong style={{ color: 'var(--accent-purple)' }}>{productId}</strong>
              </p>
            ) : (
              <p style={{ fontSize: '0.625rem', color: 'var(--accent-amber)', margin: 0, fontWeight: 600 }}>
                Select a product to optimize
              </p>
            )}
          </div>

        <button
          onClick={handleRun}
          disabled={isRunning || !productId}
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: isRunning ? 'var(--bg-surface)' : 'var(--accent-purple)',
            color: isRunning ? 'var(--text-secondary)' : '#000',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: productId ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s'
          }}
        >
          {isRunning ? <RefreshCw size={16} className="spin" /> : <Zap size={16} fill="currentColor" />}
        </button>
      </div>

      {isRunning && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.25rem' }}>
          {steps.map((s, idx) => {
            const isDone = idx < step;
            const isCurrent = idx === step;
            return (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.675rem' }}>
                <span style={{ color: isDone ? 'var(--accent-teal)' : isCurrent ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: isCurrent ? 700 : 500 }}>
                  {isDone ? '✔️' : isCurrent ? '🔄' : '▫️'} {s.label}
                </span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: '0.625rem' }}>{s.duration}</span>
              </div>
            );
          })}
        </div>
      )}

      {completed && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(29, 184, 135, 0.1)', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid rgba(29, 184, 135, 0.2)', fontSize: '0.7rem', color: 'var(--accent-teal)', fontWeight: 600 }}>
          <CheckCircle size={16} /> All optimization steps completed successfully.
        </div>
      )}

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default PipelineRunner;
