import React, { useState, useEffect } from 'react';
import { SMARTA_SEVA_HAVANALU, mergeDefaultSamuhikaHavanalu } from '../../data/smartaSevaData';
import { getSmartaSevaHavanalu, saveSmartaSevaHavanam, deleteSmartaSevaHavanam } from '../../utils/adminDataService';
import { sortSevasAlphabetically } from '../../utils/sortSevas';
import {
  HAVANAM_MAX_SLOTS,
  getHavanamSlotInfo,
  setHavanamSlots,
  resetHavanamSlots,
  syncHavanamSlotsFromCloud
} from '../../utils/havanamSlots';
import { getHavanamDates, getUpcomingHavanamDates, saveHavanamDates, syncHavanamDatesFromCloud } from '../../utils/havanamDates';
import { useAdminI18n } from '../../utils/adminI18n';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import AdminYearCalendar from './AdminYearCalendar';
import AdminServicePriceControl from './AdminServicePriceControl';

function isHavanamOnRequest(item) {
  return item?.priceMode === 'on_request' || /on\s*request/i.test(String(item?.cost || ''));
}

function parseHavanamNumericCost(costStr) {
  const num = Number(String(costStr || '').replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 1116;
}

function buildCostDraftFromItem(item) {
  const onReq = isHavanamOnRequest(item);
  return {
    priceMode: onReq ? 'on_request' : 'fixed',
    price: onReq ? 1116 : parseHavanamNumericCost(item.cost)
  };
}

function buildCostDrafts(list) {
  const map = {};
  (list || []).forEach((item) => {
    map[item.id] = buildCostDraftFromItem(item);
  });
  return map;
}

function applyCostToHavanam(item, priceMode, rawPrice) {
  if (priceMode === 'on_request') {
    return { ...item, priceMode: 'on_request', cost: 'On Request' };
  }
  const num = Math.max(0, Number(rawPrice ?? 1116) || 0);
  return { ...item, priceMode: 'fixed', cost: `₹${num.toLocaleString('en-IN')}` };
}

function buildSlotDrafts(list) {
  const drafts = {};
  (list || []).forEach((item) => {
    const info = getHavanamSlotInfo(item.id, item.maxSlots);
    drafts[item.id] = { booked: info.booked, max: info.max };
  });
  return drafts;
}

export default function AdminSmartaSeva() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_smarta_seva');
      return sortSevasAlphabetically(local ? mergeDefaultSamuhikaHavanalu(JSON.parse(local)) : SMARTA_SEVA_HAVANALU);
    } catch {
      return sortSevasAlphabetically(SMARTA_SEVA_HAVANALU);
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [slotDrafts, setSlotDrafts] = useState(() => buildSlotDrafts(getInitialItems()));
  const [costDrafts, setCostDrafts] = useState(() => buildCostDrafts(getInitialItems()));
  const [dirtySlots, setDirtySlots] = useState({});
  const [dirtyCosts, setDirtyCosts] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [calendarTarget, setCalendarTarget] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [slotTick, setSlotTick] = useState(0);

  const refreshSlotDrafts = (list = items) => {
    setSlotDrafts(buildSlotDrafts(list));
    setSlotTick((t) => t + 1);
  };

  const handleSlotDraftChange = (havanamId, field, value) => {
    setSlotDrafts((prev) => {
      const base = prev[havanamId] || getHavanamSlotInfo(havanamId);
      return {
        ...prev,
        [havanamId]: {
          ...base,
          [field]: value
        }
      };
    });
    setDirtySlots((prev) => ({ ...prev, [havanamId]: true }));
  };

  const handleSaveSlots = async (item) => {
    const draft = slotDrafts[item.id] || getHavanamSlotInfo(item.id, item.maxSlots);
    setStatusMsg(pick('Saving slots...', 'స్లాట్లు సేవ్ అవుతున్నాయి...'));
    const nextInfo = await setHavanamSlots(item.id, {
      maxSlots: draft.max,
      booked: draft.booked
    });
    setSlotDrafts((prev) => ({
      ...prev,
      [item.id]: { booked: nextInfo.booked, max: nextInfo.max }
    }));
    setDirtySlots((prev) => ({ ...prev, [item.id]: false }));
    setSlotTick((t) => t + 1);
    setStatusMsg(pick('Slots saved!', 'స్లాట్లు సేవ్ చేయబడ్డాయి!'));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleAddSlot = async (item) => {
    setStatusMsg(pick('Adding slot...', 'స్లాట్ జోడించబడుతోంది...'));
    const currentDraft = slotDrafts[item.id] || getHavanamSlotInfo(item.id, item.maxSlots);
    const currentMax = Math.max(0, parseInt(currentDraft.max, 10) || 0);
    const currentBooked = Math.max(0, parseInt(currentDraft.booked, 10) || 0);
    const nextInfo = await setHavanamSlots(item.id, {
      maxSlots: currentMax + 1,
      booked: currentBooked
    });
    setSlotDrafts((prev) => ({
      ...prev,
      [item.id]: { booked: nextInfo.booked, max: nextInfo.max }
    }));
    setDirtySlots((prev) => ({ ...prev, [item.id]: false }));
    setSlotTick((t) => t + 1);
    setStatusMsg(pick('Added 1 slot & saved!', '1 స్లాట్ జోడించి సేవ్ చేయబడింది!'));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleResetSlots = async (item) => {
    setStatusMsg(pick('Resetting booked slots...', 'బుక్ చేసిన స్లాట్లు రీసెట్ అవుతున్నాయి...'));
    const nextInfo = await resetHavanamSlots(item.id);
    setSlotDrafts((prev) => ({
      ...prev,
      [item.id]: { booked: nextInfo.booked, max: nextInfo.max }
    }));
    setDirtySlots((prev) => ({ ...prev, [item.id]: false }));
    setSlotTick((t) => t + 1);
    setStatusMsg(pick('Booked slots reset to 0 & saved!', 'బుక్ చేసిన స్లాట్లు 0కి రీసెట్ అయ్యాయి!'));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  useEffect(() => {
    loadData();
    syncHavanamDatesFromCloud().then(() => setSlotTick((t) => t + 1));
    syncHavanamSlotsFromCloud().then(() => refreshSlotDrafts());

    const onSlotsUpdated = () => refreshSlotDrafts();
    window.addEventListener('havanam-slots-updated', onSlotsUpdated);
    return () => window.removeEventListener('havanam-slots-updated', onSlotsUpdated);
  }, []);

  const handleOpenCalendar = (item) => {
    setEditingItem(null);
    setCalendarTarget({
      id: item.id,
      nameEn: item.nameEn || item.nameTe || 'Havanam',
      dates: getHavanamDates(item.id)
    });
  };

  const handleSaveCalendarDates = async () => {
    if (!calendarTarget) return;
    setStatusMsg('Saving dates...');
    await saveHavanamDates(calendarTarget.id, calendarTarget.dates);
    setSlotTick((t) => t + 1);
    setCalendarTarget(null);
    setStatusMsg('Havanam dates saved!');
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const loadData = async () => {
    try {
      const data = await getSmartaSevaHavanalu();
      if (data && data.length > 0) {
        const merged = sortSevasAlphabetically(mergeDefaultSamuhikaHavanalu(data));
        setItems(merged);
        localStorage.setItem('srivari_smarta_seva', JSON.stringify(merged));
        window.dispatchEvent(new Event('samuhika-updated'));
        setSlotDrafts(buildSlotDrafts(merged));
        setCostDrafts(buildCostDrafts(merged));
      }
    } catch {
      // keep local fallback
    }
  };

  const updateCostDraft = (id, patch) => {
    setCostDrafts((prev) => {
      const base = prev[id] || { priceMode: 'fixed', price: 1116 };
      return { ...prev, [id]: { ...base, ...patch } };
    });
    setDirtyCosts((prev) => ({ ...prev, [id]: true }));
  };

  const handleSaveRowCost = async (item) => {
    const draft = costDrafts[item.id] || buildCostDraftFromItem(item);
    setStatusMsg(pick('Saving cost...', 'ధర సేవ్ అవుతోంది...'));
    const nextItem = applyCostToHavanam(item, draft.priceMode, draft.price);
    const updated = sortSevasAlphabetically(items.map((i) => (i.id === item.id ? nextItem : i)));
    setItems(updated);
    localStorage.setItem('srivari_smarta_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('samuhika-updated'));
    setCostDrafts((prev) => ({ ...prev, [item.id]: buildCostDraftFromItem(nextItem) }));
    setDirtyCosts((prev) => ({ ...prev, [item.id]: false }));
    try {
      await saveSmartaSevaHavanam(nextItem.id, nextItem);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }
    setStatusMsg(pick(`Saved pricing for ${item.nameEn}!`, `${item.nameTe || item.nameEn} ధర సేవ్ అయింది!`));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    const { _scheduledDates, _bookedSlots, _priceNumeric, ...rest } = editingItem;
    const parsedMax = Math.max(0, Number(rest.maxSlots ?? HAVANAM_MAX_SLOTS) || 0);
    const cleanItem = applyCostToHavanam(
      { ...rest, maxSlots: parsedMax },
      rest.priceMode || 'fixed',
      _priceNumeric ?? parseHavanamNumericCost(rest.cost)
    );

    const exists = items.some((i) => i.id === cleanItem.id);
    const updated = sortSevasAlphabetically(
      exists
        ? items.map((i) => (i.id === cleanItem.id ? cleanItem : i))
        : [...items, cleanItem]
    );

    setItems(updated);
    localStorage.setItem('srivari_smarta_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('samuhika-updated'));
    setCostDrafts((prev) => ({ ...prev, [cleanItem.id]: buildCostDraftFromItem(cleanItem) }));
    setDirtyCosts((prev) => ({ ...prev, [cleanItem.id]: false }));

    try {
      await saveSmartaSevaHavanam(cleanItem.id, cleanItem);
    } catch {
      console.warn('Cloudflare sync failed, stored locally');
    }

    await setHavanamSlots(cleanItem.id, {
      maxSlots: parsedMax,
      booked: _bookedSlots !== undefined ? _bookedSlots : getHavanamSlotInfo(cleanItem.id, parsedMax).booked
    });

    if (Array.isArray(_scheduledDates)) {
      await saveHavanamDates(cleanItem.id, _scheduledDates);
    }

    refreshSlotDrafts(updated);
    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this Havanam?')) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_smarta_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('samuhika-updated'));
    try {
      await deleteSmartaSevaHavanam(id);
    } catch {
      // ignore offline delete error
    }
  };

  const handleAddNew = () => {
    const newId = `havanam-${Date.now()}`;
    setCalendarTarget(null);
    setEditingItem({
      no: items.length + 1,
      id: newId,
      nameEn: '',
      nameTe: '',
      scheduleEn: '',
      scheduleTe: '',
      cost: '₹1,116',
      priceMode: 'fixed',
      _priceNumeric: 1116,
      maxSlots: HAVANAM_MAX_SLOTS,
      _bookedSlots: 0,
      limitedSeatsEn: 'Limited Seats Only',
      limitedSeatsTe: 'పరిమిత సీట్లు మాత్రమే',
      deityEn: '',
      deityTe: '',
      image: '',
      descEn: '',
      descTe: '',
      highlightsEn: [],
      highlightsTe: []
    });
  };

  const isEditingExisting = Boolean(editingItem && items.some((i) => i.id === editingItem.id));

  const renderEditForm = () => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>{isEditingExisting ? 'Edit Havanam' : 'New Havanam'}</h3>

          <AdminBilingualField
            labelEn="Name (English):"
            labelTe="Name (Telugu):"
            valueEn={editingItem.nameEn || ''}
            valueTe={editingItem.nameTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, nameEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, nameTe: v }))}
            requiredEn
            requiredTe
          />

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Schedule (English):</label>
              <input
                type="text"
                value={editingItem.scheduleEn || ''}
                onChange={(e) => setEditingItem({ ...editingItem, scheduleEn: e.target.value })}
                placeholder="Every Month • Chitta Nakshatra"
                className="admin-input"
              />
            </div>
            <div className="admin-form-group">
              <label>{pick('Pricing Mode:', 'ధర విధానం:')}</label>
              <select
                value={editingItem.priceMode || 'fixed'}
                onChange={(e) => setEditingItem({ ...editingItem, priceMode: e.target.value })}
                className="admin-input"
              >
                <option value="fixed">{pick('Fixed Price (₹)', 'నిర్ణీత ధర (₹)')}</option>
                <option value="on_request">{pick('On Request (No Payment)', 'అభ్యర్థన మేరకు (చెల్లింపు లేదు)')}</option>
              </select>
            </div>
            {editingItem.priceMode !== 'on_request' && (
              <div className="admin-form-group">
                <label>{pick('Cost / Dakshina (₹ INR):', 'రుసుము (₹ INR):')}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={editingItem._priceNumeric ?? parseHavanamNumericCost(editingItem.cost)}
                  onChange={(e) => setEditingItem({ ...editingItem, _priceNumeric: e.target.value })}
                  className="admin-input"
                />
              </div>
            )}
            <div className="admin-form-group">
              <label>{pick('Max Slots:', 'గరిష్ట స్లాట్లు:')}</label>
              <input
                type="number"
                min="0"
                value={editingItem.maxSlots ?? HAVANAM_MAX_SLOTS}
                onChange={(e) => setEditingItem({ ...editingItem, maxSlots: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <AdminYearCalendar
            havanamName={editingItem.nameEn || 'New Havanam'}
            selectedDates={editingItem._scheduledDates ?? getHavanamDates(editingItem.id)}
            onChange={async (nextDates) => {
              setEditingItem((prev) => ({ ...prev, _scheduledDates: nextDates }));
              await saveHavanamDates(editingItem.id, nextDates);
              setSlotTick((t) => t + 1);
            }}
          />

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Deity (English):</label>
              <input
                type="text"
                value={editingItem.deityEn || ''}
                onChange={(e) => setEditingItem({ ...editingItem, deityEn: e.target.value })}
                className="admin-input"
              />
            </div>
            <AdminImageField
              label="Image"
              value={editingItem.image || ''}
              onChange={(url) => setEditingItem({ ...editingItem, image: url })}
              folder="samuhika-havanalu"
            />
          </div>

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
        <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>{label('cancel')}</button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + {pick('Add New Havanam', 'కొత్త హవనం జోడించండి')}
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
              <th>{pick('Schedule', 'సమయం')}</th>
              <th>{pick('Cost', 'రుసుము')}</th>
              <th>{pick('Slots (Booked / Max)', 'స్లాట్లు (బుక్ / గరిష్టం)')}</th>
              <th>{pick('Scheduled Dates', 'నిర్ణయించిన తేదీలు')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const liveSlotInfo = getHavanamSlotInfo(item.id, item.maxSlots);
              const draft = slotDrafts[item.id] || {
                booked: liveSlotInfo.booked,
                max: liveSlotInfo.max
              };
              const isDirty = Boolean(dirtySlots[item.id]);
              const draftMaxNum = Math.max(0, parseInt(draft.max, 10) || 0);
              const draftBookedNum = Math.max(0, Math.min(draftMaxNum, parseInt(draft.booked, 10) || 0));
              const draftRemaining = Math.max(0, draftMaxNum - draftBookedNum);

              return (
                <React.Fragment key={`${item.id}-${slotTick}`}>
                  <tr>
                    <td>
                    <img
                      src={item.image}
                      alt={item.nameEn}
                      style={{ width: '50px', height: '35px', objectFit: 'cover', borderRadius: '4px' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </td>
                  <td>
                    <strong>{item.nameEn}</strong>
                    <div style={{ fontSize: '0.85em', color: '#666' }}>{item.nameTe}</div>
                  </td>
                  <td>{item.scheduleEn}</td>
                  <td>
                    {(() => {
                      const costDraft = costDrafts[item.id] || buildCostDraftFromItem(item);
                      return (
                        <AdminServicePriceControl
                          priceMode={costDraft.priceMode}
                          price={costDraft.price}
                          isDirty={Boolean(dirtyCosts[item.id])}
                          onModeChange={(val) => updateCostDraft(item.id, { priceMode: val })}
                          onPriceChange={(val) => updateCostDraft(item.id, { price: val })}
                          onSave={() => handleSaveRowCost(item)}
                        />
                      );
                    })()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minWidth: 260 }}>
                      <input
                        type="number"
                        min="0"
                        max={draftMaxNum}
                        value={draft.booked}
                        onChange={(e) => handleSlotDraftChange(item.id, 'booked', e.target.value)}
                        title={pick('Booked Slots', 'బుక్ అయిన స్లాట్లు')}
                        style={{ width: '56px', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '4px' }}
                      />
                      <span>/</span>
                      <input
                        type="number"
                        min="0"
                        value={draft.max}
                        onChange={(e) => handleSlotDraftChange(item.id, 'max', e.target.value)}
                        title={pick('Max Slots', 'గరిష్ట స్లాట్లు')}
                        style={{ width: '56px', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '4px' }}
                      />
                      <span
                        className="admin-tag"
                        style={{
                          background: draftRemaining <= 0 ? '#ffebee' : '#e8f5e9',
                          color: draftRemaining <= 0 ? '#c62828' : '#2e7d32'
                        }}
                      >
                        {draftRemaining <= 0 ? pick('Full', 'నిండాయి') : `${draftRemaining} ${pick('left', 'మిగిలాయి')}`}
                      </span>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-primary"
                        onClick={() => handleAddSlot(item)}
                        title={pick('Add +1 slot and save', '+1 స్లాట్ జోడించి సేవ్ చేయండి')}
                      >
                        + {pick('Add', 'జోడించు')}
                      </button>
                      <button
                        type="button"
                        className={`admin-btn admin-btn-sm ${isDirty ? 'admin-btn-success' : ''}`}
                        onClick={() => handleSaveSlots(item)}
                        title={pick('Save slot counts to Cloudflare', 'స్లాట్లను సేవ్ చేయండి')}
                      >
                        {isDirty ? pick('Save*', 'సేవ్*') : label('save')}
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-secondary"
                        onClick={() => handleResetSlots(item)}
                        title={pick('Reset booked count to 0', 'బుక్ చేసినవి 0కి రీసెట్ చేయండి')}
                      >
                        {pick('Reset', 'రీసెట్')}
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="admin-tag" style={{ background: '#FFF8E9', color: '#073B2A', border: '1px solid #DCCB9B' }}>
                        {getUpcomingHavanamDates(item.id).length} {pick('upcoming', 'రాబోయేవి')}
                      </span>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm"
                        onClick={() => handleOpenCalendar(item)}
                      >
                        📅 {pick('Calendar', 'క్యాలెండర్')}
                      </button>
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button
                      className="admin-btn admin-btn-sm"
                      onClick={() => {
                        setCalendarTarget(null);
                        if (editingItem?.id === item.id) {
                          setEditingItem(null);
                          return;
                        }
                        const slotInfo = getHavanamSlotInfo(item.id, item.maxSlots);
                        const costDraft = buildCostDraftFromItem(item);
                        setEditingItem({
                          ...item,
                          priceMode: costDraft.priceMode,
                          _priceNumeric: costDraft.price,
                          maxSlots: slotInfo.max,
                          _bookedSlots: slotInfo.booked,
                          _scheduledDates: getHavanamDates(item.id)
                        });
                      }}
                    >
                      {editingItem?.id === item.id ? pick('Close', 'మూసివేయండి') : label('edit')}
                    </button>
                    <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDelete(item.id)}>{label('delete')}</button>
                  </td>
                  </tr>
                  {editingItem?.id === item.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={7}>{renderEditForm()}</td>
                    </tr>
                  )}
                  {calendarTarget?.id === item.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={7}>
                        <AdminYearCalendar
                          havanamName={calendarTarget.nameEn}
                          selectedDates={calendarTarget.dates}
                          onChange={async (nextDates) => {
                            setCalendarTarget((prev) => ({ ...prev, dates: nextDates }));
                            await saveHavanamDates(calendarTarget.id, nextDates);
                            setSlotTick((t) => t + 1);
                          }}
                          onSave={handleSaveCalendarDates}
                          onClose={() => setCalendarTarget(null)}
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
