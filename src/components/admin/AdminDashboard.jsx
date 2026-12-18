import React, { useState, useEffect } from 'react';
import { logoutCloudflare } from '../../cloudflare/client';
import { isCloudflareConfigured } from '../../cloudflare/config';
import { useAdminI18n } from '../../utils/adminI18n';
import AdminRecentActivities from './AdminRecentActivities';
import AdminSpiritualActivities from './AdminSpiritualActivities';
import AdminKynkara from './AdminKynkara';
import AdminKamyamu from './AdminKamyamu';
import AdminSmartam from './AdminSmartam';
import AdminPitruSeva from './AdminPitruSeva';
import AdminSmartaSeva from './AdminSmartaSeva';
import AdminRemedies from './AdminRemedies';
import AdminMuhurtham from './AdminMuhurtham';
import AdminGoseva from './AdminGoseva';
import AdminVedicSchool from './AdminVedicSchool';
import AdminContact from './AdminContact';
import AdminBookingsDashboard from './AdminBookingsDashboard';
import AdminAnalyticsDashboard from './AdminAnalyticsDashboard';
import AdminUsersManager from './AdminUsersManager';
import { setStoredSessionUser } from '../../utils/adminAuthService';

const ADMIN_SECTIONS = [
  { id: 'bookings-dashboard', label: 'Bookings Dashboard', icon: '📊' },
  { id: 'analytics', label: 'Visitor Analytics', icon: '📈' },
  { id: 'recent-activities', label: 'Recent Activities', icon: '🏠' },
  { id: 'smarta-seva', label: 'Samuhika Havanalu', icon: '🪔' },
  { id: 'kamyamu', label: 'Kamyamu Homams', icon: '🔥' },
  { id: 'pitru-seva', label: 'Pitru Seva', icon: '🕯️' },
  { id: 'smartam', label: 'Smartam Functions', icon: '📿' },
  { id: 'muhurtham', label: 'Muhurthams', icon: '🗓️' },
  { id: 'kynkara', label: 'Kynkara Prasadams', icon: '🍲' },
  { id: 'remedies', label: 'Remedies', icon: '💊' },
  { id: 'vedic-school', label: 'Vedic School', icon: '📚' },
  { id: 'goseva', label: 'Gouseva', icon: '🐄' },
  { id: 'spiritual-activities', label: 'Spiritual Activities', icon: '🕉️' },
  { id: 'contact', label: 'Contact Info', icon: '📞' },
  { id: 'manage-admins', label: 'Manage Admins', icon: '👥' }
];

const ADMIN_TAB_STORAGE_KEY = 'srivari_admin_active_section';
const VALID_SECTION_IDS = new Set(ADMIN_SECTIONS.map((s) => s.id));

function getInitialAdminSection() {
  try {
    const saved = sessionStorage.getItem(ADMIN_TAB_STORAGE_KEY);
    if (saved && VALID_SECTION_IDS.has(saved)) return saved;
  } catch {}
  return 'bookings-dashboard';
}

