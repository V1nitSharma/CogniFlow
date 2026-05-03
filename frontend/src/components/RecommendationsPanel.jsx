import React from 'react';

const RecommendationsPanel = ({ data }) => {
  const recommendations = data?.insights?.recommendations || [];

  // SVG network graph calculations
  const nodes = recommendations.length > 0 
    ? [
        { id: 'source', name: 'Original', x: 120, y: 120, r: 16, fill: 'var(--accent-purple)' },
        ...recommendations.slice(0, 4).map((rec, i) => {
          const angles = [50, 160, 170, 70];
          const radii = [100, 100, 110, 100];
          const angle = (angles[i] || 0) * (Math.PI / 180);
          const dist = radii[i] || 80;
          return {
            id: rec.target_id,
            name: rec.target_name,
            x: 120 + dist * Math.cos(angle),
            y: 120 + dist * Math.sin(angle),
            r: 7 + (rec.score * 10),
            fill: rec.lift > 2 ? 'var(--accent-teal)' : 'var(--accent-blue)'
          };
        })
      ]
    : [];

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
        <div style={{ background: 'var(--bg-surface)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.03)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '220px' }}>
          <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 1rem', width: '100%', textTransform: 'uppercase' }}>
            Affinity Graph Visualization
          </h4>
          {nodes.length > 0 ? (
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
                  strokeWidth={i === 0 ? 3 : i === 1 ? 2 : 1}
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
          ) : (
            <div style={{ color: 'var(--text-tertiary)', fontSize: '0.7rem', fontWeight: 600 }}>No affinity data found for this item</div>
          )}
        </div>

        {/* Right: Recommendations list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h4 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', margin: 0, textTransform: 'uppercase' }}>
            Recommended Matches
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {recommendations.length > 0 ? (
              recommendations.slice(0, 4).map((rec, i) => (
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
              ))
            ) : (
              <div style={{ background: 'var(--bg-surface)', padding: '1.25rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.03)', color: 'var(--text-tertiary)', fontSize: '0.75rem', fontWeight: 600, textAlign: 'center' }}>
                Run pipeline to discover product affinities
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecommendationsPanel;
