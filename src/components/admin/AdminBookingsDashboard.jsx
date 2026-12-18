import React, { useEffect, useMemo, useState } from 'react';
import {
  PAYMENT_CATEGORIES,
  getCategoryMeta,
  getStoredPayments,
  syncPaymentsFromCloud,
  updatePaymentStatus
} from '../../utils/paymentService';
import { useAdminI18n } from '../../utils/adminI18n';

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function isSameLocalDay(iso) {
  if (!iso) return false;
  try {
    const d = new Date(iso);
    const now = new Date();
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  } catch {
    return false;
  }
}

function buildDevoteeWhatsAppLink(booking, isEn) {
  const digits = String(booking.phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const msg = isEn
    ? `Namaskaram ${booking.devoteeName || 'Devotee'},\nYour booking for *${booking.serviceName || 'Seva'}*${
        booking.serviceDate ? ` (${booking.serviceDate})` : ''
      } has been received by Srivari Dasudu Adyatmika Kuteer.`
    : `నమస్కారం ${booking.devoteeName || 'భక్తులారా'},\n*${booking.serviceName || 'సేవ'}*${
        booking.serviceDate ? ` (${booking.serviceDate})` : ''
      } కోసం మీ బుకింగ్ శ్రీవారి దాసుడు ఆధ్యాత్మిక కుటీరానికి అందింది.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

const STATUS_BADGE = {
  verified: { bg: '#dcfce7', color: '#166534', border: '#86efac', en: 'Confirmed', te: 'నిర్ధారించబడింది' },
  pending: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d', en: 'Pending', te: 'పెండింగ్' },
  rejected: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5', en: 'Declined', te: 'తిరస్కరించబడింది' }
};

export default function AdminBookingsDashboard({ onNavigateSection }) {
  const { isEn, pick } = useAdminI18n();
  const [bookings, setBookings] = useState(getStoredPayments);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState('');

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      const merged = await syncPaymentsFromCloud();
      setBookings(merged);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    handleRefresh();
    const syncLocal = () => setBookings(getStoredPayments());
    window.addEventListener('srivari-payments-updated', syncLocal);
    window.addEventListener('storage', syncLocal);
    return () => {
      window.removeEventListener('srivari-payments-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  const stats = useMemo(() => {
    let pendingCount = 0;
    let confirmedCount = 0;
    let todayCount = 0;
    let confirmedRevenue = 0;
    let totalRevenue = 0;

    bookings.forEach((b) => {
      const st = b.status || 'pending';
      const amt = Number(b.amount || 0);
      if (isSameLocalDay(b.createdAt)) todayCount += 1;
      if (st === 'verified') {
        confirmedCount += 1;
        confirmedRevenue += amt;
      } else if (st === 'pending') {
        pendingCount += 1;
      }
      if (st !== 'rejected') {
        totalRevenue += amt;
      }
    });

    return {
      total: bookings.length,
      todayCount,
      pendingCount,
      confirmedCount,
      confirmedRevenue,
      totalRevenue
    };
  }, [bookings]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    PAYMENT_CATEGORIES.forEach((c) => {
      map[c.id] = { ...c, count: 0, pending: 0, amount: 0 };
    });
    bookings.forEach((b) => {
      const key = map[b.category] ? b.category : 'general';
      map[key].count += 1;
      if ((b.status || 'pending') === 'pending') map[key].pending += 1;
      if (b.status !== 'rejected') map[key].amount += Number(b.amount || 0);
    });
    return Object.values(map);
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      const st = b.status || 'pending';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(b.devoteeName || '').toLowerCase().includes(q) ||
        String(b.phone || '').toLowerCase().includes(q) ||
        String(b.serviceName || '').toLowerCase().includes(q) ||
        String(b.transactionRef || '').toLowerCase().includes(q) ||
        String(b.notes || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, categoryFilter, statusFilter, search]);

  const handleToggleDetails = (booking) => {
    if (expandedId === booking.id) {
      setExpandedId(null);
      setAdminNote('');
      return;
    }
    setExpandedId(booking.id);
    setAdminNote(booking.adminNote || '');
  };

  const handleStatusChange = async (booking, nextStatus, closeAfter = true) => {
    await updatePaymentStatus(booking.id, nextStatus, adminNote || booking.adminNote || '');
    setBookings(getStoredPayments());
    if (closeAfter) {
      setExpandedId(null);
      setAdminNote('');
    }
    setToast(
      nextStatus === 'verified'
        ? pick('Booking confirmed!', 'బుకింగ్ నిర్ధారించబడింది!')
        : nextStatus === 'rejected'
          ? pick('Booking declined.', 'బుకింగ్ తిరస్కరించబడింది.')
          : pick('Marked as pending.', 'పెండింగ్‌లో ఉంచబడింది.')
    );
    setTimeout(() => setToast(''), 2500);
  };

  return (
    <div className="admin-section-container">
      {/* Top Action Bar */}
      <div
        className="admin-actions-bar"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
      >
        <div>
          <h2 style={{ margin: 0, color: '#073B2A', fontSize: '1.25rem' }}>
            {pick('Seva Bookings Overview', 'సేవా బుకింగ్స్ సారాంశం')}
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.86rem', color: '#64748b' }}>
            {pick(
              'Track all devotee seva bookings, pending confirmations, and category counts in one place.',
              'భక్తుల సేవా బుకింగ్స్, పెండింగ్ నిర్ధారణలు మరియు వర్గాల వారీగా వివరాలను ఒకే చోట చూడండి.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {toast && <span className="admin-status-badge">{toast}</span>}
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={handleRefresh}
            disabled={syncing}
          >
            {syncing ? pick('Refreshing...', 'రీఫ్రెష్ అవుతోంది...') : pick('↻ Refresh Bookings', '↻ బుకింగ్స్ రీఫ్రెష్')}
          </button>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 14,
          marginBottom: 20
        }}
      >
        <div
          onClick={() => setStatusFilter('all')}
          style={{
            background: '#fff',
            border: '1.5px solid #DCCB9B',
            borderRadius: 12,
            padding: '14px 16px',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            {pick('Total Bookings', 'మొత్తం బుకింగ్స్')}
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#073B2A', marginTop: 4 }}>
            {stats.total}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#4F6354', marginTop: 2 }}>
            {pick(`Today: ${stats.todayCount}`, `ఈరోజు: ${stats.todayCount}`)}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('pending')}
          style={{
            background: '#FFF8E9',
            border: '1.5px solid #C9972D',
            borderRadius: 12,
            padding: '14px 16px',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400e', textTransform: 'uppercase' }}>
            {pick('Pending Review', 'పెండింగ్ నిర్ధారణ')}
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#b45309', marginTop: 4 }}>
            {stats.pendingCount}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#92400e', marginTop: 2 }}>
            {pick('Click to view pending', 'పెండింగ్ చూడటానికి క్లిక్ చేయండి')}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('verified')}
          style={{
            background: '#f0fdf4',
            border: '1.5px solid #86efac',
            borderRadius: 12,
            padding: '14px 16px',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>
            {pick('Confirmed', 'నిర్ధారించబడినవి')}
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>
            {stats.confirmedCount}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#166534', marginTop: 2 }}>
            {pick(`Verified: ${formatInr(stats.confirmedRevenue)}`, `నిర్ధారితం: ${formatInr(stats.confirmedRevenue)}`)}
          </div>
        </div>

        <div
          style={{
            background: '#fff',
            border: '1.5px solid #DCCB9B',
            borderRadius: 12,
            padding: '14px 16px'
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
            {pick('Total Seva Value', 'మొత్తం సేవా విలువ')}
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#073B2A', marginTop: 4 }}>
            {formatInr(stats.totalRevenue)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#4F6354', marginTop: 2 }}>
            {pick('Across all Seva categories', 'అన్ని సేవా వర్గాలలో')}
          </div>
        </div>
      </div>

      {/* Category Breakdown Cards (Quick Filter) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 10,
          marginBottom: 18
        }}
      >
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          style={{
            textAlign: 'left',
            padding: '10px 12px',
            borderRadius: 10,
            border: categoryFilter === 'all' ? '2px solid #073B2A' : '1px solid #e2e8f0',
            background: categoryFilter === 'all' ? '#073B2A' : '#fff',
            color: categoryFilter === 'all' ? '#fff' : '#073B2A',
            cursor: 'pointer'
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>✨ {pick('All Sevas', 'అన్ని సేవలు')}</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 2 }}>{stats.total}</div>
        </button>

        {categoryBreakdown.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(active ? 'all' : cat.id)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: active ? '2px solid #073B2A' : '1px solid #e2e8f0',
                background: active ? '#073B2A' : '#fff',
                color: active ? '#fff' : '#1e293b',
                cursor: 'pointer'
              }}
            >
              <div style={{ fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {cat.icon} {isEn ? cat.labelEn : cat.labelTe}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                <strong style={{ fontSize: '1.1rem' }}>{cat.count}</strong>
                {cat.pending > 0 && (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: active ? '#C9972D' : '#fef3c7',
                      color: active ? '#073B2A' : '#92400e'
                    }}
                  >
                    {cat.pending} {pick('new', 'కొత్తవి')}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search + Status Filter Bar */}
      <div
        style={{
          display: 'flex',
          gap: 10,
          alignItems: 'center',
          flexWrap: 'wrap',
          marginBottom: 14,
          padding: '10px 12px',
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: 10
        }}
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={pick('Search by devotee name, phone, seva, or UTR...', 'భక్తుని పేరు, ఫోన్, సేవ లేదా UTR ద్వారా వెతకండి...')}
          className="admin-input"
          style={{ flex: '1 1 240px', margin: 0 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'all', en: 'All', te: 'అన్నీ' },
            { id: 'pending', en: 'Pending', te: 'పెండింగ్' },
            { id: 'verified', en: 'Confirmed', te: 'నిర్ధారితం' },
            { id: 'rejected', en: 'Declined', te: 'తిరస్కృతం' }
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`admin-btn admin-btn-sm ${statusFilter === st.id ? 'admin-btn-primary' : ''}`}
            >
              {isEn ? st.en : st.te}
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table with Inline Details */}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{pick('Booked On', 'బుకింగ్ తేదీ')}</th>
              <th>{pick('Devotee', 'భక్తుడు')}</th>
              <th>{pick('Seva & Category', 'సేవ & వర్గం')}</th>
              <th>{pick('Seva Date', 'సేవ తేదీ')}</th>
              <th>{pick('Amount', 'మొత్తం')}</th>
              <th>{pick('Status', 'స్థితి')}</th>
              <th>{pick('Quick Actions', 'చర్యలు')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                  {pick('No bookings match the selected filter.', 'ఎంచుకున్న ఫిల్టర్‌కు సరిపోలే బుకింగ్స్ లేవు.')}
                </td>
              </tr>
            ) : (
              filteredBookings.map((b) => {
                const cat = getCategoryMeta(b.category);
                const st = STATUS_BADGE[b.status || 'pending'] || STATUS_BADGE.pending;
                const isExpanded = expandedId === b.id;
                const waLink = buildDevoteeWhatsAppLink(b, isEn);

                return (
                  <React.Fragment key={b.id}>
                    <tr>
                      <td style={{ fontSize: '0.82rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        {formatDateTime(b.createdAt)}
                      </td>
                      <td>
                        <strong>{b.devoteeName || '—'}</strong>
                        <div style={{ fontSize: '0.84rem', color: '#073B2A', fontWeight: 600 }}>
                          {b.phone || '—'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{b.serviceName || '—'}</div>
                        <span
                          className="admin-tag"
                          style={{ marginTop: 4, display: 'inline-block', fontSize: '0.75rem' }}
                        >
                          {cat.icon} {isEn ? cat.labelEn : cat.labelTe}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                        {b.serviceDate || '—'}
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {b.pricingType === 'on_request' || Number(b.amount || 0) === 0 ? (
                          <span className="admin-tag" style={{ background: '#FFF8E9', color: '#92400e' }}>
                            {pick('On Request', 'అభ్యర్థన')}
                          </span>
                        ) : (
                          <strong>{formatInr(b.amount)}</strong>
                        )}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`
                          }}
                        >
                          {isEn ? st.en : st.te}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {(b.status || 'pending') !== 'verified' && (
                          <button
                            type="button"
                            className="admin-btn admin-btn-sm admin-btn-success"
                            onClick={() => handleStatusChange(b, 'verified', false)}
                            title={pick('Confirm Booking', 'బుకింగ్ నిర్ధారించండి')}
                          >
                            ✓ {pick('Confirm', 'నిర్ధారించు')}
                          </button>
                        )}
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-btn admin-btn-sm"
                            style={{ marginLeft: 6, textDecoration: 'none' }}
                            title={pick('Message devotee on WhatsApp', 'భక్తునికి WhatsApp పంపండి')}
                          >
                            💬
                          </a>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm"
                          style={{ marginLeft: 6 }}
                          onClick={() => handleToggleDetails(b)}
                        >
                          {isExpanded ? pick('Close', 'మూసివేయి') : pick('Details', 'వివరాలు')}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="admin-inline-edit-row">
                        <td colSpan={7}>
                          <div className="admin-form-card" style={{ display: 'grid', gap: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                              <h3 style={{ margin: 0 }}>
                                {b.serviceName} — {b.devoteeName}
                              </h3>
                              <button
                                type="button"
                                className="admin-btn admin-btn-sm admin-btn-secondary"
                                onClick={() => setExpandedId(null)}
                              >
                                {pick('Close', 'మూసివేయి')}
                              </button>
                            </div>

                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: 10,
                                fontSize: '0.88rem'
                              }}
                            >
                              <div><strong>{pick('Phone:', 'ఫోన్:')}</strong> {b.phone || '—'}</div>
                              <div><strong>{pick('Seva Date:', 'సేవ తేదీ:')}</strong> {b.serviceDate || '—'}</div>
                              <div><strong>{pick('Payment Method:', 'చెల్లింపు విధానం:')}</strong> {b.paymentMethod || '—'}</div>
                              <div><strong>{pick('UTR / Ref:', 'UTR / రిఫరెన్స్:')}</strong> {b.transactionRef || '—'}</div>
                              {b.samagriMode && (
                                <div><strong>{pick('Samagri:', 'సామగ్రి:')}</strong> {b.samagriMode}</div>
                              )}
                            </div>

                            {b.notes && (
                              <div style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.88rem' }}>
                                <strong>{pick('Gotram / Sankalpam / Notes:', 'గోత్రం / సంకల్పం / వివరాలు:')}</strong>
                                <div style={{ marginTop: 4 }}>{b.notes}</div>
                              </div>
                            )}

                            {b.screenshotUrl && (
                              <div>
                                <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 6 }}>
                                  {pick('Payment Screenshot:', 'చెల్లింపు స్క్రీన్‌షాట్:')}
                                </div>
                                <a href={b.screenshotUrl} target="_blank" rel="noopener noreferrer">
                                  <img
                                    src={b.screenshotUrl}
                                    alt="Payment proof"
                                    style={{ maxWidth: 260, maxHeight: 220, borderRadius: 8, border: '1px solid #dccb9b' }}
                                  />
                                </a>
                              </div>
                            )}

                            <div className="admin-form-group" style={{ marginBottom: 0 }}>
                              <label>{pick('Admin Note (Optional):', 'అడ్మిన్ గమనిక:')}</label>
                              <input
                                type="text"
                                className="admin-input"
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                                placeholder={pick('e.g. Confirmed with priest / slot assigned', 'ఉదా: ఆచార్యులతో నిర్ధారించబడింది')}
                              />
                            </div>

                            <div className="admin-form-btns">
                              <button
                                type="button"
                                className="admin-btn admin-btn-success"
                                onClick={() => handleStatusChange(b, 'verified', true)}
                              >
                                ✓ {pick('Confirm & Close', 'నిర్ధారించి మూసివేయి')}
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-danger"
                                onClick={() => handleStatusChange(b, 'rejected', true)}
                              >
                                ✕ {pick('Decline', 'తిరస్కరించు')}
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                onClick={() => handleStatusChange(b, 'pending', true)}
                              >
                                {pick('Mark Pending', 'పెండింగ్‌లో ఉంచు')}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
