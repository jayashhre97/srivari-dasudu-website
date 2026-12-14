import React, { useState, useEffect } from 'react';
import { KAMYAMU_HOMAMS } from '../../data/kamyamuData';
import {
  KAMYAMU_PRICE_WITHOUT_SAMAGRI,
  KAMYAMU_PRICE_WITH_SAMAGRI,
  resolveHomamPrices
} from '../../data/kamyamuPricing';
import { getKamyamuHomams, saveKamyamuHomam, deleteKamyamuHomam } from '../../utils/adminDataService';
import { sortSevasAlphabetically } from '../../utils/sortSevas';
import { getKamyamuSamagriForAdmin, syncKamyamuSamagriFromCloud } from '../../data/kamyamuSamagriData';
import { useAdminI18n } from '../../utils/adminI18n';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import AdminKamyamuSamagri from './AdminKamyamuSamagri';

function buildDraftFromItem(item) {
  const resolved = resolveHomamPrices(item);
  return {
    priceMode: resolved.isOnRequest ? 'on_request' : 'fixed',
    withoutPrice: resolved.isOnRequest ? KAMYAMU_PRICE_WITHOUT_SAMAGRI : resolved.withoutPrice,
    withPrice: resolved.isOnRequest ? KAMYAMU_PRICE_WITH_SAMAGRI : resolved.withPrice
  };
}

function buildDraftMap(list) {
  const map = {};
  (list || []).forEach((item) => {
    map[item.id] = buildDraftFromItem(item);
  });
  return map;
}

function applyPricingToItem(item, draft) {
  const isOnReq = draft.priceMode === 'on_request';
  if (isOnReq) {
    return {
      ...item,
      priceMode: 'on_request',
      price: 'On Request',
      priceTe: 'అభ్యర్థన మేరకు',
      withoutSamagriPrice: 0,
      withSamagriPrice: 0
    };
  }
  const withoutVal = Math.max(0, Number(draft.withoutPrice) || 0);
  const withVal = Math.max(0, Number(draft.withPrice) || 0);
  return {
    ...item,
    priceMode: 'fixed',
    price: withoutVal.toLocaleString('en-IN'),
    priceTe: '',
    withoutSamagriPrice: withoutVal,
    withSamagriPrice: withVal
  };
}

