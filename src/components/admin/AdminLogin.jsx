import React, { useState, useEffect } from 'react';
import { useAdminI18n } from '../../utils/adminI18n';
import { isCloudflareConfigured } from '../../cloudflare/config';
import { loginWithCloudflare, verifyCloudflareSession } from '../../cloudflare/client';
import { authenticateAdmin } from '../../utils/adminAuthService';

export default function AdminLogin({ onAuthenticated }) {
  const { setLang, isEn, pick } = useAdminI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    async function verifyExisting() {
      if (isCloudflareConfigured()) {
        const user = await verifyCloudflareSession();
        if (active && user) {
          onAuthenticated(user);
          return;
        }
      }
      if (active) setChecking(false);
    }
    verifyExisting();
    return () => {
      active = false;
    };
  }, [onAuthenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // 1. Authenticate against Primary Master Admin or Added Admins (Cloudflare D1 + localStorage)
    const authRes = await authenticateAdmin(email, password);
    if (authRes.ok && authRes.user) {
      if (isCloudflareConfigured()) {
        try {
          await loginWithCloudflare(email, password);
        } catch {
          // Master/added admin session continues even if Worker ADMIN_PASSWORD secret differs
        }
      }
      onAuthenticated(authRes.user);
      setLoading(false);
      return;
    }

    // 2. Fallback: Cloudflare Worker direct authentication (if configured with Worker secret)
    if (isCloudflareConfigured()) {
      try {
        const res = await loginWithCloudflare(email, password);
        if (res?.user) {
          onAuthenticated(res.user);
          setLoading(false);
          return;
        }
      } catch {
        // fall through to invalid credentials message
      }
    }

    setError(
      pick(
        'Invalid email or password.',
        'తప్పు ఇమెయిల్ లేదా పాస్‌వర్డ్.'
      )
    );
    setLoading(false);
  };

  if (checking) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <p style={{ textAlign: 'center' }}>
            {pick('Checking authentication...', 'ప్రామాణీకరణను తనిఖీ చేస్తోంది...')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-login-wrap">
      <div className="admin-login-card">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <div style={{ display: 'inline-flex', background: '#FFF8E9', border: '1px solid #C9972D', borderRadius: 999, padding: 2, gap: 2 }}>
            <button
              type="button"
              onClick={() => setLang('en')}
              style={{ padding: '3px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700, border: 'none', cursor: 'pointer', background: isEn ? '#073B2A' : 'transparent', color: isEn ? '#FFF8E9' : '#073B2A' }}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('te')}
              style={{ padding: '3px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700, border: 'none', cursor: 'pointer', background: !isEn ? '#073B2A' : 'transparent', color: !isEn ? '#FFF8E9' : '#073B2A' }}
            >
              తెలుగు
            </button>
          </div>
        </div>

        <div className="admin-login-header">
          <h1>{pick('🙏 Srivari Dasudu', '🙏 శ్రీవారి దాసుడు')}</h1>
          <h2>{pick('Admin Panel', 'అడ్మిన్ ప్యానెల్')}</h2>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          <a href="#/home" style={{ fontSize: '0.85rem', color: '#073B2A', textDecoration: 'none', fontWeight: 600 }}>
            {pick('Back to Main Website', 'ప్రధాన వెబ్‌సైట్‌కు వెళ్లండి')}
          </a>
        </div>

        <form onSubmit={handleLogin} className="admin-login-form">
          {error && <div className="admin-error-msg">{error}</div>}

          <label className="admin-label">
            {pick('Email', 'ఇమెయిల్')}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="admin-input"
              placeholder={pick('Enter admin email', 'అడ్మిన్ ఇమెయిల్ నమోదు చేయండి')}
              required
            />
          </label>

          <label className="admin-label">
            {pick('Password', 'పాస్‌వర్డ్')}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="admin-input"
                placeholder={pick('Enter password', 'పాస్‌వర్డ్ నమోదు చేయండి')}
                style={{ width: '100%', paddingRight: 42, margin: 0 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? pick('Hide password', 'పాస్‌వర్డ్ దాచు') : pick('Show password', 'పాస్‌వర్డ్ చూపు')}
                title={showPassword ? pick('Hide password', 'పాస్‌వర్డ్ దాచు') : pick('Show password', 'పాస్‌వర్డ్ చూపు')}
                style={{
                  position: 'absolute',
                  right: 8,
                  background: 'transparent',
                  border: 'none',
                  padding: 4,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#4F6354'
                }}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
