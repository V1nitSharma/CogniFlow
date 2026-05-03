import React, { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, CheckCircle, AlertCircle, FileSpreadsheet, ArrowRight, RefreshCw, Trash2, HelpCircle } from 'lucide-react';

const REQUIRED_FIELDS = ['product_id', 'quantity_sold', 'date'];
const SCHEMA_FIELDS = [
  'product_id', 'product_name', 'category', 'price',
  'quantity_sold', 'stock_level', 'reorder_point',
  'date', 'region', 'supplier_id',
  '(skip this column)'
];

const UploadPage = () => {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [profileResult, setProfileResult] = useState(null);
  const [mapping, setMapping] = useState({});
  const [ingesting, setIngesting] = useState(false);
  const [ingestStatus, setIngestStatus] = useState(null);
  const [ingestComplete, setIngestComplete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Dropzone Setup
  const onDrop = async (acceptedFiles) => {
    const selected = acceptedFiles[0];
    if (!selected) return;
    setFile(selected);
    setErrorMsg('');
    setStep(1);

    setAnalyzing(true);
    const fd = new FormData();
    fd.append('file', selected);

    try {
      const res = await fetch('http://localhost:8001/api/analyze-csv', {
        method: 'POST',
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' },
        body: fd
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.detail || 'Analysis failed');
      }

      const data = await res.json();
      setProfileResult(data);

      // Pre-fill suggested mapping
      const initMap = {};
      data.uploaded.forEach(col => {
        if (data.suggested_mapping && data.suggested_mapping[col]) {
          initMap[col] = data.suggested_mapping[col];
        } else {
          initMap[col] = '(skip this column)';
        }
      });
      setMapping(initMap);
      setStep(2);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false
  });

  // Handle Clear Demo Data
  const handleClearDemoData = async () => {
    if (!window.confirm('Are you sure you want to clear demo data?')) return;
    try {
      const res = await fetch('http://localhost:8001/api/system/demo-data', {
        method: 'DELETE',
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
      });
      if (res.ok) {
        alert('Demo data wiped out successfully!');
        resetFlow();
      }
    } catch (err) {
      alert('Failed to clear demo data');
    }
  };

  // Poll Ingest Status
  useEffect(() => {
    let intervalId;
    if (ingesting && !ingestComplete) {
      intervalId = setInterval(async () => {
        try {
          const res = await fetch('http://localhost:8001/api/ingest/status', {
            headers: { 'X-API-Key': 'cogniflow_dev_secret_key' }
          });
          if (res.ok) {
            const data = await res.json();
            setIngestStatus(data);
            if (data.status === 'success') {
              setIngesting(false);
              setIngestComplete(true);
            } else if (data.status === 'error') {
              setIngesting(false);
              setErrorMsg(data.message || 'Ingestion failed');
            }
          }
        } catch (err) {
          setErrorMsg(err.message);
          setIngesting(false);
        }
      }, 1500);
    }
    return () => clearInterval(intervalId);
  }, [ingesting, ingestComplete]);

  // Submit mapping
  const confirmAndIngest = async () => {
    setIngesting(true);
    setIngestComplete(false);
    setErrorMsg('');
    setStep(4);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('mapping', JSON.stringify(mapping));

    try {
      const res = await fetch('http://localhost:8001/api/confirm-mapping', {
        method: 'POST',
        headers: { 'X-API-Key': 'cogniflow_dev_secret_key' },
        body: fd
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || 'Failed to start ingestion');
      }
    } catch (err) {
      setErrorMsg(err.message);
      setIngesting(false);
    }
  };

  const resetFlow = () => {
    setStep(1);
    setFile(null);
    setProfileResult(null);
    setMapping({});
    setIngesting(false);
    setIngestStatus(null);
    setIngestComplete(false);
    setErrorMsg('');
  };

  const unmappedRequired = REQUIRED_FIELDS.filter(f => !Object.values(mapping).includes(f));

  // Determine row match color styling
  const getRowStyle = (col) => {
    const mapped = mapping[col];
    if (mapped === '(skip this column)') return { background: 'rgba(255, 255, 255, 0.02)', color: '#888' };
    
    // Check if this column is mapped to a REQUIRED field
    const isRequiredField = REQUIRED_FIELDS.includes(mapped);
    if (isRequiredField) return { background: 'rgba(29, 184, 135, 0.15)', border: '1px solid var(--accent-teal)' };
    
    if (!mapped || mapped === '') return { background: 'rgba(229, 77, 77, 0.1)', border: '1px solid var(--accent-red)' };
    
    return { background: 'rgba(245, 166, 35, 0.1)', border: '1px solid var(--accent-amber)' };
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
      {/* Header with clear demo button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', margin: '0 0 0.25rem' }}>
            Data Ingestion Control
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Upload, map, and process your catalog data seamlessly.
          </p>
        </div>
        <button
          onClick={handleClearDemoData}
          style={{
            padding: '0.6rem 1.25rem',
            background: 'var(--bg-mid)',
            border: '1px solid rgba(229, 77, 77, 0.3)',
            color: 'var(--accent-red)',
            fontSize: '0.825rem',
            fontWeight: 700,
            borderRadius: '10px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.2s'
          }}>
          <Trash2 size={16} />
          Clear demo data
        </button>
      </div>

      {/* 4-Step Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-mid)', padding: '1rem 2rem', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
        {[1, 2, 3, 4].map((s) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: step === s ? 'var(--accent-purple)' : step > s ? 'var(--accent-teal)' : 'var(--bg-surface)',
              color: step === s ? '#000' : step > s ? '#000' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.85rem'
            }}>
              {step > s ? '✓' : s}
            </div>
            <span style={{
              fontSize: '0.825rem',
              fontWeight: 700,
              color: step === s ? 'var(--text-primary)' : 'var(--text-tertiary)'
            }}>
              {s === 1 ? 'Drop file' : s === 2 ? 'Verdict' : s === 3 ? 'Map Columns' : 'Ingestion'}
            </span>
            {s < 4 && <div style={{ width: '40px', height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />}
          </div>
        ))}
      </div>

      {/* Step Contents */}

      {/* STEP 1: DROP ZONE */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {errorMsg && (
            <div style={{ background: 'rgba(229, 77, 77, 0.1)', color: 'var(--accent-red)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(229, 77, 77, 0.2)', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} />
              {errorMsg}
            </div>
          )}

          <div
            {...getRootProps()}
            style={{
              background: 'var(--bg-mid)',
              borderRadius: '16px',
              padding: '4.5rem 2.5rem',
              border: isDragActive ? '2px dashed var(--accent-purple)' : '2px dashed rgba(124, 110, 230, 0.2)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s',
              minHeight: '260px'
            }}>
            <input {...getInputProps()} />
            <div style={{ width: '64px', height: '64px', borderRadius: '16px', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-purple)', border: '1px solid rgba(255, 255, 255, 0.03)' }}>
              {analyzing ? <RefreshCw className="spin" size={28} /> : <Upload size={28} />}
            </div>

            {analyzing ? (
              <div>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Analysing your file...
                </span>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                  Please wait while the DataProfilerAgent classifies your data.
                </p>
              </div>
            ) : (
              <div>
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Drop your sales CSV here
                </span>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                  or click to browse
                </p>
                <p style={{ fontSize: '0.725rem', color: 'var(--text-tertiary)', marginTop: '0.75rem' }}>
                  Accepted formats: .csv only • Max file size: 50MB
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: PROFILER RESULTS */}
      {step === 2 && profileResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Top Verdict Card */}
          {profileResult.is_sales_data && profileResult.confidence === 'high' && (
            <div style={{ padding: '1.25rem', background: 'rgba(29, 184, 135, 0.1)', border: '1px solid var(--accent-teal)', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <CheckCircle color="var(--accent-teal)" size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>✓ Sales data detected</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Your file looks like retail sales data. Ready to map columns.</span>
              </div>
            </div>
          )}

          {profileResult.is_sales_data && profileResult.confidence === 'medium' && (
            <div style={{ padding: '1.25rem', background: 'rgba(245, 166, 35, 0.1)', border: '1px solid var(--accent-amber)', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AlertCircle color="var(--accent-amber)" size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>~ Probably sales data</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>We think this is sales data but some columns are unclear.</span>
              </div>
            </div>
          )}

          {profileResult.is_instacart_format && (
            <div style={{ padding: '1.25rem', background: 'rgba(64, 134, 245, 0.1)', border: '1px solid var(--accent-blue)', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <HelpCircle color="var(--accent-blue)" size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>★ Instacart format detected</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>This matches our training data format. Expect high accuracy.</span>
              </div>
            </div>
          )}

          {!profileResult.is_sales_data && (
            <div style={{ padding: '1.25rem', background: 'rgba(229, 77, 77, 0.1)', border: '1px solid var(--accent-red)', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AlertCircle color="var(--accent-red)" size={24} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)' }}>✗ This doesn't look like sales data</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>We couldn't detect sales patterns. You can still proceed.</span>
              </div>
            </div>
          )}

          {/* Signals Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(profileResult.signals || []).map((sig, idx) => (
              <span key={idx} style={{
                fontSize: '0.725rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '20px',
                background: sig.startsWith('✓') ? 'rgba(29, 184, 135, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                color: sig.startsWith('✓') ? 'var(--accent-teal)' : '#aaa',
                border: sig.startsWith('✓') ? '1px solid rgba(29, 184, 135, 0.15)' : '1px solid rgba(255, 255, 255, 0.03)',
                fontWeight: 600
              }}>
                {sig}
              </span>
            ))}
          </div>

          {/* Counts and details */}
          <div style={{ display: 'flex', gap: '1rem', background: 'var(--bg-mid)', padding: '1.25rem', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.04)' }}>
            <div>
              <strong style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block' }}>File details</strong>
              <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {profileResult.row_count?.toLocaleString()} rows • {profileResult.col_count} columns detected
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button
              onClick={() => setStep(3)}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--accent-purple)',
                color: '#000',
                fontSize: '0.85rem',
                fontWeight: 800,
                borderRadius: '10px',
                cursor: 'pointer',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
              Next: Map columns <ArrowRight size={16} />
            </button>
            <button
              onClick={resetFlow}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--bg-mid)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: 700,
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                cursor: 'pointer'
              }}>
              Upload different file
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: COLUMN MAPPING */}
      {step === 3 && profileResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Missing Required Fields Banner */}
          {unmappedRequired.length > 0 && (
            <div style={{ background: 'rgba(229, 77, 77, 0.1)', color: 'var(--accent-red)', padding: '1rem 1.25rem', borderRadius: '12px', border: '1px solid rgba(229, 77, 77, 0.2)', fontSize: '0.825rem' }}>
              <strong>Required fields missing: </strong>
              {unmappedRequired.join(', ')}
              <div style={{ fontSize: '0.725rem', marginTop: '0.2rem', color: 'rgba(229, 77, 77, 0.8)' }}>
                Please map these before continuing.
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Your CSV columns</span>
            <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>CogniFlow field</span>
          </div>

          {profileResult.uploaded.map((col) => (
            <div key={col} style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              alignItems: 'center',
              gap: '1.5rem',
              padding: '0.85rem 1.25rem',
              borderRadius: '12px',
              ...getRowStyle(col)
            }}>
              <div>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block' }}>{col}</span>
                <span style={{ fontSize: '0.675rem', color: 'var(--text-tertiary)' }}>
                  Sample: {profileResult.preview_data?.[0]?.[col] ? String(profileResult.preview_data?.[0]?.[col]) : 'N/A'}
                </span>
              </div>

              <select
                value={mapping[col] || '(skip this column)'}
                onChange={(e) => setMapping({ ...mapping, [col]: e.target.value })}
                style={{
                  padding: '0.65rem',
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  outline: 'none'
                }}>
                {SCHEMA_FIELDS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          ))}

          {/* 3 Row Data Preview */}
          {profileResult.preview_data && profileResult.preview_data.length > 0 && (
            <div style={{ background: 'var(--bg-mid)', borderRadius: '16px', padding: '1.25rem', border: '1px solid rgba(255, 255, 255, 0.05)', marginTop: '1.5rem' }}>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.75rem' }}>Data Preview</h4>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.725rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)', textAlign: 'left' }}>
                      {profileResult.uploaded.map((h) => (
                        <th key={h} style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {profileResult.preview_data.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}>
                        {profileResult.uploaded.map((col) => (
                          <td key={col} style={{ padding: '0.5rem 0.75rem', color: 'var(--text-primary)' }}>
                            {String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button
              onClick={confirmAndIngest}
              disabled={unmappedRequired.length > 0}
              style={{
                padding: '0.75rem 1.5rem',
                background: unmappedRequired.length > 0 ? 'var(--bg-mid)' : 'var(--accent-teal)',
                color: unmappedRequired.length > 0 ? '#555' : '#000',
                fontSize: '0.85rem',
                fontWeight: 800,
                borderRadius: '10px',
                cursor: unmappedRequired.length > 0 ? 'default' : 'pointer',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
              Confirm mapping & ingest →
            </button>
            <button
              onClick={() => setStep(2)}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--bg-mid)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                fontWeight: 700,
                borderRadius: '10px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                cursor: 'pointer'
              }}>
              Back
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: INGESTION PROGRESS */}
      {step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {errorMsg && (
            <div style={{ background: 'rgba(229, 77, 77, 0.1)', color: 'var(--accent-red)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(229, 77, 77, 0.2)', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={18} />
              {errorMsg}
            </div>
          )}

          {!ingestComplete && !errorMsg && (
            <div style={{ background: 'var(--bg-mid)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                Ingesting your data...
              </h3>

              {/* Progress Bar filling */}
              {ingestStatus?.rows_total ? (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    <span>Writing to database...</span>
                    <span>
                      {ingestStatus.rows_processed} of {ingestStatus.rows_total} rows
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-surface)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{
                      width: `${Math.min(100, (ingestStatus.rows_processed / ingestStatus.rows_total) * 100)}%`,
                      height: '100%',
                      background: 'var(--accent-purple)',
                      transition: 'width 0.3s ease-out'
                    }} />
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    <span>Processing Ingestion pipeline</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-surface)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div className="shimmer" style={{
                      width: '60%',
                      height: '100%',
                      background: 'var(--accent-purple)',
                    }} />
                  </div>
                </div>
              )}

              {/* Pipeline Steps checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-teal)', fontSize: '0.8rem', fontWeight: 600 }}>
                  ✓ File validated
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-teal)', fontSize: '0.8rem', fontWeight: 600 }}>
                  ✓ Columns mapped
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 600 }}>
                  <RefreshCw className="spin" size={14} style={{ color: 'var(--accent-amber)' }} />
                  Writing to database... ({ingestStatus?.rows_processed || 0} of {ingestStatus?.rows_total || file?.size} rows)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                  ○ Running Scout agent
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                  ○ Building product index
                </div>
              </div>
            </div>
          )}

          {ingestComplete && (
            <div style={{ background: 'var(--bg-mid)', padding: '2rem', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.05)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ padding: '1.25rem', background: 'rgba(29, 184, 135, 0.1)', border: '1px solid var(--accent-teal)', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CheckCircle color="var(--accent-teal)" size={28} />
                <div>
                  <strong style={{ display: 'block', fontSize: '1rem', color: 'var(--text-primary)' }}>✓ Upload complete</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Your file was successfully parsed and ingestion completed. Pipeline is ready to run.
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button
                  onClick={resetFlow}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--accent-purple)',
                    color: '#000',
                    fontSize: '0.85rem',
                    fontWeight: 800,
                    borderRadius: '10px',
                    border: 'none',
                    cursor: 'pointer'
                  }}>
                  Upload another file
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UploadPage;
