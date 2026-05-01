import React from 'react';

const SkeletonLoader = ({ width = '100%', height = '1rem', borderRadius = '0.5rem', className = '' }) => {
  return (
    <div 
      className={`shimmer-container ${className}`} 
      style={{ 
        width, 
        height, 
        borderRadius 
      }} 
    />
  );
};

export default SkeletonLoader;
