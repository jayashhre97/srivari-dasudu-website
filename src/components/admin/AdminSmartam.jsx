import React, { useState, useEffect } from 'react';
import { SMARTAM_FUNCTIONS } from '../../data/smartamData';
import { getSmartamFunctions, saveSmartamFunction, deleteSmartamFunction } from '../../utils/adminDataService';
import { sortSevasAlphabetically } from '../../utils/sortSevas';
import {
  DEFAULT_SERVICE_PRICE,
  getAllServicePrices,
  getServicePrice,
  isServiceOnRequest,
  saveAllServicePrices
} from '../../utils/servicePricing';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import AdminServicePriceControl from './AdminServicePriceControl';
import { useAdminI18n } from '../../utils/adminI18n';

function buildDraftFromItem(item) {
  const onReq = isServiceOnRequest('smartam', item.id, item);
  const resolved = getServicePrice('smartam', item.id, item.price ?? DEFAULT_SERVICE_PRICE);
  return {
    priceMode: onReq ? 'on_request' : 'fixed',
    price: onReq ? DEFAULT_SERVICE_PRICE : resolved
  };
}

function buildDraftMap(list) {
  const map = {};
  (list || []).forEach((item) => {
    map[item.id] = buildDraftFromItem(item);
  });
  return map;
}

function applyPricingToSmartamItem(item, priceMode, rawPrice) {
  if (priceMode === 'on_request') {
    return { ...item, priceMode: 'on_request', price: 'On Request' };
  }
  const numeric = Math.max(0, Number(rawPrice ?? DEFAULT_SERVICE_PRICE) || 0);
  return { ...item, priceMode: 'fixed', price: numeric };
}

