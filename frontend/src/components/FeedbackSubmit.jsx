import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

const FeedbackSubmit = ({ productId, forecastDate }) => {
  const [actualQty, setActualQty] = useState('');
  const [msg, setMsg] = useState(null);
  const [msgType, setMsgType] = useState('success');
  const queryClient = useQueryClient();

  const defaultDate = forecastDate || new Date().toISOString().split('T')[0];

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const res = await fetch('http://localhost:8001/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': 'cogniflow_dev_secret_key'
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to submit feedback');
      return res.json();
    },
    onSuccess: () => {
      setMsg('Recorded. Model will self-adjust on next run.');
      setMsgType('success');
      setActualQty('');
      queryClient.invalidateQueries({ queryKey: ['accuracyReport'] });
    },
    onError: () => {
      setMsg('Could not save — try again');
      setMsgType('error');
    }
  });

  useEffect(() => {
    if (msg) {
      const timer = setTimeout(() => setMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [msg]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!actualQty || !productId) return;
    mutation.mutate({
      product_id: String(productId),
      forecast_date: defaultDate,
      actual_qty: parseFloat(actualQty)
    });
  };

  return (
    <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <h4 style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Human-in-the-Loop Evaluation</h4>
      <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: 0 }}>Correct forecast errors by entering real realized demand.</p>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '1rem', marginTop: '0.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <label style={{ fontSize: '0.675rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Realized qty sold</label>
          <input
            type="number"
            min="0"
            step="any"
            value={actualQty}
            onChange={(e) => setActualQty(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              background: 'var(--bg-mid)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              color: 'var(--text-primary)',
              fontSize: '0.8125rem',
              width: '140px',
              outline: 'none'
            }}
            placeholder="Units sold"
          />
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          style={{
            padding: '0.6rem 1.25rem',
            background: 'var(--accent-purple)',
            color: '#000',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s',
            opacity: mutation.isPending ? 0.6 : 1
          }}
        >
          {mutation.isPending ? 'Submitting...' : 'Record actual'}
        </button>
      </form>

      {msg && (
        <div style={{
          marginTop: '0.25rem',
          fontSize: '0.75rem',
          fontWeight: 600,
          color: msgType === 'success' ? 'var(--accent-teal)' : 'var(--accent-red)'
        }}>
          {msg}
        </div>
      )}
    </div>
  );
};

export default FeedbackSubmit;