export default function AdminKamyamu() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_kamyamu');
      return sortSevasAlphabetically(local ? JSON.parse(local) : KAMYAMU_HOMAMS);
    } catch {
      return sortSevasAlphabetically(KAMYAMU_HOMAMS);
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [priceDrafts, setPriceDrafts] = useState(() => buildDraftMap(getInitialItems()));
  const [dirtyRows, setDirtyRows] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [samagriTarget, setSamagriTarget] = useState(null);
  const [samagriTick, setSamagriTick] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadData();
    syncKamyamuSamagriFromCloud().then(() => setSamagriTick((t) => t + 1));
  }, []);

  const loadData = async () => {
    try {
      const data = await getKamyamuHomams();
      if (data && data.length > 0) {
        const sorted = sortSevasAlphabetically(data);
        setItems(sorted);
        setPriceDrafts(buildDraftMap(sorted));
        localStorage.setItem('srivari_kamyamu', JSON.stringify(sorted));
        window.dispatchEvent(new Event('srivari-kamyamu-updated'));
      }
    } catch {
      // keep local fallback
    }
  };

  const persistHomamUpdate = async (nextItem, updatedList, okMsg) => {
    const sorted = sortSevasAlphabetically(updatedList);
    setItems(sorted);
    localStorage.setItem('srivari_kamyamu', JSON.stringify(sorted));
    window.dispatchEvent(new Event('srivari-kamyamu-updated'));
    setPriceDrafts((prev) => ({ ...prev, [nextItem.id]: buildDraftFromItem(nextItem) }));
    setDirtyRows((prev) => ({ ...prev, [nextItem.id]: false }));

    try {
      await saveKamyamuHomam(nextItem.id, nextItem);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }

    setStatusMsg(okMsg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(pick('Saving...', 'సేవ్ అవుతోంది...'));
    const nextItem = applyPricingToItem(editingItem, {
      priceMode: editingItem.priceMode || 'fixed',
      withoutPrice: editingItem.withoutSamagriPrice,
      withPrice: editingItem.withSamagriPrice
    });

    const exists = items.some((i) => i.id === nextItem.id);
    const updated = exists
      ? items.map((i) => (i.id === nextItem.id ? nextItem : i))
      : [...items, nextItem];

    setEditingItem(null);
    await persistHomamUpdate(
      nextItem,
      updated,
      pick('Homam & pricing saved!', 'హోమం & ధర సేవ్ చేయబడ్డాయి!')
    );
  };

  const updateRowDraft = (id, patch) => {
    setPriceDrafts((prev) => {
      const base = prev[id] || {
        priceMode: 'fixed',
        withoutPrice: KAMYAMU_PRICE_WITHOUT_SAMAGRI,
        withPrice: KAMYAMU_PRICE_WITH_SAMAGRI
      };
      return { ...prev, [id]: { ...base, ...patch } };
    });
    setDirtyRows((prev) => ({ ...prev, [id]: true }));
  };

  const handleSaveRowPrice = async (item) => {
    const draft = priceDrafts[item.id] || buildDraftFromItem(item);
    setStatusMsg(pick('Saving price...', 'ధర సేవ్ అవుతోంది...'));
    const nextItem = applyPricingToItem(item, draft);
    const updated = items.map((i) => (i.id === item.id ? nextItem : i));
    await persistHomamUpdate(
      nextItem,
      updated,
      pick(`Saved pricing for ${item.name}!`, `${item.teluguName || item.name} ధర సేవ్ అయింది!`)
    );
  };

  const handleDelete = async (id) => {
    if (!window.confirm(pick('Delete this Homam?', 'ఈ హోమాన్ని తొలగించాలా?'))) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_kamyamu', JSON.stringify(updated));
    window.dispatchEvent(new Event('srivari-kamyamu-updated'));
    try {
      await deleteKamyamuHomam(id);
    } catch {
      // ignore offline delete error
    }
  };

  const handleAddNew = () => {
    const newId = `homam-${Date.now()}`;
    setSamagriTarget(null);
    setEditingItem({
      no: items.length + 1,
      id: newId,
      name: '',
      teluguName: '',
      category: 'protection',
      desc: '',
      descTe: '',
      duration: '',
      durationTe: '',
      priceMode: 'fixed',
      price: String(KAMYAMU_PRICE_WITHOUT_SAMAGRI),
      withoutSamagriPrice: KAMYAMU_PRICE_WITHOUT_SAMAGRI,
      withSamagriPrice: KAMYAMU_PRICE_WITH_SAMAGRI,
      image: '',
      deity: '',
      deityTe: '',
      fruits: '',
      fruitsTe: ''
    });
  };

  const handleEditClick = (item) => {
    setSamagriTarget(null);
    if (editingItem?.id === item.id) {
      setEditingItem(null);
      return;
    }
    const resolved = resolveHomamPrices(item);
    setEditingItem({
      ...item,
      priceMode: resolved.isOnRequest ? 'on_request' : 'fixed',
      withoutSamagriPrice: resolved.isOnRequest ? KAMYAMU_PRICE_WITHOUT_SAMAGRI : resolved.withoutPrice,
      withSamagriPrice: resolved.isOnRequest ? KAMYAMU_PRICE_WITH_SAMAGRI : resolved.withPrice
    });
  };

  const isEditingExisting = Boolean(editingItem && items.some((i) => i.id === editingItem.id));

  const renderEditForm = () => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>
        {isEditingExisting
          ? pick('Edit Homam', 'హోమం సవరించండి')
          : pick('New Homam', 'కొత్త హోమం')}
      </h3>

          <AdminBilingualField
            labelEn="Name (English):"
            labelTe="Telugu Name:"
            valueEn={editingItem.name || ''}
            valueTe={editingItem.teluguName || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, name: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, teluguName: v }))}
            requiredEn
            requiredTe
          />

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>{pick('Category:', 'వర్గం:')}</label>
              <select
                value={editingItem.category || 'protection'}
                onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                className="admin-input"
              >
                <option value="protection">Protection</option>
                <option value="prosperity">Prosperity</option>
                <option value="health">Health</option>
                <option value="vaishnava">Vaishnava</option>
                <option value="shaiva">Shaiva</option>
                <option value="graha-shanti">Graha Shanti</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>{pick('Pricing Mode:', 'ధర విధానం:')}</label>
              <select
                value={editingItem.priceMode || 'fixed'}
                onChange={(e) =>
                  setEditingItem((prev) => ({ ...prev, priceMode: e.target.value }))
                }
                className="admin-input"
              >
                <option value="fixed">
                  {pick('Fixed Price (Without & With Samagri)', 'నిర్ణీత ధర (సామగ్రి లేకుండా & సామగ్రితో)')}
                </option>
                <option value="on_request">
                  {pick('On Request (No Payment — Auto Send Request to Admin)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు — నేరుగా అడ్మిన్‌కు అభ్యర్థన)')}
                </option>
              </select>
            </div>
          </div>

          {editingItem.priceMode === 'on_request' ? (
            <div
              style={{
                padding: '10px 14px',
                marginBottom: 14,
                background: '#FFF8E9',
                border: '1px solid #C9972D',
                borderRadius: 8,
                color: '#073B2A',
                fontSize: '0.88rem',
                fontWeight: 600
              }}
            >
              {pick(
                'On Request enabled: Public page will show "On Request". Devotees can submit a booking without payment and the request is automatically sent to Admin.',
                'అభ్యర్థన మేరకు ప్రారంభించబడింది: పేజీలో "అభ్యర్థన మేరకు" అని కనిపిస్తుంది మరియు భక్తులు చెల్లింపు లేకుండానే అభ్యర్థన పంపగలరు.'
              )}
            </div>
          ) : (
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label>{pick('Without Samagri Price (₹ INR):', 'పూజా సామగ్రి లేకుండా ధర (₹):')}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingItem.withoutSamagriPrice ?? ''}
                  onChange={(e) =>
                    setEditingItem((prev) => ({ ...prev, withoutSamagriPrice: e.target.value }))
                  }
                  className="admin-input"
                />
              </div>
              <div className="admin-form-group">
                <label>{pick('With Samagri Price (₹ INR):', 'పూజా సామగ్రితో ధర (₹):')}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingItem.withSamagriPrice ?? ''}
                  onChange={(e) =>
                    setEditingItem((prev) => ({ ...prev, withSamagriPrice: e.target.value }))
                  }
                  className="admin-input"
                />
              </div>
            </div>
          )}

          <AdminBilingualField
            labelEn="Duration (English):"
            labelTe="Duration (Telugu):"
            valueEn={editingItem.duration || ''}
            valueTe={editingItem.durationTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, duration: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, durationTe: v }))}
          />

          <AdminImageField
            label={label('image')}
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem({ ...editingItem, image: url })}
            folder="kamyamu"
          />

          <AdminBilingualField
            labelEn="Description (English):"
            labelTe="Description (Telugu):"
            valueEn={editingItem.desc || ''}
            valueTe={editingItem.descTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, desc: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, descTe: v }))}
            multiline
            rows={3}
          />

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success">{label('save')}</button>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>
          {label('cancel')}
        </button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + {pick('Add New Homam', 'కొత్త హోమం జోడించండి')}
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && !isEditingExisting && renderEditForm()}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{label('image')}</th>
              <th>{pick('Name', 'పేరు')}</th>
              <th>{pick('Category', 'వర్గం')}</th>
              <th>{pick('Pricing (Without / With Samagri or On Request)', 'ధర (సామగ్రి లేకుండా / సామగ్రితో / అభ్యర్థన)')}</th>
              <th>{pick('Pooja Samagri', 'పూజా సామగ్రి')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const draft = priceDrafts[item.id] || buildDraftFromItem(item);
              const isOnReq = draft.priceMode === 'on_request';
              const isDirty = Boolean(dirtyRows[item.id]);

              return (
                <React.Fragment key={item.id}>
                  <tr>
                    <td>
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{ width: '50px', height: '35px', objectFit: 'cover', borderRadius: '4px' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </td>
                    <td>
                      <strong>{item.name}</strong>
                      <div style={{ fontSize: '0.85em', color: '#666' }}>{item.teluguName}</div>
                      <div style={{ fontSize: '0.78em', color: '#64748b' }}>{item.duration || '-'}</div>
                    </td>
                  <td><span className="admin-tag">{item.category}</span></td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 250 }}>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                          value={draft.priceMode}
                          onChange={(e) => updateRowDraft(item.id, { priceMode: e.target.value })}
                          style={{
                            padding: '4px 8px',
                            border: '1px solid #DCCB9B',
                            borderRadius: 6,
                            fontSize: '0.82rem',
                            fontWeight: 600,
                            background: isOnReq ? '#FFF8E9' : '#fff',
                            color: '#073B2A'
                          }}
                        >
                          <option value="fixed">{pick('Fixed Price', 'నిర్ణీత ధర')}</option>
                          <option value="on_request">{pick('On Request', 'అభ్యర్థన మేరకు')}</option>
                        </select>

                        <button
                          type="button"
                          className={`admin-btn admin-btn-sm ${isDirty ? 'admin-btn-success' : ''}`}
                          onClick={() => handleSaveRowPrice(item)}
                        >
                          {isDirty ? pick('Save*', 'సేవ్*') : label('save')}
                        </button>
                      </div>

                      {isOnReq ? (
                        <span
                          className="admin-tag"
                          style={{
                            alignSelf: 'flex-start',
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1px solid #fcd34d'
                          }}
                        >
                          {pick('On Request (No Payment Needed)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు)')}
                        </span>
                      ) : (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 600 }}>
                            <span>{pick('Without:', 'లేకుండా:')}</span>
                            <input
                              type="number"
                              min="0"
                              value={draft.withoutPrice}
                              onChange={(e) => updateRowDraft(item.id, { withoutPrice: e.target.value })}
                              style={{ width: 78, padding: '3px 6px', border: '1px solid #ccc', borderRadius: 4 }}
                            />
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 600 }}>
                            <span>{pick('With:', 'సామగ్రితో:')}</span>
                            <input
                              type="number"
                              min="0"
                              value={draft.withPrice}
                              onChange={(e) => updateRowDraft(item.id, { withPrice: e.target.value })}
                              style={{ width: 78, padding: '3px 6px', border: '1px solid #ccc', borderRadius: 4 }}
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    {(() => {
                      const s = getKamyamuSamagriForAdmin(item);
                      const total = (s.main?.length || 0) + (s.fresh?.length || 0) + (s.home?.length || 0);
                      return (
                        <button
                          type="button"
                          className="admin-btn admin-btn-sm"
                          onClick={() => {
                            setEditingItem(null);
                            setSamagriTarget(item);
                          }}
                        >
                          📋 Samagri ({total})
                        </button>
                      );
                    })()}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button
                      className="admin-btn admin-btn-sm"
                      onClick={() => handleEditClick(item)}
                    >
                      {editingItem?.id === item.id ? pick('Close', 'మూసివేయండి') : label('edit')}
                    </button>
                    <button
                      className="admin-btn admin-btn-sm admin-btn-danger"
                      style={{ marginLeft: '6px' }}
                      onClick={() => handleDelete(item.id)}
                    >
                      {label('delete')}
                    </button>
                  </td>
                  </tr>
                  {editingItem?.id === item.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={6}>{renderEditForm()}</td>
                    </tr>
                  )}
                  {samagriTarget?.id === item.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={6}>
                        <AdminKamyamuSamagri
                          homam={samagriTarget}
                          onClose={() => setSamagriTarget(null)}
                          onSaved={(action) => {
                            setSamagriTick((t) => t + 1);
                            setStatusMsg(action === 'reset' ? 'Samagri reset to default!' : 'Pooja Samagri saved!');
                            setTimeout(() => setStatusMsg(''), 3000);
                          }}
                        />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
