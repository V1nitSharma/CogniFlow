import React, { useState, useEffect } from 'react';
import { usePipeline, useGlobalReport, useProducts, useComboBundles } from './hooks/useApi';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import HeroSection from './components/HeroSection';
import AgentGrid from './components/AgentGrid';
import DemandChart from './components/DemandChart';
import BottomStats from './components/BottomStats';
import PipelineLogs from './components/PipelineLogs';
// Removed Login component import
import AboutPanel from './components/AboutPanel';
import Recommendations from './components/Recommendations';
import ReportsSection from './components/ReportsSection';
import ManagerConsole from './components/ManagerConsole';
import StoreOverview from './components/StoreOverview';
import Chatbot from './components/Chatbot';
import PromotionsPanel from './components/PromotionsPanel';
import BusinessAnalyst from './components/BusinessAnalyst';
import axios from 'axios';

const App = () => {
  const [user, setUser] = useState({
    name: "System Admin",
    email: "admin@cogniflow.local",
    picture: "https://ui-avatars.com/api/?name=System+Admin&background=6366f1&color=fff"
  });
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [granularity, setGranularity] = useState('daily'); 
  const [activePage, setActivePage] = useState('Intelligence');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isRetailMode, setIsRetailMode] = useState(false); // Global Retail English Mode toggle
  const [liveTransactions, setLiveTransactions] = useState([
    {
      id: 1,
      timestamp: new Date(Date.now() - 45000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      event: 'sale',
      product_id: 1024,
      product_name: "Amul Taaza Fresh Toned Milk 1L",
      category: "Dairy",
      transacted_qty: 2,
      new_stock: 45,
      revenue: 148.00,
      margin: 15
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 120000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      event: 'sale',
      product_id: 3045,
      product_name: "Fortune Refined Mustard Oil 1L",
      category: "Grocery",
      transacted_qty: 1,
      new_stock: 72,
      revenue: 175.00,
      margin: 12
    },
    {
      id: 3,
      timestamp: new Date(Date.now() - 250000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      event: 'restock',
      product_id: 5012,
      product_name: "Cadbury Dairy Milk Silk Chocolate",
      category: "Snacks",
      added_qty: 50,
      new_stock: 120
    },
    {
      id: 4,
      timestamp: new Date(Date.now() - 400000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      event: 'sale',
      product_id: 2088,
      product_name: "Tropicana 100% Orange Juice 1L",
      category: "Beverages",
      transacted_qty: 3,
      new_stock: 14,
      revenue: 387.00,
      margin: 21
    },
    {
      id: 5,
      timestamp: new Date(Date.now() - 600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      event: 'sale',
      product_id: 1042,
      product_name: "Britannia Marie Gold Biscuits 250g",
      category: "Bakery",
      transacted_qty: 4,
      new_stock: 98,
      revenue: 120.00,
      margin: 18
    }
  ]);
  
  const { data: pipelineData, loading: pipelineLoading, refetch } = usePipeline(selectedProductId, granularity);
  const { products, refetch: refetchProducts } = useProducts();
  const { report: globalReport, loading: globalLoading, refetch: refetchGlobal } = useGlobalReport();
  const { bundles: comboBundles, refetch: refetchBundles } = useComboBundles();

  // Automatic Store polling interval - Refreshes all metrics every 1 minute
  useEffect(() => {
    const interval = setInterval(() => {
      console.log('1-Minute Auto Refresh: Syncing all store inventory parameters...');
      refetchGlobal();
      refetchProducts();
      refetchBundles();
      if (selectedProductId) {
        refetch();
      }
    }, 60000); // 1 minute (60 seconds)
    return () => clearInterval(interval);
  }, [selectedProductId, refetchGlobal, refetchProducts, refetchBundles, refetch]);

  // Listen to Server-Sent Events (SSE) live stream to automatically sync dashboard metrics in real-time
  useEffect(() => {
    const sse = new EventSource(`http://${window.location.hostname}:8000/api/realtime/stream`);
    sse.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.event === 'sale' || payload.event === 'restock') {
          console.log('Live operation event sensed! Syncing all dashboard indexes...');
          refetchGlobal();
          refetchProducts();
          refetchBundles();
          if (selectedProductId) {
            refetch();
          }

          // Prepend the new live event to the transactions feed
          const newTx = {
            id: Date.now() + Math.random(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            event: payload.event,
            ...payload.data
          };
          setLiveTransactions(prev => [newTx, ...prev].slice(0, 30));
        }
      } catch (err) {
        console.error('SSE Live Stream Event Error:', err);
      }
    };
    return () => sse.close();
  }, [selectedProductId, refetchGlobal, refetchProducts, refetchBundles, refetch]);

  const handleSelectRandomProduct = () => {
    if (products.length > 0) {
      const randomProd = products[Math.floor(Math.random() * products.length)];
      setSelectedProductId(randomProd.product_id);
    }
  };

  // Auth check bypassed

  const renderContent = () => {
    switch (activePage) {
      case 'Agents':
        return (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            <AboutPanel isRetailMode={isRetailMode} />
            <AgentGrid data={pipelineData} loading={pipelineLoading} isRetailMode={isRetailMode} />
            <PipelineLogs data={pipelineData} loading={pipelineLoading} />
          </div>
        );
      case 'Reports':
        return (
          <div className="fade-in">
            <ReportsSection data={pipelineData} loading={pipelineLoading} isRetailMode={isRetailMode} granularity={granularity} />
          </div>
        );
      case 'Manager':
        return (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            <ManagerConsole 
              selectedProductId={selectedProductId} 
              isRetailMode={isRetailMode}
              products={products}
              onRefetch={() => {
                refetch();
                refetchProducts();
                refetchGlobal();
              }} 
            />
            <PromotionsPanel 
              bundles={comboBundles} 
              products={products} 
              isRetailMode={isRetailMode} 
            />
          </div>
        );
      case 'Business Analyst':
        return (
          <div className="fade-in">
            <BusinessAnalyst isRetailMode={isRetailMode} />
          </div>
        );
      case 'Intelligence':
      default:
        if (!selectedProductId) {
          return (
            <StoreOverview 
              report={globalReport} 
              loading={globalLoading} 
              isRetailMode={isRetailMode}
              onSelectRandomProduct={handleSelectRandomProduct} 
              products={products}
              bundles={comboBundles}
              liveTransactions={liveTransactions}
              onRefetch={() => {
                refetchGlobal();
                refetchProducts();
              }}
            />
          );
        }

        const analystInfo = pipelineData?.insights?.analyst || {};

        return (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '4rem' }}>
            {/* Hero Section */}
            <HeroSection 
              data={pipelineData} 
              loading={pipelineLoading} 
              isRetailMode={isRetailMode}
              onProductChange={setSelectedProductId} 
            />

            {/* State B: Product Metadata Banner */}
            <div className="glass-panel" style={{
              padding: '1.75rem 2.5rem',
              borderRadius: '1.75rem',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              background: 'rgba(10, 10, 12, 0.6)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '2rem',
              boxShadow: 'var(--shadow-base)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.625rem', fontWeight: 900, background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)', padding: '0.2rem 0.6rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                    SKU #{pipelineData?.product_id || selectedProductId}
                  </span>
                  <span style={{ fontSize: '0.625rem', fontWeight: 900, background: analystInfo.is_organic ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.06)', color: analystInfo.is_organic ? 'var(--secondary)' : 'var(--on-surface-variant)', padding: '0.2rem 0.6rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                    {analystInfo.is_organic ? (isRetailMode ? 'Fresh Organic' : 'Organic Segment') : (isRetailMode ? 'Standard Shelf' : 'Standard Segment')}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 900, color: 'white', margin: 0, letterSpacing: '-0.02em' }}>
                  {pipelineData?.product_name || 'Loading SKU...'}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '2.5rem', flexWrap: 'wrap' }}>
                <div>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Category</span>
                  <span style={{ fontSize: '1.0rem', fontWeight: 850, color: 'white' }}>{analystInfo.category || 'General'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Brand</span>
                  <span style={{ fontSize: '1.0rem', fontWeight: 850, color: 'white' }}>{analystInfo.brand || 'Generic'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Shelf Life</span>
                  <span style={{ fontSize: '1.0rem', fontWeight: 850, color: 'white' }}>{analystInfo.shelf_life_days ? `${analystInfo.shelf_life_days} Days` : '--'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>Weight & Pack</span>
                  <span style={{ fontSize: '1.0rem', fontWeight: 850, color: 'white' }}>
                    {analystInfo.weight_g ? `${analystInfo.weight_g}g` : ''} {analystInfo.weight_g && analystInfo.packaging_type ? '•' : ''} {analystInfo.packaging_type || 'Standard'}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>{isRetailMode ? 'Selling Price' : 'Standard Retail Price'}</span>
                  <span style={{ fontSize: '1.0rem', fontWeight: 900, color: 'var(--secondary)' }}>₹{pipelineData?.unit_price?.toFixed(2) || '0.00'}</span>
                </div>
              </div>
            </div>

            {/* Demand Chart */}
            <DemandChart 
              data={pipelineData} 
              loading={pipelineLoading} 
              granularity={granularity}
              isRetailMode={isRetailMode}
              onGranularityChange={setGranularity}
            />

            {/* Bottom Stats */}
            <BottomStats data={pipelineData} loading={pipelineLoading} isRetailMode={isRetailMode} />

            {/* GNN Synergy Recommendations */}
            <Recommendations data={pipelineData} loading={pipelineLoading} isRetailMode={isRetailMode} />
          </div>
        );
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--background)', color: 'white' }}>
      {/* Sidebar Navigation */}
      <Sidebar 
        selectedProductId={selectedProductId} 
        onProductChange={setSelectedProductId}
        activePage={activePage}
        onPageChange={setActivePage}
        user={user}
        onLogout={() => {
          localStorage.removeItem('cogniflow_user');
          setUser(null);
          setIsAuthenticated(false);
        }}
      />

      {/* Main Orchestration Layer */}
      <main style={{ marginLeft: '18rem', flex: 1, minHeight: '100vh', position: 'relative', display: 'flex', flexDirection: 'column' }}>
        {/* Global Control Bar */}
        <TopBar 
          selectedProductId={selectedProductId} 
          onProductChange={setSelectedProductId} 
          isRetailMode={isRetailMode}
          setIsRetailMode={setIsRetailMode}
        />

        {/* Viewport Content */}
        <div style={{
          padding: '8rem 3rem 4rem',
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          flex: 1
        }}>
          {renderContent()}
        </div>

        {/* Operational Footer */}
        <footer style={{
          padding: '4rem 3rem',
          borderTop: '1px solid var(--outline)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '1440px',
          width: '100%',
          margin: '0 auto',
          opacity: 0.5
        }}>
          <div style={{ display: 'flex', gap: '2.5rem' }}>
            {['Privacy Protocol', 'System Terms', 'API documentation'].map((link) => (
              <a
                key={link}
                href="#"
                onClick={(e) => e.preventDefault()}
                style={{
                  fontSize: '0.625rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.15em',
                  color: 'white',
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'white'}
              >
                {link}
              </a>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
             <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--secondary)', boxShadow: '0 0 8px var(--secondary)' }}></div>
             <span style={{ fontSize: '0.625rem', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
               Network Status: Operational
             </span>
          </div>
        </footer>
      </main>

      {/* Interactive Command Hub (Toggles AI Chatbot) */}
      <div style={{ position: 'fixed', bottom: '2.5rem', right: '2.5rem', zIndex: 110 }}>
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          style={{
            width: '4rem',
            height: '4rem',
            background: isChatOpen ? 'var(--error)' : 'var(--primary)',
            color: 'white',
            borderRadius: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            cursor: 'pointer',
            boxShadow: isChatOpen ? '0 15px 35px rgba(239, 68, 68, 0.4)' : '0 15px 35px var(--primary-glow)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = isChatOpen ? 'translateY(-5px)' : 'translateY(-5px) rotate(90deg)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0) rotate(0deg)';
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '2rem', fontWeight: 900 }}>
            {isChatOpen ? 'close' : 'chat'}
          </span>
        </button>
      </div>

      {/* AI Store Assistant Drawer */}
      <Chatbot 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        globalReport={globalReport} 
        selectedProductData={pipelineData} 
        products={products}
      />
    </div>
  );
};

export default App;
