import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, AlertCircle, Sparkles } from 'lucide-react';

// Explicit Error Boundary component for the SVG/component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '1rem', background: 'rgba(229, 77, 77, 0.1)', border: '1px solid var(--accent-red)', borderRadius: '12px', color: 'var(--accent-red)', fontSize: '0.85rem' }}>
          <AlertCircle size={18} /> Error rendering stockout clock gauge.
        </div>
      );
    }
    return this.props.children;
  }
}

const StockoutClock = () => {
  const [hoveredProduct, setHoveredProduct] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['stockoutRadar'],
    queryFn: async () => {
      const res = await fetch('http://localhost:8001/api/inventory/stockout-radar', {
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      if (!res.ok) throw new Error('Failed to load stockout radar data');
      return res.json();
    }
  });

  // Run pipeline triggering
  const runPipeline = async () => {
    try {
      await fetch('http://localhost:8001/api/pipeline/run', {
        method: 'POST',
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      alert('Pipeline triggered!');
      refetch();
    } catch (err) {
      alert('Failed to trigger pipeline');
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div style={{
        background: 'var(--bg-mid)',
        borderRadius: '16px',
        padding: '2rem',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '420px',
        color: 'var(--text-secondary)',
        gap: '0.75rem'
      }}>
        <RefreshCw className="spin" size={24} style={{ color: 'var(--accent-purple)' }} />
        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Loading stockout radar...</span>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div style={{
        background: 'var(--bg-mid)',
        borderRadius: '16px',
        padding: '2rem',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '420px',
        color: 'var(--accent-red)',
        gap: '0.75rem'
      }}>
        <AlertCircle size={24} />
        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Error fetching stockout radar</span>
      </div>
    );
  }

  // Empty state
  if (!data || !data.products || data.products.length === 0) {
    return (
      <div style={{
        background: 'var(--bg-mid)',
        borderRadius: '16px',
        padding: '2rem',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '420px',
        color: 'var(--text-tertiary)',
        textAlign: 'center',
        gap: '1rem'
      }}>
        <Sparkles size={28} />
        <div>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block' }}>
            No inventory data yet
          </span>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            Run the pipeline first to compute stockouts
          </p>
        </div>
        <button
          onClick={runPipeline}
          style={{
            padding: '0.65rem 1.25rem',
            background: 'var(--accent-purple)',
            color: '#000',
            fontSize: '0.8rem',
            fontWeight: 700,
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer'
          }}>
          Run pipeline
        </button>
      </div>
    );
  }

  // SVG Gauge calculations
  const size = 300;
  const radius = 120;
  const cx = 150;
  const cy = 150;

  // Function to describe SVG arcs (convert polar to Cartesian)
  const describeArc = (startAngle, endAngle) => {
    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (endAngle - 90) * (Math.PI / 180);
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
  };

  const redArc = describeArc(0, 84);
  const amberArc = describeArc(84, 168);
  const greenArc = describeArc(168, 360);

  const top5 = data.products.slice(0, 5);

  return (
    <ErrorBoundary>
      <div style={{
        background: 'var(--bg-mid)',
        borderRadius: '16px',
        padding: '1.5rem',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        boxShadow: 'var(--card-shadow)',
        height: '460px',
        justifyContent: 'space-between'
      }}>
        {/* Header */}
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
            Stockout Radar
          </h3>
          <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
            Visual distribution of inventory risk timeline
          </p>
        </div>

        {/* Gauge Center */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 0, position: 'relative' }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Background base circle */}
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="12" />

            {/* Three Arcs */}
            <path d={redArc} fill="none" stroke="#E54D4D" strokeWidth="12" strokeLinecap="round" />
            <path d={amberArc} fill="none" stroke="#F5A623" strokeWidth="12" strokeLinecap="round" />
            <path d={greenArc} fill="none" stroke="#1DB887" strokeWidth="12" strokeLinecap="round" />

            {/* Product Dots */}
            {data.products.map((p, i) => {
              const capAt = p.days_to_stockout > 30 ? 355 : Math.max(0, (p.days_to_stockout / 30) * 360);
              const angle = Math.min(355, capAt) - 90;
              const rad = angle * (Math.PI / 180);
              const x = cx + radius * Math.cos(rad);
              const y = cy + radius * Math.sin(rad);

              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r="5"
                  fill="#FFF"
                  stroke="var(--accent-purple)"
                  strokeWidth="2"
                  style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                  onMouseEnter={() => setHoveredProduct(p)}
                  onMouseLeave={() => setHoveredProduct(null)}
                />
              );
            })}
          </svg>

          {/* Center Text inside the clock */}
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            pointerEvents: 'none'
          }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>
              {data.average_days_to_stockout}
            </span>
            <span style={{ fontSize: '0.675rem', color: 'var(--text-secondary)', marginTop: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
              Avg Days Left
            </span>
          </div>

          {/* Product Hover Tooltip */}
          {hoveredProduct && (
            <div style={{
              position: 'absolute',
              bottom: '10px',
              background: 'var(--bg-surface)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              fontSize: '0.725rem',
              color: 'var(--text-primary)',
              boxShadow: 'var(--card-shadow)',
              zIndex: 10,
              pointerEvents: 'none'
            }}>
              <strong>{hoveredProduct.product_name}</strong>
              <div style={{ color: 'var(--text-secondary)', marginTop: '0.1rem' }}>
                Days to stockout: {hoveredProduct.days_to_stockout === 999 ? '999+' : hoveredProduct.days_to_stockout}d
              </div>
            </div>
          )}
        </div>

        {/* Top 5 Products below SVG */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem' }}>
          {top5.map((p, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.725rem' }}>
              <span style={{ color: 'var(--text-primary)', fontWeight: 700, flex: 1, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {p.product_name}
              </span>
              <span style={{ color: p.urgency === 'critical' ? 'var(--accent-red)' : p.urgency === 'warning' ? 'var(--accent-amber)' : 'var(--accent-teal)', fontWeight: 600, padding: '0 0.5rem' }}>
                {p.days_to_stockout === 999 ? '999+' : p.days_to_stockout} days
              </span>
              <div style={{ width: '60px', height: '6px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '3px', overflow: 'hidden', marginRight: '0.75rem' }}>
                <div style={{
                  width: `${Math.min(100, (p.current_stock / Math.max(1, p.current_stock + (p.reorder_qty || 1))) * 100)}%`,
                  height: '100%',
                  background: p.urgency === 'critical' ? 'var(--accent-red)' : p.urgency === 'warning' ? 'var(--accent-amber)' : 'var(--accent-teal)'
                }} />
              </div>
              <button
                onClick={runPipeline}
                style={{
                  padding: '0.25rem 0.5rem',
                  background: 'var(--bg-mid)',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  color: 'var(--text-primary)',
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}>
                Reorder
              </button>
            </div>
          ))}
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default StockoutClock;
