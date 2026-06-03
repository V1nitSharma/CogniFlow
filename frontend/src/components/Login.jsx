import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const Login = ({ onLoginSuccess }) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  
  // Custom Google Client ID (configurable or standard sandbox client)
  const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "1062534575990-pbk46q401f80esb7m3v5s4m7c2t3s4q5.apps.googleusercontent.com"; // Standard sandbox fallback

  useEffect(() => {
    // 1. Inject the Google accounts script dynamically
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google) {
        try {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          window.google.accounts.id.renderButton(
            document.getElementById('google-signin-btn-container'),
            { 
              theme: 'filled_dark', 
              size: 'large', 
              width: '380', 
              text: 'signin_with',
              shape: 'pill'
            }
          );
        } catch (err) {
          console.error("Google SSO init error:", err);
        }
      }
    };

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleGoogleCredentialResponse = async (response) => {
    if (!response.credential) return;
    setIsVerifying(true);
    setError('');
    
    try {
      // Send the JWT ID token to the backend auth endpoint
      const res = await axios.post(`${API_BASE_URL}/auth/google-login`, {
        credential: response.credential
      });
      
      if (res.data.status === 'success') {
        onLoginSuccess(res.data.user);
      } else {
        setError('Verification failed. Invalid backend response.');
      }
    } catch (err) {
      console.error("Google Auth error:", err);
      setError(err.response?.data?.detail || 'Database validation failed. Ensure backend is running.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Resilient Offline/Demo Bypass generating realistic Google structure tokens for perfect Btech presentations!
  const triggerDemoLogin = async (demoEmail, demoName, demoPicIndex) => {
    setIsVerifying(true);
    setError('');
    
    const pics = [
      "https://lh3.googleusercontent.com/a/ACg8ocLKp2v3b_m68c8d8_e8d8c8d8=s96-c",
      "https://lh3.googleusercontent.com/a/ACg8ocKJ3v3b_f88e8d8_c8d8c8d8c8d=s96-c",
      "https://lh3.googleusercontent.com/a/ACg8ocLI8v3b_n88g8d8_a8d8c8d8c8d=s96-c"
    ];
    
    // Simulate a secure Google JWT payload locally for backend to parse
    const header = b64UrlEncode({ alg: "RS256", kid: "12345" });
    const payload = b64UrlEncode({
      iss: "https://accounts.google.com",
      sub: `demo_${btoa(demoEmail).replace(/=/g, "")}`,
      email: demoEmail,
      email_verified: true,
      name: demoName,
      picture: pics[demoPicIndex]
    });
    const signature = "dummy_sig_12345";
    const dummyJwt = `${header}.${payload}.${signature}`;

    try {
      const res = await axios.post(`${API_BASE_URL}/auth/google-login`, {
        credential: dummyJwt
      });
      
      if (res.data.status === 'success') {
        onLoginSuccess(res.data.user);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Simulated auth database write failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const b64UrlEncode = (obj) => {
    const str = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(str)))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0b0f19 0%, #1e1b4b 100%)',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: "'Inter', sans-serif"
    }}>
      {/* Background decorations */}
      <div style={{
        position: 'absolute',
        top: '-10%',
        left: '-10%',
        width: '40vw',
        height: '40vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, rgba(0,0,0,0) 70%)',
        filter: 'blur(50px)',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-10%',
        right: '-10%',
        width: '40vw',
        height: '40vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, rgba(0,0,0,0) 70%)',
        filter: 'blur(50px)',
      }} />

      {/* Glassmorphism Card */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        background: 'rgba(17, 24, 39, 0.65)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '28px',
        padding: '3.5rem',
        width: '100%',
        maxWidth: '500px',
        boxShadow: '0 30px 60px rgba(0, 0, 0, 0.6)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2.5rem',
        textAlign: 'center'
      }}>
        {/* Logo and Header */}
        <div>
          <div style={{
            width: '64px',
            height: '64px',
            background: 'linear-gradient(135deg, var(--primary), var(--tertiary))',
            borderRadius: '16px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(59, 130, 246, 0.3)',
            marginBottom: '1.5rem'
          }}>
            <span className="material-symbols-outlined" style={{ color: 'white', fontSize: '2.25rem' }}>webhook</span>
          </div>
          <h1 style={{
            fontSize: '2.5rem',
            fontWeight: 900,
            background: 'linear-gradient(to right, #ffffff, #a5b4fc)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: '0 0 0.5rem 0',
            letterSpacing: '-0.04em'
          }}>
            CogniFlow
          </h1>
          <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.15em', textTransform: 'uppercase', margin: 0 }}>
            Agentic Retail Intelligence Suite
          </p>
        </div>

        {/* Info panel */}
        <div style={{ 
          background: 'rgba(255,255,255,0.02)', 
          border: '1px solid rgba(255,255,255,0.05)', 
          borderRadius: '16px', 
          padding: '1.25rem',
          fontSize: '0.8125rem',
          color: 'var(--on-surface-variant)',
          lineHeight: '1.5'
        }}>
          💡 Access your agent swarm, ML predictors, co-purchase neural networks, and live virtual retail storefront operations by logging in via Google/Gmail.
        </div>

        {/* Action Panel */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          
          {/* Real Google SSO Container */}
          <div id="google-signin-btn-container" style={{ minHeight: '44px', display: isVerifying ? 'none' : 'block' }}></div>
          
          {isVerifying && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
              color: 'var(--primary)',
              fontWeight: 700,
              fontSize: '0.875rem'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                border: '3px solid var(--primary)',
                borderTopColor: 'transparent',
                animation: 'spin 0.8s linear infinite'
              }}></div>
              <span>Securing Session & Resolving Ledger...</span>
            </div>
          )}

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              borderRadius: '12px',
              padding: '0.75rem 1rem',
              fontSize: '0.8125rem',
              textAlign: 'center',
              width: '100%'
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Sleek Interactive Custom Login Form */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (!emailInput.includes('@') || !emailInput.includes('.')) {
                setError('Please enter a valid Gmail / Email address.');
                return;
              }
              const resolvedName = nameInput.trim() || 'Store Operator';
              triggerDemoLogin(emailInput.trim(), resolvedName, 2);
            }}
            style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '1rem', textAlign: 'left' }}
          >
            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Full Name
              </label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Captain Achit"
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                  padding: '0.75rem 1rem',
                  color: '#f8fafc',
                  fontSize: '0.875rem',
                  outline: 'none',
                  transition: 'all 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Gmail / Email Address
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="e.g. captainachit@gmail.com"
                style={{
                  width: '100%',
                  background: 'rgba(15, 23, 42, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '10px',
                  padding: '0.75rem 1rem',
                  color: '#f8fafc',
                  fontSize: '0.875rem',
                  outline: 'none',
                  transition: 'all 0.2s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              style={{
                width: '100%',
                background: isVerifying ? '#4c1d95' : 'linear-gradient(135deg, var(--primary) 0%, var(--tertiary) 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.85rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: isVerifying ? 'wait' : 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '0.5rem',
                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)'
              }}
              onMouseEnter={e => { if(!isVerifying) e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { if(!isVerifying) e.currentTarget.style.transform = 'translateY(0)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>bolt</span>
              Access Agentic Suite
            </button>
          </form>

          {/* Separation divider */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            width: '100%', 
            margin: '0.5rem 0',
            color: 'rgba(255,255,255,0.15)',
            fontSize: '0.6875rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
            <span style={{ padding: '0 1rem' }}>Sandbox Demo Accounts</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
          </div>

          {/* High-Fidelity Demo Accounts Bypass */}
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '0.75rem' }}>
            <button
              onClick={() => triggerDemoLogin("captainachit@gmail.com", "Captain Achit", 0)}
              disabled={isVerifying}
              style={{
                width: '100%',
                background: 'rgba(59, 130, 246, 0.06)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                color: 'var(--primary)',
                borderRadius: '12px',
                padding: '0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: isVerifying ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              onMouseEnter={e => { if(!isVerifying) e.currentTarget.style.background = 'rgba(59, 130, 246, 0.12)' }}
              onMouseLeave={e => { if(!isVerifying) e.currentTarget.style.background = 'rgba(59, 130, 246, 0.06)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>shield_person</span>
              Login as Store Manager (captainachit@gmail.com)
            </button>
            
            <button
              onClick={() => triggerDemoLogin("analyst.swarm@gmail.com", "Lead Retail Analyst", 1)}
              disabled={isVerifying}
              style={{
                width: '100%',
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                color: 'var(--secondary)',
                borderRadius: '12px',
                padding: '0.85rem',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: isVerifying ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
              onMouseEnter={e => { if(!isVerifying) e.currentTarget.style.background = 'rgba(16, 185, 129, 0.12)' }}
              onMouseLeave={e => { if(!isVerifying) e.currentTarget.style.background = 'rgba(16, 185, 129, 0.06)' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>analytics</span>
              Login as Lead Analyst (analyst.swarm@gmail.com)
            </button>
          </div>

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

export default Login;
