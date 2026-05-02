import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useUploadCSV, useConfirmMapping, useAnalyzeCSV } from '../hooks/useApi';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, CheckCircle, Database, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';

const REQUIRED_COLUMNS = ["product_id", "quantity_sold", "price", "category", "date"];

const CSVUploadModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1); // 1: Upload, 2: Map, 3: Ingesting, 4: Result
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [uploadedCols, setUploadedCols] = useState([]);
  const [mapping, setMapping] = useState({});
  const [missingRequired, setMissingRequired] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  const uploadCSV = useUploadCSV();
  const confirmMapping = useConfirmMapping();
  const analyzeCSV = useAnalyzeCSV();

  const onDrop = useCallback(async (acceptedFiles) => {
    const uploadedFile = acceptedFiles[0];
    if (!uploadedFile) return;
    
    setFile(uploadedFile);
    setErrorMessage('');
    
    try {
      const data = await uploadCSV.mutateAsync(uploadedFile);
      setUploadedCols(data.uploaded);
      setMapping(data.suggested_mapping);
      setPreviewData(data.preview_data);
      setMissingRequired(data.missing_required);
      
      try {
        const analyzeRes = await analyzeCSV.mutateAsync(uploadedFile);
        setAnalysisResult(analyzeRes);
      } catch (err) {
        console.error('Analysis failed', err);
      }
      
      setStep(2);
    } catch (error) {
      setErrorMessage(error.response?.data?.detail || 'Failed to parse CSV. Please ensure it is a valid format.');
    }
  }, [uploadCSV, analyzeCSV]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false
  });

  const handleMappingChange = (uploadedCol, targetCol) => {
    const newMapping = { ...mapping };
    if (targetCol) {
      Object.keys(newMapping).forEach(key => {
        if (newMapping[key] === targetCol) delete newMapping[key];
      });
      newMapping[uploadedCol] = targetCol;
    } else {
      delete newMapping[uploadedCol];
    }
    setMapping(newMapping);
    const mappedTargets = Object.values(newMapping);
    setMissingRequired(REQUIRED_COLUMNS.filter(c => !mappedTargets.includes(c)));
  };

  const handleConfirm = async () => {
    if (missingRequired.length > 0) {
      setErrorMessage(`Critical columns missing: ${missingRequired.join(', ')}`);
      return;
    }

    setStep(3);
    setErrorMessage('');

    try {
      await confirmMapping.mutateAsync({ file, mapping });
      setStep(4);
    } catch (error) {
      setStep(2);
      if (error.response?.data?.errors?.length > 0) {
        setErrorMessage(error.response.data.errors[0].message);
      } else {
        setErrorMessage(error.response?.data?.detail || 'Ingestion failed.');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(255, 255, 255, 0.4)', backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
    }}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        style={{
          background: 'rgba(255, 255, 255, 0.9)', borderRadius: '1.5rem', width: '850px', maxWidth: '95vw',
          padding: '2.5rem', border: '1px solid rgba(255, 255, 255, 0.8)', 
          boxShadow: '0 40px 100px -20px rgba(0,0,0,0.1)',
          display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1a1d23', letterSpacing: '-0.02em' }}>Intelligence Ingestion</h2>
            <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Synchronize your retail datasets with the CogniFlow core.</p>
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', padding: '0.5rem', borderRadius: '50%', cursor: 'pointer', color: '#64748b' }}>
            <X size={20} />
          </button>
        </div>

        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            style={{ background: '#fef2f2', color: '#ef4444', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid #fee2e2' }}
          >
            <AlertCircle size={18} />
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{errorMessage}</span>
          </motion.div>
        )}

        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem' }}>
          {step === 1 && (
            <div {...getRootProps()} style={{
              border: `2px dashed ${isDragActive ? '#0ea5e9' : '#e2e8f0'}`,
              padding: '5rem 2rem', textAlign: 'center', borderRadius: '1.25rem', cursor: 'pointer',
              background: isDragActive ? 'rgba(14, 165, 233, 0.04)' : '#f8fafc',
              transition: 'all 0.2s ease'
            }}>
              <input {...getInputProps()} />
              <div style={{ width: '64px', height: '64px', background: '#fff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)' }}>
                <Upload size={32} color="#0ea5e9" />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>Upload Retail Matrix</h3>
              <p style={{ color: '#64748b' }}>Drop your CSV file here or click to browse the filesystem</p>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {analysisResult && analysisResult.is_sales_data === false && (
                <div style={{ background: '#fffbeb', color: '#b45309', padding: '1rem', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid #fef3c7' }}>
                  <AlertCircle size={18} />
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>This file doesn't look like sales data. Proceed anyway?</span>
                </div>
              )}
              {analysisResult && analysisResult.is_instacart_format === true && (
                <div style={{ background: '#f0fdf4', color: '#15803d', padding: '1rem', borderRadius: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid #dcfce7' }}>
                  <CheckCircle size={18} />
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>This looks like Instacart-format data. The model was trained on this schema — your results will be highly accurate.</span>
                </div>
              )}
              <div style={{ background: '#fff', borderRadius: '1rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <div style={{ padding: '1.25rem', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <Database size={18} color="#0ea5e9" />
                  <span style={{ fontWeight: 700, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Schema Alignment</span>
                </div>
                
                <div style={{ padding: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 40px 1fr', gap: '1rem', alignItems: 'center' }}>
                  {uploadedCols.map(col => (
                    <React.Fragment key={col}>
                      <div style={{ 
                        padding: '0.75rem 1rem', background: '#f1f5f9', borderRadius: '0.75rem', fontSize: '0.875rem', fontWeight: 600, color: '#334155',
                        border: mapping[col] ? '1px solid transparent' : '1px solid #cbd5e1'
                      }}>
                        {col}
                      </div>
                      <ArrowRight size={16} color="#94a3b8" style={{ margin: '0 auto' }} />
                      <select 
                        value={mapping[col] || ''}
                        onChange={(e) => handleMappingChange(col, e.target.value)}
                        style={{ 
                          padding: '0.75rem', borderRadius: '0.75rem', background: '#fff', border: '1px solid #e2e8f0', fontSize: '0.875rem', outline: 'none',
                          color: mapping[col] ? '#0ea5e9' : '#64748b', fontWeight: mapping[col] ? 700 : 400
                        }}
                      >
                        <option value="">Skip Column</option>
                        {["product_id", "product_name", "category", "price", "quantity_sold", "stock_level", "reorder_point", "date", "region", "supplier_id"].map(schemaCol => (
                          <option key={schemaCol} value={schemaCol} disabled={Object.values(mapping).includes(schemaCol) && mapping[col] !== schemaCol}>
                            {schemaCol} {REQUIRED_COLUMNS.includes(schemaCol) ? '•' : ''}
                          </option>
                        ))}
                      </select>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: '#1e293b' }}>Data Preview</h4>
                <div style={{ overflowX: 'auto', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        {uploadedCols.map(col => (
                          <th key={col} style={{ textAlign: 'left', padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', color: mapping[col] ? '#0ea5e9' : '#64748b', fontWeight: 700 }}>
                            {mapping[col] || col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((row, i) => (
                        <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#fcfcfd' }}>
                          {uploadedCols.map(col => (
                            <td key={col} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid #f1f5f9', color: '#475569' }}>{row[col]}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '5rem 0' }}>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                style={{ display: 'inline-block' }}
              >
                <Loader2 size={48} color="#0ea5e9" />
              </motion.div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '2rem', marginBottom: '0.5rem' }}>Ingesting Intelligence</h3>
              <p style={{ color: '#64748b' }}>Mapping neural pathways and validating record integrity...</p>
            </div>
          )}

          {step === 4 && (
            <div style={{ textAlign: 'center', padding: '4rem 0' }}>
              <div style={{ width: '80px', height: '80px', background: '#f0fdf4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem' }}>
                <CheckCircle size={40} color="#22c55e" />
              </div>
              <h3 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.75rem', color: '#1a1d23' }}>Synchronization Complete</h3>
              <p style={{ color: '#64748b', marginBottom: '2.5rem', maxWidth: '400px', margin: '0 auto 2.5rem' }}>The dataset has been successfully processed and integrated into the global model.</p>
              <button 
                onClick={onClose} 
                style={{ padding: '1rem 3rem', borderRadius: '0.75rem', background: '#1a1d23', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'transform 0.2s' }}
                onMouseEnter={e => e.target.style.transform = 'scale(1.02)'}
                onMouseLeave={e => e.target.style.transform = 'scale(1)'}
              >
                Return to Dashboard
              </button>
            </div>
          )}
        </div>

        {step === 2 && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid #f1f5f9' }}>
            <button onClick={() => setStep(1)} style={{ padding: '0.75rem 1.5rem', borderRadius: '0.75rem', background: '#fff', color: '#64748b', border: '1px solid #e2e8f0', fontWeight: 600, cursor: 'pointer' }}>Back</button>
            <button 
              onClick={handleConfirm} 
              disabled={missingRequired.length > 0 || confirmMapping.isLoading}
              style={{ 
                padding: '0.75rem 2rem', borderRadius: '0.75rem', background: '#0ea5e9', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer', 
                opacity: missingRequired.length > 0 ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '0.5rem'
              }}
            >
              {confirmMapping.isLoading ? <Loader2 size={18} className="animate-spin" /> : 'Finalize & Sync'}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default CSVUploadModal;
