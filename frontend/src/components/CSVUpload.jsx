import React, { useState, useRef } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const CSVUpload = () => {
  const [status, setStatus] = useState('idle'); // idle, uploading, success, error
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setStatus('error');
      setMessage('Please upload a valid CSV file.');
      return;
    }

    setStatus('uploading');
    setMessage('Uploading dataset...');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_BASE_URL}/ingest/upload-csv`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setStatus('success');
      setMessage(response.data.message || 'Dataset uploaded successfully!');
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.detail || 'Network error during upload.');
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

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
      <input
        type="file"
        accept=".csv"
        ref={fileInputRef}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      <div
        style={{
          padding: '1rem',
          background: status === 'success' ? 'rgba(16, 185, 129, 0.1)' : status === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(47,52,69,0.3)',
          borderRadius: '0.75rem',
          border: status === 'success' ? '1px dashed #10b981' : status === 'error' ? '1px dashed #ef4444' : '1px dashed rgba(66,71,84,0.4)',
          cursor: status === 'uploading' ? 'wait' : 'pointer',
          transition: 'all 0.2s',
        }}
        onClick={() => {
          if (status !== 'uploading') fileInputRef.current?.click();
        }}
        onMouseEnter={(e) => {
          if (status === 'idle') e.currentTarget.style.borderColor = 'rgba(173,198,255,0.5)';
        }}
        onMouseLeave={(e) => {
          if (status === 'idle') e.currentTarget.style.borderColor = 'rgba(66,71,84,0.4)';
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.5rem' }}>
          {status === 'uploading' ? (
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '2rem', animation: 'spin 1s linear infinite' }}>sync</span>
          ) : status === 'success' ? (
            <span className="material-symbols-outlined" style={{ color: '#10b981', fontSize: '2rem' }}>check_circle</span>
          ) : status === 'error' ? (
            <span className="material-symbols-outlined" style={{ color: '#ef4444', fontSize: '2rem' }}>error</span>
          ) : (
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '2rem' }}>upload_file</span>
          )}
          <p style={{ 
            fontSize: '0.625rem', 
            fontWeight: 500, 
            color: status === 'success' ? '#10b981' : status === 'error' ? '#ef4444' : 'var(--on-surface-variant)'
          }}>
            {status === 'idle' ? 'Drop your inventory CSV or click to browse' : message}
          </p>
        </div>
      </div>
      <style>
        {`
          @keyframes spin {
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default CSVUpload;