export default function AdminSmartam() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_smartam');
      return sortSevasAlphabetically(local ? JSON.parse(local) : SMARTAM_FUNCTIONS);
    } catch {
      return sortSevasAlphabetically(SMARTAM_FUNCTIONS);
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
      const data = await getSmartamFunctions();
      if (data && data.length > 0) {
        const sorted = sortSevasAlphabetically(data);
        setItems(sorted);
        setPriceDrafts(buildDraftMap(sorted));
        localStorage.setItem('srivari_smartam', JSON.stringify(sorted));
        window.dispatchEvent(new Event('srivari-smartam-updated'));
      }
    } catch {
      // keep local fallback
    }
  };

  const persistSmartamUpdate = async (itemToSave, updatedList, okMsg) => {
    const sorted = sortSevasAlphabetically(updatedList);
    setItems(sorted);
    localStorage.setItem('srivari_smartam', JSON.stringify(sorted));
    window.dispatchEvent(new Event('srivari-smartam-updated'));
    setPriceDrafts((prev) => ({ ...prev, [itemToSave.id]: buildDraftFromItem(itemToSave) }));
    setDirtyRows((prev) => ({ ...prev, [itemToSave.id]: false }));

    const allPrices = getAllServicePrices();
    allPrices.smartam = {
      ...(allPrices.smartam || {}),
      [itemToSave.id]: itemToSave.priceMode === 'on_request' ? 'on_request' : Number(itemToSave.price)
    };
    await saveAllServicePrices(allPrices);

    try {
      await saveSmartamFunction(itemToSave.id, itemToSave);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }

    setStatusMsg(okMsg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(pick('Saving...', 'సేవ్ అవుతోంది...'));
    const itemToSave = applyPricingToSmartamItem(
      editingItem,
      editingItem.priceMode || 'fixed',
      editingItem.price
    );
    const exists = items.some((i) => i.id === itemToSave.id);
    const updated = exists
      ? items.map((i) => (i.id === itemToSave.id ? itemToSave : i))
      : [...items, itemToSave];

    setEditingItem(null);
    await persistSmartamUpdate(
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
    const itemToSave = applyPricingToSmartamItem(item, draft.priceMode, draft.price);
    const updated = items.map((i) => (i.id === item.id ? itemToSave : i));
    await persistSmartamUpdate(
      itemToSave,
      updated,
      pick(`Price saved for ${item.name}!`, `${item.teluguName || item.name} ధర సేవ్ అయింది!`)
    );
  };

  const handleDelete = async (id) => {
    if (!window.confirm(pick('Delete this function?', 'ఈ కార్యక్రమాన్ని తొలగించాలా?'))) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_smartam', JSON.stringify(updated));
    window.dispatchEvent(new Event('srivari-smartam-updated'));
    try {
      await deleteSmartamFunction(id);
    } catch {
      // ignore offline delete error
    }
  };

  const handleAddNew = () => {
    const newId = `smartam-${Date.now()}`;
    setEditingItem({
      no: items.length + 1,
      id: newId,
      name: '',
      teluguName: '',
      subtitle: '',
      subtitleTe: '',
      desc: '',
      descTe: '',
      deity: '',
      deityTe: '',
      duration: '',
      durationTe: '',
      location: '',
      locationTe: '',
      image: '',
      significance: '',
      significanceTe: '',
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
          ? pick('Edit Function', 'కార్యక్రమం సవరించండి')
          : pick('New Function', 'కొత్త కార్యక్రమం')}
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

          <AdminBilingualField
            labelEn="Subtitle (English):"
            labelTe="Subtitle (Telugu):"
            valueEn={editingItem.subtitle || ''}
            valueTe={editingItem.subtitleTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, subtitle: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, subtitleTe: v }))}
          />

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Duration (English):</label>
              <input
                type="text"
                value={editingItem.duration || ''}
                onChange={(e) => setEditingItem({ ...editingItem, duration: e.target.value })}
                className="admin-input"
              />
            </div>
            <div className="admin-form-group">
              <label>Location (English):</label>
              <input
                type="text"
                value={editingItem.location || ''}
                onChange={(e) => setEditingItem({ ...editingItem, location: e.target.value })}
                className="admin-input"
              />
            </div>
            <div className="admin-form-group">
              <label>{pick('Pricing Mode:', 'ధర విధానం:')}</label>
              <select
                value={editingItem.priceMode || 'fixed'}
                onChange={(e) => setEditingItem((prev) => ({ ...prev, priceMode: e.target.value }))}
                className="admin-input"
              >
                <option value="fixed">{pick('Fixed Price (₹)', 'నిర్ణీత ధర (₹)')}</option>
                <option value="on_request">
                  {pick('On Request (No Payment — Auto Send Request)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు)')}
                </option>
              </select>
            </div>
            {editingItem.priceMode !== 'on_request' && (
              <div className="admin-form-group">
                <label>{pick('Price (₹ INR):', 'ధర (₹ INR):')}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingItem.price ?? DEFAULT_SERVICE_PRICE}
                  onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                  className="admin-input"
                />
              </div>
            )}
          </div>

          <AdminImageField
            label={label('image')}
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem({ ...editingItem, image: url })}
            folder="smartam"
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
          + {pick('Add New Smartam Function', 'కొత్త స్మార్త కార్యక్రమం జోడించండి')}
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
              <th>{pick('Subtitle', 'ఉప శీర్షిక')}</th>
              <th>{pick('Duration', 'సమయం')}</th>
              <th>{pick('Price / On Request', 'ధర / అభ్యర్థన మేరకు')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const draft = priceDrafts[item.id] || buildDraftFromItem(item);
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
                  </td>
                  <td>{item.subtitle}</td>
                  <td>{item.duration || '-'}</td>
                  <td>
                    <AdminServicePriceControl
                      priceMode={draft.priceMode}
                      price={draft.price}
                      isDirty={Boolean(dirtyRows[item.id])}
                      onModeChange={(val) => updateRowDraft(item.id, { priceMode: val })}
                      onPriceChange={(val) => updateRowDraft(item.id, { price: val })}
                      onSave={() => handleSaveRowPrice(item)}
                    />
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="admin-btn admin-btn-sm" onClick={() => handleEditClick(item)}>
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
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
