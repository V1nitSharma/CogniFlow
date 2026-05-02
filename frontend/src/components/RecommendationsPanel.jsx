import React from 'react';

const RecommendationsPanel = ({ data }) => {
  const recommendations = data?.insights?.recommendations || [
    { source_id: '1001', target_id: '3001', score: 0.88, lift: 2.4, target_name: 'Premium Wool Blend Trousers' },
    { source_id: '1001', target_id: '1002', score: 0.74, lift: 1.8, target_name: 'Linen Button-down' },
    { source_id: '1001', target_id: '4005', score: 0.65, lift: 1.5, target_name: 'Cotton Polo Tee' },
    { source_id: '1001', target_id: '2004', score: 0.52, lift: 1.2, target_name: 'Classic Chino Shorts' }
  ];

  // SVG network graph calculations
  const nodes = [
    { id: '1001', name: 'Original', x: 120, y: 120, r: 16, fill: 'var(--accent-purple)' },
    { id: '3001', name: 'Trousers', x: 200, y: 50, r: 10, fill: 'var(--accent-teal)' },
    { id: '1002', name: 'Linen Shirt', x: 220, y: 160, r: 9, fill: 'var(--accent-teal)' },
    { id: '4005', name: 'Polo Tee', x: 40, y: 170, r: 8, fill: 'var(--accent-blue)' },
    { id: '2004', name: 'Chino Shorts', x: 30, y: 70, r: 7, fill: 'var(--accent-blue)' }
  ];

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1.5rem',
      boxShadow: 'var(--card-shadow)',
      minHeight: '380px'
    }}>
      <div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
          Cross-Sell Intelligence
        </h3>
        <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
          Graph-based product affinity & bundle recommendations
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* Left: SVG Affinity Network Graph */}
        <div style={{ background: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.03)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 1rem', width: '100%', textTransform: 'uppercase' }}>
            Affinity Graph Visualization
          </h4>
          <svg width="260" height="200">
            {/* Draw lines */}
            {nodes.slice(1).map((n, i) => (
              <line 
                key={i} 
                x1={nodes[0].x} 
                y1={nodes[0].y} 
                x2={n.x} 
                y2={n.y} 
                stroke="var(--text-tertiary)" 
                strokeWidth={n.id === '3001' ? 3 : n.id === '1002' ? 2 : 1}
                strokeDasharray="4 4"
                opacity="0.4"
              />
            ))}
            {/* Draw nodes */}
            {nodes.map((n, i) => (
              <circle key={i} cx={n.x} cy={n.y} r={n.r} fill={n.fill} stroke="#0F0F1A" strokeWidth="2">
                <title>{n.name}</title>
              </circle>
            ))}
            {/* Center node ring pulse */}
            <circle cx={nodes[0].x} cy={nodes[0].y} r={nodes[0].r + 6} fill="none" stroke="var(--accent-purple)" strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
        </div>

        {/* Right: Recommendations list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: 0, textTransform: 'uppercase' }}>
            Recommended Matches
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {recommendations.slice(0, 4).map((rec, i) => (
              <div key={i} style={{ background: 'var(--bg-surface)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.03)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'all 0.2s' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>{rec.target_name || `Product: ${rec.target_id}`}</span>
                  <span style={{ fontSize: '0.625rem', color: 'var(--text-secondary)' }}>
                    Confidence: <strong>{(rec.score * 100).toFixed(0)}%</strong> | Lift: <strong style={{ color: rec.lift > 2 ? 'var(--accent-teal)' : 'var(--text-secondary)' }}>{rec.lift}x</strong>
                  </span>
                </div>

                <button style={{
                  padding: '0.35rem 0.65rem',
                  background: 'var(--accent-purple)',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}>
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecommendationsPanel;
