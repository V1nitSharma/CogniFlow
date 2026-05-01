import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, CheckCircle, Loader2 } from 'lucide-react';

const steps = [
  { id: 'scout', label: 'Scout Agent' },
  { id: 'demand', label: 'Demand Forecaster' },
  { id: 'inventory', label: 'Inventory Optimizer' },
  { id: 'recommend', label: 'Recommendation GNN' },
  { id: 'anomaly', label: 'Anomaly Detector' }
];

const PipelineRunner = ({ onTrigger }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  const startPipeline = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStep(0);
    
    // Trigger actual API call
    if (onTrigger) onTrigger();

    // Simulate sequential visual steps
    for (let i = 0; i < steps.length; i++) {
      setCurrentStep(i);
      await new Promise(r => setTimeout(r, 1200));
    }
    
    setTimeout(() => {
      setIsRunning(false);
      setCurrentStep(-1);
    }, 2000);
  };

  return (
    <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1rem' }}>
      <AnimatePresence>
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            style={{
              background: 'var(--background-mid)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '280px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            }}
          >
            <h4 style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Zap size={16} fill="var(--accent-purple)" color="var(--accent-purple)" />
              Running Intelligence Pipeline
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {steps.map((step, i) => {
                const isCompleted = i < currentStep;
                const isActive = i === currentStep;
                
                return (
                  <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', opacity: isCompleted || isActive ? 1 : 0.3 }}>
                    <div style={{ position: 'relative' }}>
                      {isCompleted ? (
                        <CheckCircle size={18} color="var(--accent-teal)" />
                      ) : isActive ? (
                        <Loader2 size={18} className="animate-spin" color="var(--accent-purple)" />
                      ) : (
                        <div style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--text-secondary)' }} />
                      )}
                      {i < steps.length - 1 && (
                        <div style={{ position: 'absolute', top: 18, left: 8.5, width: 1, height: 16, background: isCompleted ? 'var(--accent-teal)' : 'var(--border-subtle)' }} />
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{step.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={startPipeline}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{
          width: '3.5rem',
          height: '3.5rem',
          background: 'var(--accent-purple)',
          color: '#000',
          borderRadius: '50%',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 32px rgba(124, 110, 230, 0.4)',
        }}
      >
        <Zap size={24} fill="currentColor" />
      </motion.button>
    </div>
  );
};

export default PipelineRunner;
