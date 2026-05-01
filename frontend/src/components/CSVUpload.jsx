import React, { useState } from 'react';
import CSVUploadModal from './CSVUploadModal';

const CSVUpload = () => {
  const [isModalOpen, setModalOpen] = useState(false);

  return (
    <div style={{
      marginTop: 'auto',
      paddingTop: '1.5rem',
      borderTop: '1px solid rgba(66,71,84,0.3)',
    }}>
      <h3 style={{
        fontWeight: 700,
        letterSpacing: '0.15em',
        fontSize: '0.625rem',
        textTransform: 'uppercase',
        color: 'var(--outline)',
        marginBottom: '1rem',
        padding: '0 0.75rem',
      }}>
        Dataset Ingestion
      </h3>
      
      <div
        style={{
          padding: '1rem',
          background: 'rgba(47,52,69,0.3)',
          borderRadius: '0.75rem',
          border: '1px dashed rgba(66,71,84,0.4)',
          cursor: 'pointer',
          transition: 'all 0.2s',
        }}
        onClick={() => setModalOpen(true)}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'rgba(173,198,255,0.5)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'rgba(66,71,84,0.4)';
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.5rem' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '2rem' }}>upload_file</span>
          <p style={{ fontSize: '0.625rem', fontWeight: 500, color: 'var(--on-surface-variant)' }}>
            Upload CSV Dataset
          </p>
        </div>
      </div>

      <CSVUploadModal isOpen={isModalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};

export default CSVUpload;