export default function AdminDashboard({ user }) {
  const { setLang, isEn, label, sectionLabel, pick } = useAdminI18n();
  const [activeSection, setActiveSection] = useState(getInitialAdminSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cfConnected, setCfConnected] = useState(isCloudflareConfigured);

  useEffect(() => {
    try {
      sessionStorage.setItem(ADMIN_TAB_STORAGE_KEY, activeSection);
    } catch {}
  }, [activeSection]);

  useEffect(() => {
    const syncCf = () => setCfConnected(isCloudflareConfigured());
    window.addEventListener('srivari-cf-config-updated', syncCf);
    window.addEventListener('storage', syncCf);
    return () => {
      window.removeEventListener('srivari-cf-config-updated', syncCf);
      window.removeEventListener('storage', syncCf);
    };
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem('srivari_admin_logged_in');
    try {
      sessionStorage.removeItem(ADMIN_TAB_STORAGE_KEY);
    } catch {}
    setStoredSessionUser(null);
    logoutCloudflare();
    window.location.href = '/';
    window.location.reload();
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'bookings-dashboard':
        return <AdminBookingsDashboard onNavigateSection={setActiveSection} />;
      case 'analytics':
        return <AdminAnalyticsDashboard />;
      case 'recent-activities': return <AdminRecentActivities />;
      case 'spiritual-activities': return <AdminSpiritualActivities />;
      case 'kynkara': return <AdminKynkara />;
      case 'kamyamu': return <AdminKamyamu />;
      case 'smartam': return <AdminSmartam />;
      case 'pitru-seva': return <AdminPitruSeva />;
      case 'smarta-seva': return <AdminSmartaSeva />;
      case 'remedies': return <AdminRemedies />;
      case 'muhurtham': return <AdminMuhurtham />;
      case 'goseva': return <AdminGoseva />;
      case 'vedic-school': return <AdminVedicSchool />;
      case 'contact': return <AdminContact />;
      case 'manage-admins': return <AdminUsersManager />;
      default: return <AdminRecentActivities />;
    }
  };

  const currentLabel = sectionLabel(activeSection);

  const renderLangToggle = () => (
    <div
      className="admin-lang-toggle"
      role="group"
      aria-label="Admin language"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: '#FFF8E9',
        border: '1px solid #C9972D',
        borderRadius: 999,
        padding: 2,
        gap: 2
      }}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        style={{
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: '0.78rem',
          fontWeight: 700,
          border: 'none',
          cursor: 'pointer',
          background: isEn ? '#073B2A' : 'transparent',
          color: isEn ? '#FFF8E9' : '#073B2A'
        }}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('te')}
        style={{
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: '0.78rem',
          fontWeight: 700,
          border: 'none',
          cursor: 'pointer',
          background: !isEn ? '#073B2A' : 'transparent',
          color: !isEn ? '#FFF8E9' : '#073B2A'
        }}
      >
        తెలుగు
      </button>
    </div>
  );

  const renderDbBadge = () => (
    <span
      style={{
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: '0.76rem',
        fontWeight: 700,
        border: `1px solid ${cfConnected ? '#16a34a' : '#d97706'}`,
        background: cfConnected ? '#dcfce7' : '#fef3c7',
        color: cfConnected ? '#166534' : '#92400e'
      }}
    >
      {cfConnected
        ? pick('☁️ Database Connected', '☁️ డేటాబేస్ కనెక్ట్ అయింది')
        : pick('💾 Local Mode', '💾 లోకల్ మోడ్')}
    </span>
  );

  return (
    <div className="admin-dashboard">
      {/* Mobile Header */}
      <div className="admin-mobile-header">
        <button className="admin-menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
          ☰
        </button>
        <span className="admin-mobile-title">{currentLabel}</span>
        {renderLangToggle()}
      </div>

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="admin-sidebar-header">
          <h2>{label('adminPanel')}</h2>
          <p className="admin-user-email">{user?.email}</p>
        </div>

        <nav className="admin-nav">
          {ADMIN_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              className={`admin-nav-item ${activeSection === sec.id ? 'is-active' : ''}`}
              onClick={() => { setActiveSection(sec.id); setSidebarOpen(false); }}
            >
              <span className="admin-nav-icon">{sec.icon}</span>
              <span className="admin-nav-label">{sectionLabel(sec.id)}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button className="admin-btn admin-btn-outline" onClick={() => { window.location.href = '/'; }}>
            {label('viewWebsite')}
          </button>
          <button className="admin-btn admin-btn-danger" onClick={handleLogout}>
            {label('signOut')}
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && <div className="admin-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* Main Content */}
      <main className="admin-main">
        <div className="admin-content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h1>{currentLabel}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {renderDbBadge()}
            {renderLangToggle()}
          </div>
        </div>
        <div className="admin-content-body">
          {renderSection()}
        </div>
      </main>
    </div>
  );
}
