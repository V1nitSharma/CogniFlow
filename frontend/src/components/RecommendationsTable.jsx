import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, BarChart2 } from 'lucide-react';
import SkeletonLoader from './SkeletonLoader';

const RecommendationsTable = ({ data, loading }) => {
  const [expandedRow, setExpandedRow] = useState(null);
  const recs = data?.insights?.recommendations || [
    { id: 1, name: 'Avocados 3pk', category: 'Produce', crossSell: 'Corn Chips, Salsa', confidence: 0.94, shap: { price: 42, inventory: 28, trend: 15 } },
    { id: 2, name: 'Whole Milk 1L', category: 'Dairy', crossSell: 'Cereal, Oatmeal', confidence: 0.88, shap: { price: 35, inventory: 20, trend: 10 } },
    { id: 3, name: 'Organic Bananas', category: 'Produce', crossSell: 'Peanut Butter', confidence: 0.82, shap: { price: 30, inventory: 15, trend: 8 } },
    { id: 4, name: 'Chicken Breast', category: 'Meat', crossSell: 'Seasoning Salt', confidence: 0.75, shap: { price: 25, inventory: 10, trend: 5 } },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'var(--background-mid)',
        borderRadius: '1rem',
        border: '1px solid var(--border-subtle)',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-subtle)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Cross-Sell Intelligence
        </h3>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'rgba(255,255,255,0.02)', textAlign: 'left' }}>
            <th style={{ padding: '1rem', fontSize: '0.625rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Product</th>
            <th style={{ padding: '1rem', fontSize: '0.625rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Category</th>
            <th style={{ padding: '1rem', fontSize: '0.625rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Target Bundles</th>
            <th style={{ padding: '1rem', fontSize: '0.625rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Confidence</th>
            <th style={{ padding: '1rem', width: '50px' }}></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            [1, 2, 3, 4].map(i => (
              <tr key={i}>
                <td colSpan="5" style={{ padding: '1rem' }}><SkeletonLoader height="1.5rem" /></td>
              </tr>
            ))
          ) : (
            recs.map((rec) => (
              <React.Fragment key={rec.id}>
                <motion.tr
                  onClick={() => setExpandedRow(expandedRow === rec.id ? null : rec.id)}
                  whileHover={{ background: 'rgba(255,255,255,0.03)' }}
                  style={{ borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer', transition: 'background 0.2s' }}
                >
                  <td style={{ padding: '1rem', fontSize: '0.875rem', fontWeight: 600 }}>{rec.name}</td>
                  <td style={{ padding: '1rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{rec.category}</td>
                  <td style={{ padding: '1rem', fontSize: '0.75rem', color: 'var(--accent-purple)', fontWeight: 600 }}>{rec.crossSell}</td>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ flex: 1, height: '4px', background: 'var(--background-light)', borderRadius: 2, minWidth: '80px' }}>
                        <div style={{ width: `${rec.confidence * 100}%`, height: '100%', background: 'var(--accent-teal)', borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{(rec.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>
                    {expandedRow === rec.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </td>
                </motion.tr>

                <AnimatePresence>
                  {expandedRow === rec.id && (
                    <tr>
                      <td colSpan="5" style={{ padding: 0 }}>
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          style={{ background: 'var(--background-deep)', borderBottom: '1px solid var(--border-subtle)', overflow: 'hidden' }}
                        >
                          <div style={{ padding: '1.5rem', display: 'flex', gap: '3rem' }}>
                            <div style={{ flex: 1 }}>
                              <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <BarChart2 size={14} /> Local SHAP Drivers
                              </h4>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {Object.entries(rec.shap).map(([key, val]) => (
                                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <span style={{ fontSize: '0.625rem', width: '80px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{key}</span>
                                    <div style={{ flex: 1, height: '8px', background: 'var(--background-light)', borderRadius: 4, overflow: 'hidden' }}>
                                      <div style={{ width: `${val}%`, height: '100%', background: 'var(--accent-purple)' }} />
                                    </div>
                                    <span style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--accent-teal)' }}>+{val}%</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div style={{ width: '300px' }}>
                              <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '1rem' }}>Agent Reasoning</h4>
                              <p style={{ fontSize: '0.75rem', lineHeight: 1.5, color: 'var(--text-primary)' }}>
                                The Recommend Agent identified a high correlation between {rec.name} and {rec.crossSell.split(',')[0]} based on recent evening purchase patterns. Bundle these items at a 5% discount to maximize cart value.
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      </td>
                    </tr>
                  )}
                </AnimatePresence>
              </React.Fragment>
            ))
          )}
        </tbody>
      </table>
    </motion.div>
  );
};

export default RecommendationsTable;
