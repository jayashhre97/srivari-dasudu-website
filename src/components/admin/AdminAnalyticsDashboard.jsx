import React, { useEffect, useMemo, useState } from 'react';
import { getAnalyticsDays } from '../../utils/analyticsService';
import { getStoredPayments, syncPaymentsFromCloud } from '../../utils/paymentService';
import { useAdminI18n } from '../../utils/adminI18n';

const PAGE_LABELS = {
  home: { en: 'Home Page', te: 'హోమ్ పేజీ' },
  about: { en: 'About Us', te: 'మా గురించి' },
  'smarta-seva': { en: 'Samuhika Havanalu', te: 'సామూహిక హవనాలు' },
  kamyamu: { en: 'Kamyamu Homams', te: 'కామ్యము హోమాలు' },
  'pitru-seva': { en: 'Pitru Seva', te: 'పితృ సేవ' },
  smartam: { en: 'Smartam Functions', te: 'స్మార్తం' },
  muhurtham: { en: 'Muhurthams', te: 'ముహూర్తం' },
  kynkara: { en: 'Kynkara Prasadams', te: 'కైంకర్య ప్రసాదాలు' },
  remedies: { en: 'Remedies', te: 'పరిహారాలు' },
  'vedic-school': { en: 'Vedic School', te: 'వేద పాఠశాల' },
  goseva: { en: 'Gouseva', te: 'గోసేవ' },
  'spiritual-activities': { en: 'Spiritual Activities', te: 'ఆధ్యాత్మిక కార్యక్రమాలు' },
  contact: { en: 'Contact Us', te: 'సంప్రదించండి' }
};

