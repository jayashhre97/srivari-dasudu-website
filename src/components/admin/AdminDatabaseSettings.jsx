import React, { useState, useEffect } from 'react';
import {
  getCloudflareConfig,
  saveCloudflareRuntimeConfig,
  clearCloudflareRuntimeConfig,
  isCloudflareConfigured
} from '../../cloudflare/config';
import { checkCloudflareHealth } from '../../cloudflare/client';
import {
  syncAllLocalDataToCloudflare,
  pullAllDataFromCloudflare
} from '../../utils/adminDataService';
import { useAdminI18n } from '../../utils/adminI18n';

export default function AdminDatabaseSettings() {
  const { pick } = useAdminI18n();
  const [form, setForm] = useState(() => getCloudflareConfig());
  const [showSecrets, setShowSecrets] = useState(false);
  const [health, setHealth] = useState(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const runHealthCheck = async () => {
    setErrorMsg('');
    try {
      const result = await checkCloudflareHealth();
      setHealth(result);
      return result;
    } catch (err) {
      setHealth({ ok: false, configured: isCloudflareConfigured(), error: err?.message });
      setErrorMsg(err?.message || 'Could not reach Cloudflare Worker');
      return null;
    }
  };

  useEffect(() => {
    if (isCloudflareConfigured()) {
      runHealthCheck();
    }
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg('');
    setErrorMsg('');

    saveCloudflareRuntimeConfig(form);
    const result = await runHealthCheck();
    if (result?.ok) {
      setStatusMsg(pick('Cloudflare configuration saved and verified!', 'క్లౌడ్‌ఫ్లేర్ సెట్టింగ్స్ సేవ్ చేయబడి, ధృవీకరించబడ్డాయి!'));
    } else if (!form.workerUrl) {
      setStatusMsg(pick('Cleared Worker URL — running in local storage mode.', 'స్థానిక స్టోరేజ్ మోడ్‌లో నడుస్తోంది.'));
    } else {
      setStatusMsg(pick('Settings saved. Check Worker URL / health status above.', 'సెట్టింగ్స్ సేవ్ అయ్యాయి.'));
    }
    setBusy(false);
  };

  const handleReset = () => {
    clearCloudflareRuntimeConfig();
    setForm(getCloudflareConfig());
    setHealth(null);
    setErrorMsg('');
    setStatusMsg(pick('Runtime overrides cleared (using .env defaults).', 'రన్‌టైమ్ సెట్టింగ్స్ క్లియర్ చేయబడ్డాయి.'));
  };

  const handlePushAll = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg(pick('Syncing all sections to Cloudflare D1...', 'అన్ని విభాగాలను క్లౌడ్‌ఫ్లేర్ D1 కు సింక్ చేస్తోంది...'));
    try {
      const res = await syncAllLocalDataToCloudflare();
      setStatusMsg(
        pick(
          `Synced ${res.syncedCount} records to Cloudflare D1 successfully!`,
          `${res.syncedCount} రికార్డులు క్లౌడ్‌ఫ్లేర్ D1 కు విజయవంతంగా సింక్ అయ్యాయి!`
        )
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Sync failed');
      setStatusMsg('');
    }
    setBusy(false);
  };

  const handlePullAll = async () => {
    setBusy(true);
    setErrorMsg('');
    setStatusMsg(pick('Pulling latest records from Cloudflare D1...', 'క్లౌడ్‌ఫ్లేర్ D1 నుండి డేటాను పొందుతోంది...'));
    try {
      const res = await pullAllDataFromCloudflare();
      setStatusMsg(
        pick(
          `Pulled ${res.pulledCount} records from Cloudflare D1!`,
          `క్లౌడ్‌ఫ్లేర్ D1 నుండి ${res.pulledCount} రికార్డులు పొందబడ్డాయి!`
        )
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Pull failed');
      setStatusMsg('');
    }
    setBusy(false);
  };

  const statusPill = (ok, yesLabel, noLabel) => (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: 999,
        fontSize: '0.78rem',
        fontWeight: 700,
        background: ok ? '#dcfce7' : '#fef3c7',
        color: ok ? '#166534' : '#92400e',
        border: `1px solid ${ok ? '#86efac' : '#fcd34d'}`
      }}
    >
      {ok ? yesLabel : noLabel}
    </span>
  );

  return (
    <div className="admin-section-container">
      {statusMsg && <div className="admin-status-badge" style={{ marginBottom: 16 }}>{statusMsg}</div>}
      {errorMsg && <div className="admin-error-msg" style={{ marginBottom: 16 }}>{errorMsg}</div>}

      {/* Connection Status Overview */}
      <div className="admin-form-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: 0 }}>{pick('Cloudflare Database Status', 'క్లౌడ్‌ఫ్లేర్ డేటాబేస్ స్థితి')}</h3>
            <p style={{ margin: '4px 0 0', color: '#666', fontSize: '0.88rem' }}>
              {pick(
                'Connected via your Cloudflare Worker to D1 (Text DB) and R2 (Images, Payment Screenshots & Videos).',
                'D1 (టెక్స్ట్ DB) మరియు R2 (చిత్రాలు, చెల్లింపు స్క్రీన్‌షాట్లు & వీడియోలు) కోసం మీ క్లౌడ్‌ఫ్లేర్ వర్కర్‌తో కనెక్ట్ చేయబడింది.'
              )}
            </p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-outline admin-btn-sm"
            onClick={runHealthCheck}
            disabled={busy || !isCloudflareConfigured()}
          >
            {pick('Test Connection', 'కనెక్షన్ పరీక్షించండి')}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 16 }}>
          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 6 }}>
              {pick('Text Database (Cloudflare D1)', 'టెక్స్ట్ డేటాబేస్ (Cloudflare D1)')}
            </div>
            {statusPill(Boolean(health?.textDbConfigured), 'Connected (D1)', isCloudflareConfigured() ? 'Not Verified' : 'Local Fallback')}
          </div>

          <div style={{ padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 6 }}>
              {pick('Media & Video Bucket (Cloudflare R2)', 'మీడియా & వీడియో బకెట్ (Cloudflare R2)')}
            </div>
            {statusPill(Boolean(health?.r2Configured), 'R2 Ready (Images & Videos)', 'Pending Binding')}
          </div>
        </div>
      </div>

      {/* API Keys Form */}
      <form onSubmit={handleSave} className="admin-form-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{pick('API Keys & Endpoint Configuration', 'API కీలు & ఎండ్‌పాయింట్ సెట్టింగ్స్')}</h3>
          <button
            type="button"
            className="admin-btn admin-btn-sm admin-btn-outline"
            onClick={() => setShowSecrets((s) => !s)}
          >
            {showSecrets ? pick('Hide Keys', 'కీలు దాచు') : pick('Show Keys', 'కీలు చూపించు')}
          </button>
        </div>

        <div className="admin-form-row">
          <div className="admin-form-group">
            <label>Cloudflare Worker API URL (D1 + R2 Backend):</label>
            <input
              type="url"
              value={form.workerUrl || ''}
              onChange={(e) => setForm({ ...form, workerUrl: e.target.value })}
              placeholder="https://srivari-dasudu-api.your-subdomain.workers.dev"
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label>Cloudflare D1 Database ID (Text DB UUID):</label>
            <input
              type="text"
              value={form.d1DatabaseId || ''}
              onChange={(e) => setForm({ ...form, d1DatabaseId: e.target.value })}
              placeholder="4ff9943c-17c5-41b1-b79b-ffa04cd49abb"
              className="admin-input"
            />
          </div>
        </div>

        <div className="admin-form-row">
          <div className="admin-form-group">
            <label>Text Database & Media API Key:</label>
            <input
              type={showSecrets ? 'text' : 'password'}
              value={form.textApiKey || ''}
              onChange={(e) => setForm({ ...form, textApiKey: e.target.value })}
              placeholder="Paste Text DB API Key"
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label>R2 Public Media URL (Optional):</label>
            <input
              type="text"
              value={form.r2PublicUrl || ''}
              onChange={(e) => setForm({ ...form, r2PublicUrl: e.target.value })}
              placeholder="https://media.srivaridasudu.org"
              className="admin-input"
            />
          </div>
        </div>

        <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 4 }}>
          {pick(
            'Security tip: In production, store TEXT_DB_API_KEY as a Cloudflare Worker secret (`npx wrangler secret put TEXT_DB_API_KEY`) or in `.env`.',
            'భద్రతా సూచన: ప్రొడక్షన్‌లో TEXT_DB_API_KEY ని Cloudflare Worker సీక్రెట్‌గా లేదా `.env` లో ఉంచండి.'
          )}
        </p>

        <div className="admin-form-btns" style={{ marginTop: 14 }}>
          <button type="submit" className="admin-btn admin-btn-success" disabled={busy}>
            {pick('Save & Test Connection', 'సేవ్ చేసి పరీక్షించండి')}
          </button>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={handleReset} disabled={busy}>
            {pick('Reset to .env Defaults', '.env డిఫాల్ట్‌లకు రీసెట్ చేయండి')}
          </button>
        </div>
      </form>

      {/* Bulk Data Migration */}
      <div className="admin-form-card">
        <h3 style={{ marginTop: 0 }}>{pick('Database Sync & Initial Seeding', 'డేటాబేస్ సింక్ & సీడింగ్')}</h3>
        <p style={{ color: '#666', fontSize: '0.88rem' }}>
          {pick(
            'Push all existing website content (Homams, Remedies, Kynkara, Gouseva, Vedic School, Contact, Prices, Havanam Dates, Payments) into Cloudflare D1 with one click.',
            'ప్రస్తుత వెబ్‌సైట్ డేటా మొత్తాన్ని ఒకే క్లిక్‌తో Cloudflare D1 లోకి పంపండి.'
          )}
        </p>
        <div className="admin-form-btns">
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={handlePushAll}
            disabled={busy || !isCloudflareConfigured()}
          >
            {pick('Push All Local Data → Cloudflare D1', 'అన్ని డేటాను Cloudflare D1 కు పంపండి')}
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-outline"
            onClick={handlePullAll}
            disabled={busy || !isCloudflareConfigured()}
          >
            {pick('Pull Latest Data ← Cloudflare D1', 'Cloudflare D1 నుండి డేటాను పొందండి')}
          </button>
        </div>
      </div>
    </div>
  );
}
