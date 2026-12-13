import React, { useState, useEffect, useMemo } from 'react';
import {
  PAYMENT_CATEGORIES,
  getCategoryMeta,
  getStoredPayments,
  syncPaymentsFromCloud,
  updatePaymentStatus,
  removePaymentRecord
} from '../../utils/paymentService';
import { useAdminI18n } from '../../utils/adminI18n';

function formatMoney(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatDateTime(iso) {
  if (!iso) return '-';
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

const STATUS_STYLES = {
  verified: { bg: '#dcfce7', color: '#166534', border: '#86efac', en: 'Verified', te: 'నిర్ధారించబడింది' },
  rejected: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5', en: 'Rejected', te: 'తిరస్కరించబడింది' },
  pending: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d', en: 'Pending', te: 'పెండింగ్' }
};

export default function AdminPayments() {
  const { isEn, pick } = useAdminI18n();
  const [payments, setPayments] = useState(getStoredPayments);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [adminNote, setAdminNote] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const refreshPayments = async () => {
    const merged = await syncPaymentsFromCloud();
    setPayments(merged);
  };

  useEffect(() => {
    refreshPayments();
    const syncLocal = () => setPayments(getStoredPayments());
    window.addEventListener('srivari-payments-updated', syncLocal);
    window.addEventListener('storage', syncLocal);
    return () => {
      window.removeEventListener('srivari-payments-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  const summary = useMemo(() => {
    const byCat = {};
    PAYMENT_CATEGORIES.forEach((cat) => {
      byCat[cat.id] = { count: 0, pending: 0, verified: 0, totalAmount: 0, verifiedAmount: 0 };
    });

    let totalAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;
    let verifiedCount = 0;
    let verifiedAmount = 0;
    let rejectedCount = 0;

    payments.forEach((p) => {
      const amt = Number(p.amount || 0);
      const st = p.status || 'pending';
      totalAmount += amt;
      if (st === 'verified') {
        verifiedCount += 1;
        verifiedAmount += amt;
      } else if (st === 'rejected') {
        rejectedCount += 1;
      } else {
        pendingCount += 1;
        pendingAmount += amt;
      }

      const catId = byCat[p.category] ? p.category : 'general';
      byCat[catId].count += 1;
      byCat[catId].totalAmount += amt;
      if (st === 'verified') {
        byCat[catId].verified += 1;
        byCat[catId].verifiedAmount += amt;
      } else if (st !== 'rejected') {
        byCat[catId].pending += 1;
      }
    });

    return {
      totalCount: payments.length,
      totalAmount,
      pendingCount,
      pendingAmount,
      verifiedCount,
      verifiedAmount,
      rejectedCount,
      byCat
    };
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (selectedCategory !== 'all' && (p.category || 'general') !== selectedCategory) return false;
      const st = p.status || 'pending';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return [p.devoteeName, p.phone, p.serviceName, p.transactionRef, p.email, p.id]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [payments, selectedCategory, statusFilter, search]);

  const handleStatusChange = async (id, nextStatus, note = undefined) => {
    const updated = await updatePaymentStatus(id, nextStatus, note);
    setPayments(getStoredPayments());
    if (previewItem && previewItem.id === id && updated) {
      setPreviewItem(updated);
    }
    setStatusMsg(
      nextStatus === 'verified'
        ? pick('Payment marked Verified!', 'చెల్లింపు నిర్ధారించబడింది!')
        : nextStatus === 'rejected'
          ? pick('Payment marked Rejected.', 'చెల్లింపు తిరస్కరించబడింది.')
          : pick('Payment status updated.', 'చెల్లింపు స్థితి నవీకరించబడింది.')
    );
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(pick('Delete this payment record?', 'ఈ చెల్లింపు రికార్డును తొలగించాలా?'))) return;
    await removePaymentRecord(id);
    setPayments(getStoredPayments());
    if (previewItem?.id === id) setPreviewItem(null);
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Date', 'Category', 'Service', 'Devotee', 'Phone', 'Amount', 'Method', 'UTR/Ref', 'Status', 'HasScreenshot'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredPayments.map((p) => [
      p.id,
      p.createdAt,
      p.category,
      p.serviceName,
      p.devoteeName,
      p.phone,
      p.amount,
      p.paymentMethod,
      p.transactionRef,
      p.status || 'pending',
      p.screenshotUrl ? 'Yes' : 'No'
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `srivari-payments-${selectedCategory}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openInspector = (item) => {
    setPreviewItem(item);
    setAdminNote(item.adminNote || '');
  };

  return (
    <div className="admin-section-container">
      {statusMsg && <div className="admin-status-badge" style={{ marginBottom: 14 }}>{statusMsg}</div>}

      {/* Top KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="admin-form-card" style={{ padding: 14, marginBottom: 0 }}>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{pick('Total Payments', 'మొత్తం చెల్లింపులు')}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#073B2A', marginTop: 4 }}>{formatMoney(summary.totalAmount)}</div>
          <div style={{ fontSize: '0.8rem', color: '#475569' }}>{summary.totalCount} {pick('submissions', 'నమోదులు')}</div>
        </div>

        <div className="admin-form-card" style={{ padding: 14, marginBottom: 0, borderColor: '#fcd34d' }}>
          <div style={{ fontSize: '0.8rem', color: '#92400e' }}>{pick('Pending Verification', 'పెండింగ్ పరిశీలన')}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#b45309', marginTop: 4 }}>{formatMoney(summary.pendingAmount)}</div>
          <div style={{ fontSize: '0.8rem', color: '#92400e' }}>{summary.pendingCount} {pick('awaiting review', 'పరిశీలనలో')}</div>
        </div>

        <div className="admin-form-card" style={{ padding: 14, marginBottom: 0, borderColor: '#86efac' }}>
          <div style={{ fontSize: '0.8rem', color: '#166534' }}>{pick('Verified Amount', 'నిర్ధారించిన మొత్తం')}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#166534', marginTop: 4 }}>{formatMoney(summary.verifiedAmount)}</div>
          <div style={{ fontSize: '0.8rem', color: '#166534' }}>{summary.verifiedCount} {pick('verified', 'నిర్ధారించబడినవి')}</div>
        </div>

        <div className="admin-form-card" style={{ padding: 14, marginBottom: 0, borderColor: '#fca5a5' }}>
          <div style={{ fontSize: '0.8rem', color: '#991b1b' }}>{pick('Rejected', 'తిరస్కరించబడినవి')}</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#991b1b', marginTop: 4 }}>{summary.rejectedCount}</div>
          <div style={{ fontSize: '0.8rem', color: '#991b1b' }}>{pick('flagged proofs', 'తిరస్కరించినవి')}</div>
        </div>
      </div>

      {/* Category-Wise Breakdown Cards */}
      <div className="admin-form-card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <h3 style={{ margin: 0 }}>{pick('Category-Wise Payments', 'వర్గాల వారీగా చెల్లింపులు')}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="admin-btn admin-btn-sm admin-btn-outline" onClick={refreshPayments}>
              {pick('Refresh', 'రిఫ్రెష్')}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-outline"
              onClick={handleExportCsv}
              disabled={filteredPayments.length === 0}
            >
              {pick('Export CSV', 'CSV డౌన్‌లోడ్')}
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10 }}>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            style={{
              textAlign: 'left',
              padding: 12,
              borderRadius: 10,
              cursor: 'pointer',
              border: selectedCategory === 'all' ? '2px solid #073B2A' : '1px solid #e2e8f0',
              background: selectedCategory === 'all' ? '#ecfdf5' : '#f8fafc'
            }}
          >
            <div style={{ fontWeight: 700, color: '#073B2A', fontSize: '0.9rem' }}>📊 {pick('All Categories', 'అన్ని వర్గాలు')}</div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4, color: '#0f172a' }}>{formatMoney(summary.totalAmount)}</div>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
              {summary.totalCount} {pick('total', 'మొత్తం')} · {summary.pendingCount} {pick('pending', 'పెండింగ్')}
            </div>
          </button>

          {PAYMENT_CATEGORIES.map((cat) => {
            const stat = summary.byCat[cat.id] || { count: 0, pending: 0, totalAmount: 0 };
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 10,
                  cursor: 'pointer',
                  border: active ? '2px solid #073B2A' : '1px solid #e2e8f0',
                  background: active ? '#ecfdf5' : '#ffffff'
                }}
              >
                <div style={{ fontWeight: 700, color: '#073B2A', fontSize: '0.88rem' }}>
                  {cat.icon} {isEn ? cat.labelEn : cat.labelTe}
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.02rem', marginTop: 4, color: '#0f172a' }}>
                  {formatMoney(stat.totalAmount)}
                </div>
                <div style={{ fontSize: '0.76rem', color: stat.pending > 0 ? '#b45309' : '#64748b', fontWeight: stat.pending > 0 ? 700 : 400 }}>
                  {stat.count} {pick('items', 'నమోదులు')} {stat.pending > 0 ? `· ${stat.pending} ${pick('pending', 'పెండింగ్')}` : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'all', en: 'All Statuses', te: 'అన్నీ' },
            { id: 'pending', en: 'Pending', te: 'పెండింగ్' },
            { id: 'verified', en: 'Verified', te: 'నిర్ధారించినవి' },
            { id: 'rejected', en: 'Rejected', te: 'తిరస్కరించినవి' }
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              className={`admin-btn admin-btn-sm ${statusFilter === s.id ? 'admin-btn-primary' : 'admin-btn-outline'}`}
              onClick={() => setStatusFilter(s.id)}
            >
              {isEn ? s.en : s.te}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={pick('Search name, phone, UTR, ceremony...', 'పేరు, ఫోన్, UTR, సేవ వెతకండి...')}
          className="admin-input"
          style={{ maxWidth: 290, marginBottom: 0 }}
        />
      </div>

      {/* Payments Table */}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{pick('Date', 'తేదీ')}</th>
              <th>{pick('Category', 'వర్గం')}</th>
              <th>{pick('Devotee', 'భక్తుడు')}</th>
              <th>{pick('Service / Details', 'సేవ / వివరాలు')}</th>
              <th>{pick('Amount', 'మొత్తం')}</th>
              <th>{pick('UTR / Method', 'UTR / విధానం')}</th>
              <th>{pick('Screenshot', 'స్క్రీన్‌షాట్')}</th>
              <th>{pick('Status', 'స్థితి')}</th>
              <th>{pick('Actions', 'చర్యలు')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                  {pick(
                    'No payment submissions found for this filter.',
                    'ఈ ఫిల్టర్‌కు చెల్లింపు వివరాలు కనుగొనబడలేదు.'
                  )}
                </td>
              </tr>
            ) : (
              filteredPayments.map((p) => {
                const catMeta = getCategoryMeta(p.category);
                const st = STATUS_STYLES[p.status || 'pending'] || STATUS_STYLES.pending;
                return (
                  <tr key={p.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>{formatDateTime(p.createdAt)}</td>
                    <td>
                      <span className="admin-tag" style={{ whiteSpace: 'nowrap' }}>
                        {catMeta.icon} {isEn ? catMeta.labelEn : catMeta.labelTe}
                      </span>
                    </td>
                    <td>
                      <strong>{p.devoteeName || '-'}</strong>
                      <div style={{ fontSize: '0.8rem', color: '#475569' }}>{p.phone || '-'}</div>
                    </td>
                    <td style={{ maxWidth: 230 }}>
                      <div style={{ fontWeight: 600 }}>{p.serviceName || '-'}</div>
                      {p.samagriMode && <div style={{ fontSize: '0.76rem', color: '#475569' }}>{p.samagriMode}</div>}
                      {p.serviceDate && <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{p.serviceDate}</div>}
                      {p.notes && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.notes}</div>}
                    </td>
                    <td>
                      {p.paymentMethod === 'on_request' ? (
                        <span className="admin-tag" style={{ background: '#FFF8E9', color: '#92400e', border: '1px solid #fcd34d' }}>
                          {pick('On Request', 'అభ్యర్థన మేరకు')}
                        </span>
                      ) : (
                        <strong>{formatMoney(p.amount)}</strong>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 700 }}>
                        {p.paymentMethod === 'on_request' ? pick('ON REQUEST', 'అభ్యర్థన') : (p.paymentMethod || 'upi')}
                      </div>
                      {p.transactionRef && p.transactionRef !== 'ON_REQUEST' && (
                        <code style={{ fontSize: '0.78rem' }}>{p.transactionRef}</code>
                      )}
                    </td>
                    <td>
                      {p.screenshotUrl ? (
                        <button
                          type="button"
                          onClick={() => openInspector(p)}
                          style={{ padding: 0, border: '1px solid #C9972D', borderRadius: 6, overflow: 'hidden', cursor: 'pointer', background: '#fff' }}
                          title={pick('Click to view full screenshot', 'పూర్తి స్క్రీన్‌షాట్ చూడటానికి క్లిక్ చేయండి')}
                        >
                          <img
                            src={p.screenshotUrl}
                            alt="Payment proof"
                            style={{ width: 52, height: 52, objectFit: 'cover', display: 'block' }}
                          />
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{pick('No file', 'లేదు')}</span>
                      )}
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 9px',
                          borderRadius: 999,
                          fontSize: '0.76rem',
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
                      <button type="button" className="admin-btn admin-btn-sm" onClick={() => openInspector(p)}>
                        {pick('Review', 'పరిశీలించు')}
                      </button>
                      {(p.status || 'pending') !== 'verified' && (
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm admin-btn-success"
                          style={{ marginLeft: 4 }}
                          onClick={() => handleStatusChange(p.id, 'verified')}
                        >
                          ✓
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-danger"
                        style={{ marginLeft: 4 }}
                        onClick={() => handleDelete(p.id)}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Screenshot & Verification Modal */}
      {previewItem && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewItem(null);
          }}
          style={{ zIndex: 9999 }}
        >
          <div className="modal-dialog booking-modal-wide" style={{ maxWidth: 680 }}>
            <div className="dhead">
              <h3>{pick('Payment Proof Verification', 'చెల్లింపు స్క్రీన్‌షాట్ పరిశీలన')}</h3>
              <button type="button" className="ib" onClick={() => setPreviewItem(null)}>✕</button>
            </div>
            <div className="dbody" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.88rem' }}>
                  <div><strong>{pick('Category', 'వర్గం')}:</strong> {getCategoryMeta(previewItem.category).labelEn}</div>
                  <div><strong>{pick('Service', 'సేవ')}:</strong> {previewItem.serviceName}</div>
                  <div><strong>{pick('Devotee', 'భక్తుడు')}:</strong> {previewItem.devoteeName}</div>
                  <div><strong>{pick('Phone', 'ఫోన్')}:</strong> {previewItem.phone}</div>
                  {previewItem.serviceDate && <div><strong>{pick('Date', 'తేదీ')}:</strong> {previewItem.serviceDate}</div>}
                  {previewItem.samagriMode && <div><strong>{pick('Samagri', 'సామగ్రి')}:</strong> {previewItem.samagriMode}</div>}
                  {previewItem.notes && <div><strong>{pick('Notes', 'గమనికలు')}:</strong> {previewItem.notes}</div>}
                  <div>
                    <strong>{pick('Amount', 'మొత్తం')}:</strong>{' '}
                    {previewItem.paymentMethod === 'on_request'
                      ? pick('On Request (No Payment Required)', 'అభ్యర్థన మేరకు')
                      : formatMoney(previewItem.amount)}
                  </div>
                  <div>
                    <strong>{pick('Method', 'విధానం')}:</strong>{' '}
                    {previewItem.paymentMethod === 'on_request' ? pick('On Request', 'అభ్యర్థన') : previewItem.paymentMethod}
                  </div>
                  <div><strong>{pick('UTR / Ref', 'UTR / రిఫరెన్స్')}:</strong> {previewItem.transactionRef || '-'}</div>
                  <div><strong>{pick('Submitted', 'సమర్పించినది')}:</strong> {formatDateTime(previewItem.createdAt)}</div>
                </div>

                <div style={{ background: '#0f172a', borderRadius: 8, padding: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 220 }}>
                  {previewItem.screenshotUrl ? (
                    <a href={previewItem.screenshotUrl} target="_blank" rel="noreferrer">
                      <img
                        src={previewItem.screenshotUrl}
                        alt="Full payment screenshot"
                        style={{ maxWidth: '100%', maxHeight: 360, borderRadius: 6, objectFit: 'contain' }}
                      />
                    </a>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>{pick('No screenshot attached', 'స్క్రీన్‌షాట్ జతచేయబడలేదు')}</span>
                  )}
                </div>
              </div>

              <div className="admin-form-group" style={{ marginBottom: 0 }}>
                <label>{pick('Admin Review Note (Optional):', 'అడ్మిన్ గమనిక (ఐచ్ఛికం):')}</label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={pick('e.g. Verified in PhonePe Business statement', 'ఉదా. PhonePe స్టేట్‌మెంట్‌లో సరిచూడబడింది')}
                  className="admin-input"
                />
              </div>

              <div className="admin-form-btns" style={{ justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-btn admin-btn-success"
                    onClick={() => handleStatusChange(previewItem.id, 'verified', adminNote)}
                  >
                    ✓ {pick('Verify / Approve', 'నిర్ధారించు')}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-danger"
                    onClick={() => handleStatusChange(previewItem.id, 'rejected', adminNote)}
                  >
                    ✕ {pick('Reject', 'తిరస్కరించు')}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => handleStatusChange(previewItem.id, 'pending', adminNote)}
                  >
                    {pick('Mark Pending', 'పెండింగ్‌లో ఉంచు')}
                  </button>
                </div>
                <button type="button" className="admin-btn admin-btn-outline" onClick={() => setPreviewItem(null)}>
                  {pick('Close', 'మూసివేయి')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

