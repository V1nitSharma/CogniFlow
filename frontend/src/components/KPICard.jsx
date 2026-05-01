import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, animate } from 'framer-motion';
import SkeletonLoader from './SkeletonLoader';

const KPICard = ({ title, value, icon: Icon, loading, color = 'var(--accent-purple)' }) => {
  const [displayValue, setDisplayValue] = useState('0');
  
  useEffect(() => {
    if (loading || !value) return;

    // Extract numeric part and any suffix (like %, s)
    const match = String(value).match(/([\d,.]+)(\D*)/);
    if (!match) {
      setDisplayValue(value);
      return;
    }

    const numericValue = parseFloat(match[1].replace(/,/g, ''));
    const suffix = match[2];

    const controls = animate(0, numericValue, {
      duration: 2,
      ease: [0.16, 1, 0.3, 1], // Custom ease out expo
      onUpdate: (latest) => {
        const formatted = latest.toLocaleString(undefined, {
          maximumFractionDigits: numericValue % 1 === 0 ? 0 : 1,
        });
        setDisplayValue(`${formatted}${suffix}`);
      }
    });

    return () => controls.stop();
  }, [value, loading]);

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      style={{
        background: 'var(--background-mid)',
        padding: '1.5rem',
        borderRadius: '1.25rem',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--card-shadow)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <div style={{ 
        position: 'absolute', 
        top: 0, 
        left: 0, 
        width: '4px', 
        height: '100%', 
        background: color 
      }} />
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {title}
        </span>
        <div style={{ 
          color, 
          padding: '0.5rem', 
          background: `${color}10`, 
          borderRadius: '0.5rem',
          display: 'flex'
        }}>
          <Icon size={18} />
        </div>
      </div>

      <div style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.03em', lineHeight: 1 }}>
        {loading ? (
          <SkeletonLoader height="2.5rem" width="60%" />
        ) : (
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
          >
            {displayValue}
          </motion.span>
        )}
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-teal)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: '#fff' }} />
        </div>
        <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--accent-teal)' }}>+12% vs last sync</span>
      </div>
    </motion.div>
  );
};

export default KPICard;
