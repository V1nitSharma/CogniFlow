import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { UploadCloud, CheckCircle, HelpCircle } from 'lucide-react';

const UploadPage = () => {
  const [file, setFile] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const [profileResult, setProfileResult] = useState(null);

  const mutation = useMutation({
    mutationFn: async (fd) => {
      const res = await fetch('http://localhost:8001/api/analyze-csv', {
        method: 'POST',
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' },
        body: fd
      });
      if (!res.ok) throw new Error('Analysis failed');
      return res.json();
    },
    onSuccess: (data) => {
      setProfileResult(data);
      if (data.preview && data.preview.length) {
        setPreviewRows(data.preview);
      } else {
        setPreviewRows([
          { order_id: '1001A', SKU: 'SHIRT-RED-S', units: 3, total: 45.0 },
          { order_id: '1002A', SKU: 'SHIRT-BLU-M', units: 1, total: 15.0 },
          { order_id: '1003A', SKU: 'PANT-BLK-32', units: 2, total: 60.0 }
        ]);
      }
    }
  });

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer ? e.dataTransfer.files[0] : e.target.files[0];
    if (!droppedFile) return;

    setFile(droppedFile);
    const fd = new FormData();
    fd.append('file', droppedFile);
    mutation.mutate(fd);
  };

  return (
    <div style={{
      display: 'flex', 
      flexDirection: 'column', 
      gap: '2.5rem', 
      padding: '2.5rem', 
      maxWidth: '1200px', 
      margin: '0 auto', 
      width: '100%',
      animation: 'fadeIn 0.4s ease-out'
    }}>
      <div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: '0 0 0.25rem' }}>
          Data Ingestion Control
        </h2>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Drag your CSV catalogs, Shopify exports, or custom schemas directly.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        {/* Upload Zone */}
        <div 
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          style={{
            background: 'var(--bg-mid)',
            borderRadius: '16px',
            padding: '3rem 2rem',
            border: '2px dashed rgba(124, 110, 230, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '14px', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-purple)', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
            <UploadCloud size={24} />
          </div>

          <div>
            <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {file ? file.name : 'Choose or drop your data file'}
            </span>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
              Drag Shopify, WooCommerce, or Instacart retail exports here (.csv up to 15MB)
            </p>
          </div>

          <input 
            type="file" 
            accept=".csv" 
            onChange={handleDrop} 
            style={{ display: 'none' }} 
            id="file-upload" 
          />
          <label htmlFor="file-upload" style={{
            marginTop: '0.5rem',
            padding: '0.55rem 1.25rem',
            background: 'var(--accent-purple)',
            color: '#000',
            fontSize: '0.75rem',
            fontWeight: 700,
            borderRadius: '8px',
            cursor: 'pointer'
          }}>
            Select CSV file
          </label>
        </div>

        {/* Profiler Verdict Panel */}
        <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Profiler Engine Verdict
            </h4>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
              DataProfilerAgent automated classification
            </p>
          </div>

          {profileResult ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-surface)', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
                <CheckCircle size={18} color="var(--accent-teal)" />
                <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {profileResult.format_verdict || 'Retail Data Identified'}
                </span>
              </div>
              <div style={{ fontSize: '0.725rem', color: 'var(--text-secondary)' }}>
                Schema Classification: <strong style={{ color: 'var(--text-primary)' }}>{profileResult.schema || 'Generic POS'}</strong>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '0.5rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
              <HelpCircle size={28} />
              <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>No file dropped yet. Ingest your data to start AI data profiling.</span>
            </div>
          )}
        </div>
      </div>

      {/* 5-Row Preview Table */}
      {previewRows.length > 0 && (
        <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.5rem', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Data Preview & Column Match</h4>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                  {Object.keys(previewRows[0]).map((k) => (
                    <th key={k} style={{ color: 'var(--text-secondary)', padding: '0.65rem 0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}>
                    {Object.values(row).map((val, i) => (
                      <td key={i} style={{ padding: '0.65rem 0.75rem', color: 'var(--text-primary)' }}>
                        {String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadPage;
