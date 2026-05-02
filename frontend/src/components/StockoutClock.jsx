import React from 'react';

const StockoutClock = ({ data, loading }) => {
  const products = [
    { name: 'SKU-001', days: 5, stock: 25, reorder: 100 },
    { name: 'SKU-012', days: 11, stock: 48, reorder: 250 },
    { name: 'SKU-042', days: 19, stock: 112, reorder: 150 },
    { name: 'SKU-105', days: 4, stock: 15, reorder: 80 },
    { name: 'SKU-312', days: 25, stock: 240, reorder: 400 },
  ];

  // Average days
  const avgDays = Math.round(products.reduce((acc, p) => acc + p.days, 0) / products.length);

  // SVG parameters
  const size = 160;
  const radius = size / 2 - 12;
  const cx = size / 2;
  const cy = size / 2;

  // Arc paths
  const getArcPath = (startAngle, endAngle) => {
    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (endAngle - 90) * (Math.PI / 180);
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
  };

  // Convert days (0-30) to angles (0-360)
  const getAngle = (days) => (Math.min(30, days) / 30) * 360;

  return (
    <div style={{
      background: 'var(--bg-mid)',
      borderRadius: '16px',
      padding: '1.5rem',
      border: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      boxShadow: 'var(--card-shadow)',
      height: '420px'
    }}>
      <div>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
          Stockout Radar
        </h3>
        <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
          Real-time timeline tracking clock
        </p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 0, gap: '1.5rem' }}>
        <div style={{ position: 'relative', width: `${size}px`, height: `${size}px` }}>
          <svg width={size} height={size}>
            {/* Background ring */}
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="8" />
            
            {/* Safe arc (14-30 days) */}
            <path d={getArcPath(getAngle(14), getAngle(30))} fill="none" stroke="var(--accent-teal)" strokeWidth="8" strokeLinecap="round" opacity="0.6" />
            {/* Warning arc (7-14 days) */}
            <path d={getArcPath(getAngle(7), getAngle(14))} fill="none" stroke="var(--accent-amber)" strokeWidth="8" opacity="0.75" />
            {/* Critical arc (0-7 days) */}
            <path d={getArcPath(0, getAngle(7))} fill="none" stroke="var(--accent-red)" strokeWidth="8" opacity="0.85" />

            {/* Product dots positioned around ring */}
            {products.map((p, idx) => {
              const angle = getAngle(p.days) - 90;
              const rad = angle * (Math.PI / 180);
              const x = cx + radius * Math.cos(rad);
              const y = cy + radius * Math.sin(rad);
              const dotColor = p.days < 7 ? 'var(--accent-red)' : p.days < 14 ? 'var(--accent-amber)' : 'var(--accent-teal)';

              return (
                <circle key={idx} cx={x} cy={y} r="5" fill={dotColor} stroke="#0F0F1A" strokeWidth="1.5" />
              );
            })}
          </svg>

          {/* Center text */}
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}>
            <span style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1 }}>{avgDays}d</span>
            <span style={{ fontSize: '0.625rem', color: 'var(--text-secondary)', marginTop: '0.2rem', textTransform: 'uppercase' }}>Avg Days</span>
          </div>
        </div>
      </div>

      {/* Top items list below */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '0.75rem' }}>
        {products.slice(0, 3).map((p, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.725rem' }}>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{p.name}</span>
            <span style={{ color: p.days < 7 ? 'var(--accent-red)' : 'var(--text-secondary)' }}>{p.days}d left</span>
            <span style={{ color: 'var(--text-tertiary)' }}>{p.stock} units</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StockoutClock;
