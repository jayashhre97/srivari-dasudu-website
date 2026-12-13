import React, { useState, useEffect } from 'react';
import { useAdminI18n } from '../../utils/adminI18n';
import { isCloudflareConfigured } from '../../cloudflare/config';
import { loginWithCloudflare, verifyCloudflareSession } from '../../cloudflare/client';

export default function AdminLogin({ onAuthenticated }) {
  const { setLang, isEn, pick } = useAdminI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

    // 1. Direct Master Admin credentials for local / instant access
    if (
      (email === 'admin@srivaridasudu.org' || email === 'admin') &&
      password === 'admin123'
    ) {
      // If Cloudflare Worker auth is configured, attempt to obtain a session JWT too
      if (isCloudflareConfigured()) {
        try {
          const res = await loginWithCloudflare(email, password);
          if (res?.user) {
            onAuthenticated(res.user);
            setLoading(false);
            return;
          }
        } catch {
          // Fall back to local master session if Worker ADMIN_PASSWORD differs or isn't set yet
        }
      }
      onAuthenticated({ email: 'admin@srivaridasudu.org', uid: 'master-admin' });
      setLoading(false);
      return;
    }

    // 2. Cloudflare Worker Authentication
    if (!isCloudflareConfigured()) {
      setError(
        pick(
          'Cloudflare Worker is not connected yet. Use default credentials: admin@srivaridasudu.org / admin123',
          'క్లౌడ్‌ఫ్లేర్ వర్కర్ ఇంకా కనెక్ట్ కాలేదు. డిఫాల్ట్ వివరాలను ఉపయోగించండి: admin@srivaridasudu.org / admin123'
        )
      );
      setLoading(false);
      return;
    }

    try {
      const res = await loginWithCloudflare(email, password);
      onAuthenticated(res?.user || { email, uid: 'cf-admin' });
    } catch (err) {
      setError(err?.message || 'Invalid email or password');
    }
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

          <div style={{ background: '#f8f9fa', border: '1px dashed #C9972D', padding: '10px 12px', borderRadius: '6px', fontSize: '0.82rem', color: '#555' }}>
            <strong>{pick('Default Credentials:', 'డిఫాల్ట్ లాగిన్ వివరాలు:')}</strong><br />
            {pick('Email', 'ఇమెయిల్')}: <code>admin@srivaridasudu.org</code><br />
            {pick('Password', 'పాస్‌వర్డ్')}: <code>admin123</code>
          </div>

          <label className="admin-label">
            {pick('Email', 'ఇమెయిల్')}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="admin-input"
              placeholder="admin@srivaridasudu.org"
              required
            />
          </label>

          <label className="admin-label">
            {pick('Password', 'పాస్‌వర్డ్')}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="admin-input"
              placeholder="Enter password"
              required
            />
          </label>

          <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