function formatPageName(slug, isEn) {
  if (!slug) return isEn ? 'Home Page' : 'హోమ్ పేజీ';
  const clean = String(slug).replace(/^\/+/, '');
  if (PAGE_LABELS[clean]) {
    return isEn ? PAGE_LABELS[clean].en : PAGE_LABELS[clean].te;
  }
  if (clean.startsWith('remedy/')) {
    return clean.replace('remedy/', 'Remedy: ').replace(/\//g, ' #');
  }
  return clean;
}

export default function AdminAnalyticsDashboard() {
  const { isEn, pick } = useAdminI18n();
  const [days, setDays] = useState([]);
  const [bookingsCount, setBookingsCount] = useState(() => getStoredPayments().length);
  const [range, setRange] = useState('30d'); // 'today' | '7d' | '30d' | 'all'
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const [dayDocs, payments] = await Promise.all([
        getAnalyticsDays(),
        syncPaymentsFromCloud().catch(() => getStoredPayments())
      ]);
      setDays(Array.isArray(dayDocs) ? dayDocs : []);
      setBookingsCount(Array.isArray(payments) ? payments.length : getStoredPayments().length);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filteredDays = useMemo(() => {
    if (!days.length) return [];
    if (range === 'today') return days.filter((d) => (d.date || d.id) === todayIso);
    if (range === '7d' || range === '30d') {
      const n = range === '7d' ? 7 : 30;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - (n - 1));
      const cutoffIso = cutoff.toISOString().slice(0, 10);
      return days.filter((d) => String(d.date || d.id) >= cutoffIso);
    }
    return days;
  }, [days, range, todayIso]);

  const summary = useMemo(() => {
    let totalViews = 0;
    const uniqueVisitorMap = {};
    const pageTotals = {};
    const deviceTotals = { mobile: 0, tablet: 0, desktop: 0 };
    const sourceTotals = {};

    filteredDays.forEach((d) => {
      totalViews += Number(d.views || 0);
      if (d.visitors && typeof d.visitors === 'object') {
        Object.keys(d.visitors).forEach((vid) => {
          uniqueVisitorMap[vid] = 1;
        });
      }
      if (d.pages && typeof d.pages === 'object') {
        Object.entries(d.pages).forEach(([p, count]) => {
          pageTotals[p] = (pageTotals[p] || 0) + Number(count || 0);
        });
      }
      if (d.devices && typeof d.devices === 'object') {
        deviceTotals.mobile += Number(d.devices.mobile || 0);
        deviceTotals.tablet += Number(d.devices.tablet || 0);
        deviceTotals.desktop += Number(d.devices.desktop || 0);
      }
      if (d.sources && typeof d.sources === 'object') {
        Object.entries(d.sources).forEach(([s, count]) => {
          sourceTotals[s] = (sourceTotals[s] || 0) + Number(count || 0);
        });
      }
    });

    const uniqueVisitors =
      Object.keys(uniqueVisitorMap).length ||
      filteredDays.reduce((sum, d) => sum + Number(d.uniqueVisitors || 0), 0);

    const todayDoc = days.find((d) => (d.date || d.id) === todayIso);
    const todayViews = Number(todayDoc?.views || 0);
    const todayVisitors = todayDoc?.visitors
      ? Object.keys(todayDoc.visitors).length
      : Number(todayDoc?.uniqueVisitors || 0);

    const topPages = Object.entries(pageTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const topSources = Object.entries(sourceTotals).sort((a, b) => b[1] - a[1]);

    const totalDeviceHits = deviceTotals.mobile + deviceTotals.tablet + deviceTotals.desktop;
    const mobilePct = totalDeviceHits > 0 ? Math.round((deviceTotals.mobile / totalDeviceHits) * 100) : 0;

    return {
      totalViews,
      uniqueVisitors,
      todayViews,
      todayVisitors,
      topPages,
      topSources,
      deviceTotals,
      totalDeviceHits,
      mobilePct
    };
  }, [filteredDays, days, todayIso]);

  const chartDays = useMemo(() => {
    const last14 = [];
    for (let i = 13; i >= 0; i -= 1) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = dt.toISOString().slice(0, 10);
      const doc = days.find((d) => (d.date || d.id) === iso);
      last14.push({
        iso,
        label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        views: Number(doc?.views || 0),
        visitors: doc?.visitors ? Object.keys(doc.visitors).length : Number(doc?.uniqueVisitors || 0)
      });
    }
    return last14;
  }, [days]);

  const maxChartViews = Math.max(1, ...chartDays.map((d) => d.views));

  return (
    <div className="admin-section-container">
      <div
        className="admin-actions-bar"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#073B2A', fontSize: '1.25rem' }}>
            {pick('Visitor Analytics & Website Traffic', 'సందర్శకుల గణాంకాలు & వెబ్‌సైట్ ట్రాఫిక్')}
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.86rem', color: '#64748b' }}>
            {pick(
              'Live visitor counts, page views, top visited pages, devices, and traffic sources.',
              'లైవ్ సందర్శకుల సంఖ్య, పేజీ వ్యూస్, ఎక్కువగా చూసిన పేజీలు, పరికరాలు మరియు ట్రాఫిక్ వనరులు.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'today', en: 'Today', te: 'ఈరోజు' },
            { id: '7d', en: '7 Days', te: '7 రోజులు' },
            { id: '30d', en: '30 Days', te: '30 రోజులు' },
            { id: 'all', en: 'All Time', te: 'మొత్తం' }
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`admin-btn admin-btn-sm ${range === opt.id ? 'admin-btn-primary' : 'admin-btn-outline'}`}
              onClick={() => setRange(opt.id)}
            >
              {isEn ? opt.en : opt.te}
            </button>
          ))}
          <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" onClick={loadAnalytics} disabled={loading}>
            {loading ? pick('Loading...', 'లోడ్ అవుతోంది...') : pick('↻ Refresh', '↻ రీఫ్రెష్')}
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 14,
          marginBottom: 20
        }}
      >
        <div style={{ background: '#fff', border: '1.5px solid #DCCB9B', borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            {pick('Total Page Views', 'మొత్తం పేజీ వ్యూస్')}
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#073B2A', marginTop: 4 }}>
            {summary.totalViews.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#4F6354', marginTop: 2 }}>
            {pick(`Today: ${summary.todayViews} views`, `ఈరోజు: ${summary.todayViews} వ్యూస్`)}
          </div>
        </div>

        <div style={{ background: '#F0FDF4', border: '1.5px solid #86EFAC', borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>
            {pick('Unique Visitors', 'ప్రత్యేక సందర్శకులు')}
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#14532D', marginTop: 4 }}>
            {summary.uniqueVisitors.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: 2 }}>
            {pick(`Today: ${summary.todayVisitors} visitors`, `ఈరోజు: ${summary.todayVisitors} సందర్శకులు`)}
          </div>
        </div>

        <div style={{ background: '#FFFDF8', border: '1.5px solid #FCD34D', borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400E', textTransform: 'uppercase' }}>
            {pick('Mobile Visitors', 'మొబైల్ సందర్శకులు')}
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#78350F', marginTop: 4 }}>
            {summary.mobilePct}%
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92400E', marginTop: 2 }}>
            {pick(
              `Mobile: ${summary.deviceTotals.mobile} • Desktop: ${summary.deviceTotals.desktop}`,
              `మొబైల్: ${summary.deviceTotals.mobile} • డెస్క్‌టాప్: ${summary.deviceTotals.desktop}`
            )}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1.5px solid #CBD5E1', borderRadius: 12, padding: '14px 16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
            {pick('Total Seva Bookings', 'మొత్తం సేవా బుకింగ్స్')}
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0F172A', marginTop: 4 }}>
            {bookingsCount.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
            {summary.uniqueVisitors > 0
              ? `${Math.min(100, Math.round((bookingsCount / summary.uniqueVisitors) * 1000) / 10)}% ${pick('visitor-to-booking', 'బుకింగ్ నిష్పత్తి')}`
              : pick('Live conversion rate', 'లైవ్ నిష్పత్తి')}
          </div>
        </div>
      </div>

      {/* 14-Day Daily Traffic Chart */}
      <div className="admin-form-card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginTop: 0, marginBottom: 14, color: '#073B2A' }}>
          {pick('Last 14 Days Traffic Trend (Page Views & Visitors)', 'గత 14 రోజుల ట్రాఫిక్ ట్రెండ్')}
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(14, minmax(18px, 1fr))',
            gap: 8,
            alignItems: 'end',
            height: 170,
            paddingTop: 18,
            borderBottom: '1px solid #E2E8F0'
          }}
        >
          {chartDays.map((d) => {
            const pct = Math.max(4, Math.round((d.views / maxChartViews) * 100));
            return (
              <div
                key={d.iso}
                title={`${d.label}: ${d.views} views, ${d.visitors} visitors`}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 4 }}
              >
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#073B2A' }}>
                  {d.views > 0 ? d.views : ''}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 28,
                    height: `${d.views > 0 ? pct : 3}%`,
                    background: d.views > 0 ? 'linear-gradient(180deg, #073B2A, #166534)' : '#E2E8F0',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.25s ease'
                  }}
                />
              </div>
            );
          })}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(14, minmax(18px, 1fr))',
            gap: 8,
            marginTop: 6
          }}
        >
          {chartDays.map((d) => (
            <div key={`lbl-${d.iso}`} style={{ fontSize: '0.68rem', color: '#64748b', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>
              {d.label.split(' ')[0]}
            </div>
          ))}
        </div>
      </div>

      {/* Top Pages & Traffic Sources */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 20 }}>
        <div className="admin-form-card">
          <h3 style={{ marginTop: 0, marginBottom: 12, color: '#073B2A' }}>
            {pick('Most Viewed Pages', 'ఎక్కువగా చూసిన పేజీలు')}
          </h3>
          {summary.topPages.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              {pick('Page views will appear here as visitors browse the site.', 'సందర్శకులు వెబ్‌సైట్‌ను చూసినప్పుడు వివరాలు ఇక్కడ కనిపిస్తాయి.')}
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {summary.topPages.map(([page, count]) => {
                const pct = summary.totalViews > 0 ? Math.round((count / summary.totalViews) * 100) : 0;
                return (
                  <div key={page}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: 4 }}>
                      <strong style={{ color: '#1E293B' }}>{formatPageName(page, isEn)}</strong>
                      <span style={{ color: '#475569', fontWeight: 600 }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 8, background: '#F1F5F9', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#C9972D', borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="admin-form-card">
          <h3 style={{ marginTop: 0, marginBottom: 12, color: '#073B2A' }}>
            {pick('Traffic Sources & Devices', 'ట్రాఫిక్ వనరులు & పరికరాలు')}
          </h3>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>
              {pick('Where Visitors Came From', 'సందర్శకులు ఎక్కడి నుండి వచ్చారు')}
            </div>
            {summary.topSources.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '0.88rem', margin: 0 }}>
                {pick('No referrer data yet.', 'ఇంకా ట్రాఫిక్ వనరుల డేటా లేదు.')}
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {summary.topSources.map(([src, cnt]) => (
                  <span
                    key={src}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      background: '#FFF8E9',
                      border: '1px solid #DCCB9B',
                      color: '#073B2A',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      textTransform: 'capitalize'
                    }}
                  >
                    {src}: {cnt}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div style={{ paddingTop: 12, borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 8 }}>
              {pick('Device Breakdown', 'పరికరాల వివరాలు')}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { key: 'mobile', label: pick('Mobile', 'మొబైల్'), count: summary.deviceTotals.mobile },
                { key: 'desktop', label: pick('Desktop', 'డెస్క్‌టాప్'), count: summary.deviceTotals.desktop },
                { key: 'tablet', label: pick('Tablet', 'టాబ్లెట్'), count: summary.deviceTotals.tablet }
              ].map((dev) => {
                const pct = summary.totalDeviceHits > 0 ? Math.round((dev.count / summary.totalDeviceHits) * 100) : 0;
                return (
                  <div key={dev.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 4 }}>
                      <strong style={{ color: '#1E293B' }}>{dev.label}</strong>
                      <span style={{ color: '#475569', fontWeight: 600 }}>{dev.count} ({pct}%)</span>
                    </div>
                    <div style={{ height: 7, background: '#F1F5F9', borderRadius: 999, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: '#073B2A', borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
