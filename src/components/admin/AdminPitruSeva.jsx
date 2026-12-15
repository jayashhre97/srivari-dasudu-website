import React, { useState, useEffect } from 'react';
import { PITRU_SERVICES } from '../../data/pitruSevaData';
import { getPitruSevaServices, savePitruSevaService, deletePitruSevaService } from '../../utils/adminDataService';
import { sortSevasAlphabetically } from '../../utils/sortSevas';
import AdminDurationField from './AdminDurationField';
import {
  DEFAULT_SERVICE_PRICE,
  getAllServicePrices,
  getServicePrice,
  isServiceOnRequest,
  saveAllServicePrices
} from '../../utils/servicePricing';
import AdminBilingualField from './AdminBilingualField';
import { useAdminI18n } from '../../utils/adminI18n';

function buildDraftFromItem(item) {
  const onRequest = isServiceOnRequest('pitruSeva', item.id, item);
  const resolvedPrice = getServicePrice('pitruSeva', item.id, item.price ?? DEFAULT_SERVICE_PRICE);
  return {
    priceMode: onRequest ? 'on_request' : 'fixed',
    price: onRequest ? DEFAULT_SERVICE_PRICE : resolvedPrice
  };
}

function buildDraftMap(list) {
  const map = {};
  (list || []).forEach((item) => {
    map[item.id] = buildDraftFromItem(item);
  });
  return map;
}

function applyPricingToPitruItem(item, priceMode, rawPrice) {
  if (priceMode === 'on_request') {
    return {
      ...item,
      priceMode: 'on_request',
      price: 'On Request'
    };
  }
  const numeric = Math.max(0, Number(rawPrice ?? DEFAULT_SERVICE_PRICE) || 0);
  return {
    ...item,
    priceMode: 'fixed',
    price: numeric
  };
}

