import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const ManagerConsole = ({ selectedProductId, isRetailMode, products = [], onRefetch }) => {
  const [productData, setProductData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [trainingStatus, setTrainingStatus] = useState('idle'); // 'idle', 'training', 'success', 'error'
  const [trainingMessage, setTrainingMessage] = useState('');
  const [alertLog, setAlertLog] = useState([
    { time: new Date().toLocaleTimeString(), message: 'System online. Connected to PostgreSQL.' }
  ]);
  const [replenishingSku, setReplenishingSku] = useState(null);
  const [customQuantities, setCustomQuantities] = useState({});

  const handleReplenish = async (productId, quantity) => {
    setReplenishingSku(productId);
    try {
      await axios.post(`${API_BASE_URL}/realtime/simulate-restock?product_id=${productId}&quantity=${quantity}`);
      
      setAlertLog(prev => [
        {
          time: new Date().toLocaleTimeString(),
          message: isRetailMode
            ? `🟢 SUPPLIER ARRIVED: Critical Stockout resolved for SKU #${productId}. Refilled by +${quantity} units.`
            : `🟢 RESTOCK DOCKET: Critical SKU #${productId} replenished by ${quantity} units.`
        },
        ...prev
      ]);
      
      if (selectedProductId && selectedProductId.toString() === productId.toString()) {
        await fetchProductDetails();
      }
      if (onRefetch) onRefetch();
    } catch (err) {
      alert('Replenishment Failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setReplenishingSku(null);
    }
  };

  const fetchProductDetails = async () => {
    if (!selectedProductId) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/pipeline/${selectedProductId}`);
      setProductData(res.data);
    } catch (err) {
      console.error('Failed to fetch manager stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [selectedProductId]);

  // Connect to the live SSE stream for real-time manager alerts
  useEffect(() => {
    const sse = new EventSource(`${API_BASE_URL}/realtime/stream`);
    sse.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.event === 'sale') {
          setAlertLog(prev => [
            {
              time: new Date().toLocaleTimeString(),
              message: isRetailMode
                ? `🚨 CUSTOMER BUY: Product #${payload.data.product_id} sold ${payload.data.quantity_sold} units. Shelf Stock now at ${payload.data.new_stock} items.`
                : `🚨 SALE DOCKET: Product #${payload.data.product_id} sold ${payload.data.quantity_sold} units. Stock now at ${payload.data.new_stock}.`
            },
            ...prev
          ]);
          if (selectedProductId && payload.data && payload.data.product_id && payload.data.product_id.toString() === selectedProductId.toString()) {
            fetchProductDetails();
          }
        } else if (payload.event === 'restock') {
          setAlertLog(prev => [
            {
              time: new Date().toLocaleTimeString(),
              message: isRetailMode
                ? `🟢 SUPPLIER ARRIVED: Product #${payload.data.product_id} refilled by +${payload.data.quantity_added} units. Shelf Stock now at ${payload.data.new_stock} items.`
                : `🟢 RESTOCK DOCKET: Product #${payload.data.product_id} replenished by ${payload.data.quantity_added} units. Stock now at ${payload.data.new_stock}.`
            },
            ...prev
          ]);
          if (selectedProductId && payload.data && payload.data.product_id && payload.data.product_id.toString() === selectedProductId.toString()) {
            fetchProductDetails();
          }
        }
      } catch (err) {
        console.error('Error parsing SSE event:', err);
      }
    };
    return () => sse.close();
  }, [isRetailMode, selectedProductId]);

  const handleSimulateRestock = async () => {
    if (!selectedProductId) return;
    setActionLoading(true);
    try {
      const qty = 50;
      await axios.post(`${API_BASE_URL}/realtime/simulate-restock?product_id=${selectedProductId}&quantity=${qty}`);
      await fetchProductDetails();
      if (onRefetch) onRefetch();
    } catch (err) {
      alert('Simulation Failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetrainModels = async () => {
    setTrainingStatus('training');
    setTrainingMessage(isRetailMode ? 'Formulating customer department connection maps...' : 'Formulating co-purchase graph representation...');
    
    // Animate fake intermediate step logs for aesthetic feedback
    const steps = isRetailMode ? [
      'Scanning customer shopping baskets for connected product lines...',
      'Feeding past daily sales history into AI Predictor check-points...',
      'Saving updated pattern finders & clearing data cache memory...'
    ] : [
      'Compiling unsupervised GraphSAGE neural network node representations...',
      'Fitting Temporal Fusion Transformer (TFT) on CPU with daily dense grid context...',
      'Combining ensemble estimators & updating model checkpoint caches...'
    ];
    let stepIdx = 0;
    
    const interval = setInterval(() => {
      if (stepIdx < steps.length) {
        setTrainingMessage(steps[stepIdx]);
        stepIdx++;
      }
    }, 4000);

    try {
      await axios.post(`${API_BASE_URL}/pipeline/train`);
      clearInterval(interval);
      setTrainingStatus('success');
      setTrainingMessage(isRetailMode ? 'AI Sales Predictor successfully updated and retrained!' : 'All checkpoints successfully compiled and neural networks updated!');
      setAlertLog(prev => [
        { time: new Date().toLocaleTimeString(), message: isRetailMode ? '⚡ SYSTEM HEALTHY: AI Sales Brain successfully updated with latest shopping patterns.' : '⚡ SYSTEM ALERT: Deep learning models (TFT + GraphSAGE GNN) successfully retrained.' },
        ...prev
      ]);
      if (onRefetch) onRefetch();
    } catch (err) {
      clearInterval(interval);
      setTrainingStatus('error');
      setTrainingMessage('Training failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      
      {/* Intro Panel */}
      <div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '0.5rem', letterSpacing: '-0.03em' }} className="text-glow-primary">
          {isRetailMode ? 'Store Simulator Dashboard' : 'Manager Console'}
        </h1>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '1rem', fontWeight: 500, margin: 0 }}>
          {isRetailMode ? 'Live Shelf Simulation & Order Retraining Center' : 'Interactive Administrative Hub & Live SKU Control Center'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '2rem' }}>
        
        {/* Card 1: Interactive Stock Simulation */}
        <div style={{
          background: 'var(--surface-container)',
          borderRadius: '1.25rem',
          padding: '2rem',
          border: '1px solid var(--outline)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '2rem'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'white' }}>
                {isRetailMode ? 'Interactive Shelf Controller' : 'Interactive SKU Controller'}
              </h3>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.5rem' }}>
                inventory_2
              </span>
            </div>
            
            {loading ? (
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Loading active parameters...</p>
            ) : productData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white' }}>
                  <span style={{ color: 'var(--primary)', marginRight: '0.5rem' }}>#{productData.product_id}</span>
                  {productData.product_name}
                </div>
                <div style={{ display: 'flex', gap: '2rem', marginTop: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>{isRetailMode ? 'Expected Customer Demand' : 'Forecasted Demand'}</span>
                    <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--primary)' }}>
                      {productData.insights?.demand?.forecasted_demand || 0} <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>units</span>
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>{isRetailMode ? 'Safety Reserve Limit' : 'Safety Buffer Point'}</span>
                    <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--secondary)' }}>
                      {productData.insights?.inventory?.buffer_stock || 0} <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>units</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Please select a product from the sidebar to simulate.</p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
            <button
              onClick={handleSimulateRestock}
              disabled={actionLoading || !selectedProductId}
              style={{
                width: '100%',
                background: 'rgba(16,185,129,0.1)',
                border: '1px solid rgba(16,185,129,0.4)',
                color: 'var(--secondary)',
                borderRadius: '0.75rem',
                padding: '1rem',
                fontSize: '0.8125rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                cursor: selectedProductId ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              onMouseEnter={e => { if (selectedProductId) e.currentTarget.style.background = 'rgba(16,185,129,0.18)' }}
              onMouseLeave={e => { if (selectedProductId) e.currentTarget.style.background = 'rgba(16,185,129,0.1)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>local_shipping</span>
              {isRetailMode ? 'Simulate Shelf Refill (+50)' : 'Simulate Restock (+50 SKU)'}
            </button>
          </div>
        </div>

        {/* Card 2: Retrain Deep AI Models */}
        <div style={{
          background: 'var(--surface-container)',
          borderRadius: '1.25rem',
          padding: '2rem',
          border: '1px solid var(--outline)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '1.5rem',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'white' }}>
                {isRetailMode ? 'AI Forecasting Brain Trainer' : 'Deep AI Training Panel'}
              </h3>
              <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', fontSize: '1.5rem' }}>
                hub
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8125rem', color: 'var(--on-surface-variant)' }}>
              <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--outline)', paddingBottom: '0.5rem' }}>
                <span>{isRetailMode ? 'Pattern Recognition Engine' : 'Temporal Fusion Transformer (TFT)'}</span>
                <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>ACTIVE (Ensembled)</span>
              </div>
              <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--outline)', paddingBottom: '0.5rem' }}>
                <span>{isRetailMode ? 'Basket Synergy Neural Network' : 'GraphSAGE Graph Neural Network'}</span>
                <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>ACTIVE (Link Prediction)</span>
              </div>
              <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', paddingBottom: '0.25rem' }}>
                <span>{isRetailMode ? 'Price-Response Predictor' : 'Product-Aware XGBoost Baseline'}</span>
                <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>ACTIVE</span>
              </div>
            </div>
          </div>

          <div>
            {trainingStatus === 'training' && (
              <div style={{
                background: 'rgba(79,70,229,0.06)',
                border: '1px solid rgba(79,70,229,0.3)',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                animation: 'pulse 2s infinite'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    border: '2px solid var(--primary)',
                    borderTopColor: 'transparent',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--primary)' }}>{isRetailMode ? 'Retraining AI Sales Brain...' : 'Retraining Active Checkpoints...'}</span>
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0, fontFamily: 'monospace' }}>
                  {trainingMessage}
                </p>
              </div>
            )}

            {trainingStatus === 'success' && (
              <div style={{
                background: 'rgba(16,185,129,0.1)',
                border: '1px solid var(--secondary)',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1rem',
                fontSize: '0.8125rem',
                color: 'var(--secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>check_circle</span>
                <span>{trainingMessage}</span>
              </div>
            )}

            {trainingStatus === 'error' && (
              <div style={{
                background: 'rgba(244,63,94,0.1)',
                border: '1px solid var(--error)',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1rem',
                fontSize: '0.8125rem',
                color: 'var(--error)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>error</span>
                <span>{trainingMessage}</span>
              </div>
            )}

            <button
              onClick={handleRetrainModels}
              disabled={trainingStatus === 'training'}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--tertiary) 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '0.75rem',
                padding: '1.125rem',
                fontSize: '0.875rem',
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.075rem',
                cursor: trainingStatus === 'training' ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: '0 8px 25px var(--primary-glow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              onMouseEnter={e => { if (trainingStatus !== 'training') e.currentTarget.style.transform = 'translateY(-2px)' }}
              onMouseLeave={e => { if (trainingStatus !== 'training') e.currentTarget.style.transform = 'translateY(0)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>bolt</span>
              {isRetailMode ? '⚡ Retrain AI Sales Brain' : '⚡ Retrain Deep AI Models (TFT + GNN)'}
            </button>
          </div>
        </div>

      </div>

      {/* Critical Stockout Resolution Desk */}
      <div style={{
        background: 'var(--surface-container)',
        borderRadius: '1.25rem',
        padding: '2rem',
        border: '1px solid var(--outline)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem'
      }} className="fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontSize: '1.5rem' }}>
                warning
              </span>
              {isRetailMode ? 'Critical Stockout Resolution Desk' : 'Critical Stockout Resolution Desk'}
            </h3>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', margin: 0, marginTop: '0.25rem' }}>
              {(() => {
                const count = products.filter(p => p.stock_level <= 15).length;
                return isRetailMode 
                  ? `Growing list of ${count} critical stockouts requiring immediate manager attention` 
                  : `Triage console for ${count} high-priority stockout items with direct manual restock override`;
              })()}
            </p>
          </div>
        </div>

        <div style={{
          overflowX: 'auto',
          border: '1px solid var(--outline)',
          borderRadius: '0.75rem',
          background: '#040406',
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--outline)', background: 'rgba(255, 255, 255, 0.02)' }}>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>SKU ID</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Product Name</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Category</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Stock Left</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Daily Sales</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Weekly Restock Order</th>
                <th style={{ padding: '1rem', fontWeight: 800, color: 'var(--on-surface-variant)', fontSize: '0.75rem', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const stockouts = products.filter(p => p.stock_level <= 15)
                  .sort((a, b) => a.stock_level - b.stock_level || b.avg_daily_sales - a.avg_daily_sales);

                if (stockouts.length === 0) {
                  return (
                    <tr>
                      <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'var(--secondary)', fontWeight: 700 }}>
                        🎉 Zero critical stockouts! All store shelves fully supplied.
                      </td>
                    </tr>
                  );
                }

                return stockouts.map((p) => {
                  const leanCover = Math.max(10, Math.ceil((p.avg_daily_sales || 5) * 1));
                  const standardCover = Math.max(30, Math.ceil((p.avg_daily_sales || 5) * 7));
                  const surgeCover = Math.max(80, Math.ceil((p.avg_daily_sales || 5) * 14));
                  
                  const activeQty = customQuantities[p.product_id] !== undefined ? customQuantities[p.product_id] : standardCover;
                  const isReplenishing = replenishingSku === p.product_id;

                  return (
                    <tr key={p.product_id} style={{ borderBottom: '1px solid var(--outline)', transition: 'background 0.2s' }} className="stockout-row">
                      <td style={{ padding: '1rem', fontWeight: 800, color: 'var(--primary)' }}>#{p.product_id}</td>
                      <td style={{ padding: '1rem', color: 'white', fontWeight: 600 }}>{p.product_name}</td>
                      <td style={{ padding: '1rem', color: 'var(--on-surface-variant)' }}>{p.category}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{
                          background: p.stock_level === 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: p.stock_level === 0 ? 'var(--error)' : 'var(--accent)',
                          padding: '0.25rem 0.6rem',
                          borderRadius: '0.375rem',
                          fontWeight: 800,
                          fontSize: '0.75rem'
                        }}>
                          {p.stock_level} units
                        </span>
                      </td>
                      <td style={{ padding: '1rem', color: 'white', fontFamily: 'monospace' }}>
                        {(p.avg_daily_sales || 0).toFixed(1)} units/day
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', fontWeight: 700 }}>+</span>
                          <input 
                            type="number"
                            min="1"
                            value={activeQty}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 0;
                              setCustomQuantities(prev => ({ ...prev, [p.product_id]: val }));
                            }}
                            style={{
                              background: 'rgba(255,255,255,0.03)',
                              border: '1px solid var(--outline)',
                              borderRadius: '0.375rem',
                              padding: '0.4rem 0.6rem',
                              color: 'white',
                              fontWeight: 800,
                              width: '100px',
                              outline: 'none',
                              fontSize: '0.8125rem'
                            }}
                          />
                          <span style={{ color: 'var(--on-surface-variant)', fontSize: '0.8125rem', fontWeight: 700 }}>units</span>
                          <span style={{ fontSize: '0.625rem', color: 'var(--secondary)', marginLeft: '0.5rem', fontWeight: 800 }}>
                            (Weekly Suggested)
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '1rem', textAlign: 'right' }}>
                        <button
                          onClick={() => handleReplenish(p.product_id, activeQty)}
                          disabled={replenishingSku !== null}
                          style={{
                            background: isReplenishing ? 'rgba(16, 185, 129, 0.2)' : 'rgba(59, 130, 246, 0.1)',
                            border: isReplenishing ? '1px solid var(--secondary)' : '1px solid rgba(59, 130, 246, 0.4)',
                            color: isReplenishing ? 'var(--secondary)' : 'var(--primary)',
                            borderRadius: '0.5rem',
                            padding: '0.5rem 1rem',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            cursor: replenishingSku !== null ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                          onMouseEnter={e => { if (replenishingSku === null) { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                          onMouseLeave={e => { if (replenishingSku === null) { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'; e.currentTarget.style.transform = 'translateY(0)'; } }}
                        >
                          {isReplenishing ? (
                            <>
                              <span className="material-symbols-outlined" style={{ fontSize: '0.9rem', animation: 'spin 1s linear infinite' }}>sync</span>
                              Refilling...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined" style={{ fontSize: '0.9rem' }}>bolt</span>
                              Replenish
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic SKU Inventory Deep Analytics (Manager's Secret Panel) */}
      {productData && (
        <div style={{
          background: 'var(--surface-container-high)',
          borderRadius: '1.25rem',
          padding: '2.5rem',
          border: '1px solid rgba(168, 85, 247, 0.2)',
          boxShadow: '0 15px 45px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '2rem'
        }} className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.25rem' }}>
                {isRetailMode ? 'Product Shelf Deep Diagnostics' : 'SKU Deep Inventory Analytics'}
              </h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', margin: 0 }}>
                {isRetailMode ? 'Dynamic shelf stats calculated by our virtual AI analysts' : 'Dynamic inventory logistics parameters computed by the supervisor swarm'}
              </p>
            </div>
            <div style={{
              background: 'rgba(168, 85, 247, 0.1)',
              color: 'var(--tertiary)',
              padding: '0.4rem 0.8rem',
              borderRadius: '0.5rem',
              fontSize: '0.625rem',
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {isRetailMode ? 'AI Assistant Insight' : 'Supervisor Insight'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
            {/* KPI 1: Stock Turnover Index (STI) */}
            {(() => {
              const stock = productData.insights?.analyst?.stock_level || 50;
              const ads = productData.insights?.analyst?.avg_daily_sales || 2.5;
              const sti = (ads * 30) / (stock || 1);
              let label = isRetailMode ? 'Perfect Sales Speed' : 'Optimal Turnover';
              let color = 'var(--secondary)';
              if (sti > 2.0) {
                label = isRetailMode ? 'Fast Selling (High Outflow)' : 'Fast-Moving / High Outflow';
                color = 'var(--primary)';
              } else if (sti < 0.5) {
                label = isRetailMode ? 'Sleeping Stock (Wasting Cash)' : 'Stagnant / Dead Stock';
                color = 'var(--error)';
              }
              return (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
                    {isRetailMode ? 'Sales-to-Shelf Speed (STI)' : 'Stock Turnover Index (STI)'}
                  </span>
                  <div style={{ fontSize: '1.75rem', fontWeight: 900, color: color, marginBottom: '0.25rem' }}>{sti.toFixed(2)}</div>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'white' }}>{label}</span>
                </div>
              );
            })()}

            {/* KPI 2: Stock Coverage Days */}
            {(() => {
              const stock = productData.insights?.analyst?.stock_level || 50;
              const ads = productData.insights?.analyst?.avg_daily_sales || 2.5;
              const coverage = stock / (ads || 1);
              let label = isRetailMode ? 'Healthy Buffer' : 'Healthy Stock Coverage';
              let color = 'var(--secondary)';
              if (coverage <= 7) {
                label = isRetailMode ? 'Danger of Empty Shelves' : 'Critical Stockout Risk during Lead Time';
                color = 'var(--error)';
              } else if (coverage > 30) {
                label = isRetailMode ? 'Wasting Space in Storage' : 'Excess Storage Overhead Capital';
                color = 'var(--accent)';
              }
              return (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
                    {isRetailMode ? 'Safety Buffer Window' : 'Stock Coverage Days'}
                  </span>
                  <div style={{ fontSize: '1.75rem', fontWeight: 900, color: color, marginBottom: '0.25rem' }}>{Math.round(coverage)} Days</div>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'white' }}>{label}</span>
                </div>
              );
            })()}

            {/* KPI 3: Expiry Wastage exposure */}
            {(() => {
              const loss = productData.insights?.inventory?.profit_leak?.overstock_loss_value || 0;
              const isSafe = loss < 50;
              return (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
                    {isRetailMode ? 'Freshness Spoilage Risk' : 'Wastage Exposure Value'}
                  </span>
                  <div style={{ fontSize: '1.75rem', fontWeight: 900, color: isSafe ? 'var(--secondary)' : 'var(--error)', marginBottom: '0.25rem' }}>₹{loss.toFixed(2)}</div>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'white' }}>{isSafe ? (isRetailMode ? 'Safe Freshness' : 'Low Expiry Risk') : (isRetailMode ? 'Needs Clearance Discount' : 'High Markdown Target')}</span>
                </div>
              );
            })()}

            {/* KPI 4: Monthly Margin Yield */}
            {(() => {
              const margin = productData.insights?.analyst?.profit_margin_pct || 15.0;
              const revenue = productData.revenue_per_product || 0;
              const yieldVal = Math.max(0, revenue * (margin / 100.0));
              return (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.25rem', borderRadius: '1rem', border: '1px solid var(--outline)' }}>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.5rem' }}>
                    {isRetailMode ? 'Monthly Net Profit' : 'Monthly Margin Yield'}
                  </span>
                  <div style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--tertiary)', marginBottom: '0.25rem' }}>₹{yieldVal.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'white' }}>{isRetailMode ? 'Your Net Profit Take-Home' : 'Estimated Net SKU Profit'}</span>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Card 3: Live System Operations Stream */}
      <div style={{
        background: 'var(--surface-container)',
        borderRadius: '1.25rem',
        padding: '2rem',
        border: '1px solid var(--outline)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'white' }}>
            {isRetailMode ? 'Live Store Operations Log' : 'Live System Operations Log'}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: 'var(--secondary)',
              boxShadow: '0 0 10px var(--secondary)'
            }}></span>
            <span style={{ fontSize: '0.625rem', fontWeight: 900, textTransform: 'uppercase', color: 'var(--on-surface-variant)' }}>
              {isRetailMode ? 'Live Monitor Active' : 'Live Stream Connected'}
            </span>
          </div>
        </div>

        <div style={{
          background: '#040406',
          border: '1px solid var(--outline)',
          borderRadius: '0.75rem',
          padding: '1.5rem',
          fontFamily: 'monospace',
          fontSize: '0.8125rem',
          lineHeight: '1.6',
          height: '220px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          scrollbarWidth: 'none'
        }}>
          {alertLog.map((log, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.02)', paddingBottom: '0.5rem' }}>
              <span style={{ color: 'var(--primary)', fontWeight: 700 }}>[{log.time}]</span>
              <span style={{ color: '#e2e8f0' }}>{log.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Embedded CSS Animations */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.65; }
        }
      `}</style>

    </div>
  );
};

export default ManagerConsole;
