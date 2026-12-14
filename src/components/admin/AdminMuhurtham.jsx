import React, { useEffect, useState } from 'react';
import { MUHURTHAM_CEREMONIES } from '../../data/muhurthamData';
import {
  getMuhurthams,
  saveMuhurtham,
  deleteMuhurtham
} from '../../utils/adminDataService';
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

const STORAGE_KEY = 'srivari_muhurthams';
const UPDATE_EVENT = 'srivari-muhurtham-updated';

function buildDraftFromItem(item) {
  const onReq = isServiceOnRequest('muhurtham', item.id, item);
  const resolved = getServicePrice('muhurtham', item.id, item.price ?? DEFAULT_SERVICE_PRICE);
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

function applyPricingToMuhurthamItem(item, priceMode, rawPrice) {
  if (priceMode === 'on_request') {
    return { ...item, priceMode: 'on_request', price: 'On Request' };
  }
  const numeric = Math.max(0, Number(rawPrice ?? DEFAULT_SERVICE_PRICE) || 0);
  return { ...item, priceMode: 'fixed', price: numeric };
}

export default function AdminMuhurtham() {
  const { label, pick } = useAdminI18n();

  const getInitialItems = () => {
    try {
      const local = localStorage.getItem(STORAGE_KEY);
      return sortSevasAlphabetically(local ? JSON.parse(local) : MUHURTHAM_CEREMONIES);
    } catch {
      return sortSevasAlphabetically(MUHURTHAM_CEREMONIES);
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
      const data = await getMuhurthams();
      if (data && data.length > 0) {
        const sorted = sortSevasAlphabetically(data);
        setItems(sorted);
        setPriceDrafts(buildDraftMap(sorted));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
        window.dispatchEvent(new Event(UPDATE_EVENT));
      }
    } catch {
      // keep local fallback
    }
  };

  const persistLocal = (nextItems) => {
    const sorted = sortSevasAlphabetically(nextItems);
    setItems(sorted);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new Event(UPDATE_EVENT));
  };

  const persistMuhurthamUpdate = async (itemToSave, updatedList, okMsg) => {
    persistLocal(updatedList);
    setPriceDrafts((prev) => ({ ...prev, [itemToSave.id]: buildDraftFromItem(itemToSave) }));
    setDirtyRows((prev) => ({ ...prev, [itemToSave.id]: false }));

    const allPrices = getAllServicePrices();
    allPrices.muhurtham = {
      ...(allPrices.muhurtham || {}),
      [itemToSave.id]: itemToSave.priceMode === 'on_request' ? 'on_request' : Number(itemToSave.price)
    };
    await saveAllServicePrices(allPrices);

    try {
      await saveMuhurtham(itemToSave.id, itemToSave);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }

    setStatusMsg(okMsg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(pick('Saving...', 'సేవ్ అవుతోంది...'));
    const itemToSave = applyPricingToMuhurthamItem(
      editingItem,
      editingItem.priceMode || 'fixed',
      editingItem.price
    );

    const exists = items.some((i) => i.id === itemToSave.id);
    const updated = exists
      ? items.map((i) => (i.id === itemToSave.id ? itemToSave : i))
      : [...items, itemToSave];

    setEditingItem(null);
    await persistMuhurthamUpdate(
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
    const itemToSave = applyPricingToMuhurthamItem(item, draft.priceMode, draft.price);
    const updated = items.map((i) => (i.id === item.id ? itemToSave : i));
    await persistMuhurthamUpdate(
      itemToSave,
      updated,
      pick(`Price saved for ${item.titleEn}!`, `${item.titleTe || item.titleEn} ధర సేవ్ అయింది!`)
    );
  };

  const handleDelete = async (id) => {
    if (!window.confirm(pick('Delete this Muhurtham ceremony?', 'ఈ ముహూర్త కార్యక్రమాన్ని తొలగించాలా?'))) {
      return;
    }
    const updated = items.filter((i) => i.id !== id);
    persistLocal(updated);

    const allPrices = getAllServicePrices();
    if (allPrices.muhurtham && id in allPrices.muhurtham) {
      const nextMuhurthamPrices = { ...allPrices.muhurtham };
      delete nextMuhurthamPrices[id];
      allPrices.muhurtham = nextMuhurthamPrices;
      await saveAllServicePrices(allPrices);
    }

    try {
      await deleteMuhurtham(id);
    } catch {
      // ignore cloud delete failure when offline
    }
  };

  const handleAddNew = () => {
    const newId = `muhurtham-${Date.now()}`;
    setEditingItem({
      id: newId,
      titleEn: '',
      titleTe: '',
      subtitleEn: '',
      subtitleTe: '',
      descEn: '',
      descTe: '',
      image: '',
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
          ? pick('Edit Muhurtham Ceremony', 'ముహూర్త కార్యక్రమం సవరించండి')
          : pick('New Muhurtham Ceremony', 'కొత్త ముహూర్త కార్యక్రమం')}
      </h3>

          <AdminBilingualField
            labelEn="Title (English):"
            labelTe="Title (Telugu):"
            valueEn={editingItem.titleEn || ''}
            valueTe={editingItem.titleTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, titleEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, titleTe: v }))}
            requiredEn
            requiredTe
          />

          <AdminBilingualField
            labelEn="Subtitle (English):"
            labelTe="Subtitle (Telugu):"
            valueEn={editingItem.subtitleEn || ''}
            valueTe={editingItem.subtitleTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, subtitleEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, subtitleTe: v }))}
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
                  {pick('On Request (No Payment — Auto Send Request)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు)')}
                </option>
              </select>
            </div>
            {editingItem.priceMode !== 'on_request' && (
              <div className="admin-form-group">
                <label>{pick('Consultation Fee (₹ INR):', 'ముహూర్త రుసుము (₹ INR):')}</label>
                <input
                  type="number"
                  min="0"
                  value={editingItem.price ?? DEFAULT_SERVICE_PRICE}
                  onChange={(e) => setEditingItem((prev) => ({ ...prev, price: e.target.value }))}
                  className="admin-input"
                  required
                />
              </div>
            )}
          </div>

          <AdminImageField
            label={label('image')}
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem((prev) => ({ ...prev, image: url }))}
            folder="muhurtham"
          />

          <AdminBilingualField
            labelEn="Description (English):"
            labelTe="Description (Telugu):"
            valueEn={editingItem.descEn || ''}
            valueTe={editingItem.descTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, descEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, descTe: v }))}
            multiline
            rows={3}
          />

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success">{label('save')}</button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => setEditingItem(null)}
        >
          {label('cancel')}
        </button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          {pick('+ Add New Muhurtham', '+ కొత్త ముహూర్తం జోడించండి')}
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && !isEditingExisting && renderEditForm()}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{label('image')}</th>
              <th>{pick('Ceremony Title', 'కార్యక్రమం పేరు')}</th>
              <th>{pick('Subtitle', 'ఉప శీర్షిక')}</th>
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
                      alt={item.titleEn}
                      style={{ width: '50px', height: '35px', objectFit: 'cover', borderRadius: '4px' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </td>
                  <td>
                    <strong>{item.titleEn}</strong>
                    <div style={{ fontSize: '0.85em', color: '#666' }}>{item.titleTe}</div>
                  </td>
                  <td>{item.subtitleEn || '-'}</td>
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
                      <td colSpan={5}>{renderEditForm()}</td>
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