export default function AdminPitruSeva() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_pitru_seva');
      return sortSevasAlphabetically(local ? JSON.parse(local) : PITRU_SERVICES);
    } catch {
      return sortSevasAlphabetically(PITRU_SERVICES);
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [priceDrafts, setPriceDrafts] = useState(() => buildDraftMap(getInitialItems()));
  const [dirtyRows, setDirtyRows] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getPitruSevaServices();
      if (data && data.length > 0) {
        const sorted = sortSevasAlphabetically(data);
        setItems(sorted);
        setPriceDrafts(buildDraftMap(sorted));
        localStorage.setItem('srivari_pitru_seva', JSON.stringify(sorted));
        window.dispatchEvent(new Event('srivari-pitru-updated'));
      }
    } catch {
      // keep local fallback
    }
  };

  const persistPitruUpdate = async (itemToSave, updatedList, okMsg) => {
    const sorted = sortSevasAlphabetically(updatedList);
    setItems(sorted);
    localStorage.setItem('srivari_pitru_seva', JSON.stringify(sorted));
    window.dispatchEvent(new Event('srivari-pitru-updated'));
    setPriceDrafts((prev) => ({ ...prev, [itemToSave.id]: buildDraftFromItem(itemToSave) }));
    setDirtyRows((prev) => ({ ...prev, [itemToSave.id]: false }));

    const allPrices = getAllServicePrices();
    allPrices.pitruSeva = {
      ...(allPrices.pitruSeva || {}),
      [itemToSave.id]: itemToSave.priceMode === 'on_request' ? 'on_request' : Number(itemToSave.price)
    };
    await saveAllServicePrices(allPrices);

    try {
      await savePitruSevaService(itemToSave.id, itemToSave);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }

    setStatusMsg(okMsg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(pick('Saving...', 'సేవ్ అవుతోంది...'));
    const itemToSave = applyPricingToPitruItem(
      editingItem,
      editingItem.priceMode || 'fixed',
      editingItem.price
    );

    const exists = items.some((i) => i.id === itemToSave.id);
    const updated = exists
      ? items.map((i) => (i.id === itemToSave.id ? itemToSave : i))
      : [...items, itemToSave];

    setEditingItem(null);
    await persistPitruUpdate(
      itemToSave,
      updated,
      pick('Saved successfully!', 'విజయవంతంగా సేవ్ అయింది!')
    );
  };

  const updateRowDraft = (id, patch) => {
    setPriceDrafts((prev) => {
      const base = prev[id] || { priceMode: 'fixed', price: DEFAULT_SERVICE_PRICE };
      return { ...prev, [id]: { ...base, ...patch } };
    });
    setDirtyRows((prev) => ({ ...prev, [id]: true }));
  };

  const handleSaveRowPrice = async (item) => {
    const draft = priceDrafts[item.id] || buildDraftFromItem(item);
    setStatusMsg(pick('Saving price...', 'ధర సేవ్ అవుతోంది...'));
    const itemToSave = applyPricingToPitruItem(item, draft.priceMode, draft.price);
    const updated = items.map((i) => (i.id === item.id ? itemToSave : i));
    await persistPitruUpdate(
      itemToSave,
      updated,
      pick(`Price saved for ${item.title}!`, `${item.titleTe || item.title} ధర సేవ్ అయింది!`)
    );
  };

  const handleDelete = async (id) => {
    if (!window.confirm(pick('Delete this Pitru Seva service?', 'ఈ పితృ సేవను తొలగించాలా?'))) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_pitru_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('srivari-pitru-updated'));
    try {
      await deletePitruSevaService(id);
    } catch {
      // ignore offline delete failure
    }
  };

  const handleAddNew = () => {
    setEditingItem({
      id: `pitru-${Date.now()}`,
      title: '',
      titleTe: '',
      subtitle: '',
      subtitleTe: '',
      desc: '',
      descTe: '',
      benefits: '',
      benefitsTe: '',
      action: 'Book Seva',
      actionTe: 'సేవ బుక్ చేయండి',
      duration: '1.5 Hours',
      durationTe: '1.5 గంటలు',
      priceMode: 'fixed',
      price: DEFAULT_SERVICE_PRICE
    });
  };

  const handleEditClick = (item) => {
    if (editingItem?.id === item.id) {
      setEditingItem(null);
      return;
    }
    const draft = buildDraftFromItem(item);
    setEditingItem({
      ...item,
      priceMode: draft.priceMode,
      price: draft.price
    });
  };

  const isEditingExisting = Boolean(editingItem && items.some((i) => i.id === editingItem.id));

  const renderEditForm = () => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>
        {isEditingExisting
          ? pick('Edit Pitru Seva Service', 'పితృ సేవ సవరించండి')
          : pick('New Pitru Seva Service', 'కొత్త పితృ సేవ')}
      </h3>

          <AdminBilingualField
            labelEn="Title (English):"
            labelTe="Title (Telugu):"
            valueEn={editingItem.title || ''}
            valueTe={editingItem.titleTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, title: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, titleTe: v }))}
            requiredEn
          />

          <AdminBilingualField
            labelEn="Subtitle (English):"
            labelTe="Subtitle (Telugu):"
            valueEn={editingItem.subtitle || ''}
            valueTe={editingItem.subtitleTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, subtitle: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, subtitleTe: v }))}
          />

          <AdminBilingualField
            labelEn="Button Text (English):"
            labelTe="Button Text (Telugu):"
            valueEn={editingItem.action || ''}
            valueTe={editingItem.actionTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, action: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, actionTe: v }))}
          />

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>{pick('Pricing Mode:', 'ధర విధానం:')}</label>
              <select
                value={editingItem.priceMode || 'fixed'}
                onChange={(e) => setEditingItem((prev) => ({ ...prev, priceMode: e.target.value }))}
                className="admin-input"
              >
                <option value="fixed">{pick('Fixed Price (₹)', 'నిర్ణీత ధర (₹)')}</option>
                <option value="on_request">
                  {pick('On Request (No Payment — Auto Send Request to Admin)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు — నేరుగా అడ్మిన్‌కు అభ్యర్థన)')}
                </option>
              </select>
            </div>

            {editingItem.priceMode !== 'on_request' && (
              <div className="admin-form-group">
                <label>{pick('Price (₹ INR):', 'ధర (₹ INR):')}</label>
                <input
                  type="number"
                  min="0"
                  value={editingItem.price ?? DEFAULT_SERVICE_PRICE}
                  onChange={(e) => setEditingItem((prev) => ({ ...prev, price: e.target.value }))}
                  required
                  className="admin-input"
                />
              </div>
            )}
          </div>

          <AdminDurationField
            valueEn={editingItem.duration || ''}
            valueTe={editingItem.durationTe || ''}
            onChange={({ duration, durationTe }) =>
              setEditingItem((prev) => ({ ...prev, duration, durationTe }))
            }
          />

          {editingItem.priceMode === 'on_request' && (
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
                'On Request enabled: Devotees will see "On Request" and their booking request is sent directly to Admin without requiring payment.',
                'అభ్యర్థన మేరకు ప్రారంభించబడింది: భక్తులకు "అభ్యర్థన మేరకు" అని కనిపిస్తుంది మరియు చెల్లింపు లేకుండానే అభ్యర్థన నేరుగా అడ్మిన్‌కు పంపబడుతుంది.'
              )}
            </div>
          )}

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

          <AdminBilingualField
            labelEn="Benefits (English):"
            labelTe="Benefits (Telugu):"
            valueEn={editingItem.benefits || ''}
            valueTe={editingItem.benefitsTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, benefits: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, benefitsTe: v }))}
            multiline
            rows={2}
          />

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success">{label('save')}</button>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>{label('cancel')}</button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          {pick('+ Add Pitru Seva Service', '+ కొత్త పితృ సేవను జోడించండి')}
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && !isEditingExisting && renderEditForm()}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{pick('Service Name', 'సేవ పేరు')}</th>
              <th>{pick('Subtitle', 'ఉప శీర్షిక')}</th>
              <th>{pick('Price / On Request', 'ధర / అభ్యర్థన మేరకు')}</th>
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
                      <strong>{item.title}</strong>
                      <div style={{ fontSize: '0.85em', color: '#666' }}>{item.titleTe}</div>
                      {item.duration && (
                        <div style={{ fontSize: '0.78em', color: '#4F6354', marginTop: 2 }}>
                          ⏱ {item.duration}
                        </div>
                      )}
                  </td>
                  <td>{item.subtitle}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 230 }}>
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
                        <option value="fixed">{pick('Fixed (₹)', 'నిర్ణీత ధర (₹)')}</option>
                        <option value="on_request">{pick('On Request', 'అభ్యర్థన మేరకు')}</option>
                      </select>

                      {isOnReq ? (
                        <span
                          className="admin-tag"
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1px solid #fcd34d'
                          }}
                        >
                          {pick('On Request', 'అభ్యర్థన మేరకు')}
                        </span>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          value={draft.price}
                          onChange={(e) => updateRowDraft(item.id, { price: e.target.value })}
                          style={{ width: 82, padding: '4px 6px', border: '1px solid #ccc', borderRadius: 4 }}
                        />
                      )}

                      <button
                        type="button"
                        className={`admin-btn admin-btn-sm ${isDirty ? 'admin-btn-success' : ''}`}
                        onClick={() => handleSaveRowPrice(item)}
                      >
                        {isDirty ? pick('Save*', 'సేవ్*') : label('save')}
                      </button>
                    </div>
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
                      <td colSpan={4}>{renderEditForm()}</td>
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
