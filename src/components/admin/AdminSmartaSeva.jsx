import React, { useState, useEffect } from 'react';
import { SMARTA_SEVA_HAVANALU } from '../../data/smartaSevaData';
import { getSmartaSevaHavanalu, saveSmartaSevaHavanam, deleteSmartaSevaHavanam } from '../../utils/adminDataService';
import { getHavanamSlotInfo, setHavanamSlots, resetHavanamSlots } from '../../utils/havanamSlots';
import { getHavanamDates, getUpcomingHavanamDates, saveHavanamDates, syncHavanamDatesFromCloud } from '../../utils/havanamDates';
import { useAdminI18n } from '../../utils/adminI18n';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import AdminYearCalendar from './AdminYearCalendar';

export default function AdminSmartaSeva() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_smarta_seva');
      return local ? JSON.parse(local) : SMARTA_SEVA_HAVANALU;
    } catch (e) {
      return SMARTA_SEVA_HAVANALU;
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [calendarTarget, setCalendarTarget] = useState(null); // { id, nameEn, dates }
  const [statusMsg, setStatusMsg] = useState('');
  const [slotTick, setSlotTick] = useState(0);

  const handleSlotChange = (havanamId, field, value) => {
    const info = getHavanamSlotInfo(havanamId);
    if (field === 'max') {
      setHavanamSlots(havanamId, { maxSlots: value, booked: info.booked });
    } else if (field === 'booked') {
      setHavanamSlots(havanamId, { maxSlots: info.max, booked: value });
    }
    setSlotTick((t) => t + 1);
    setStatusMsg('Slots updated!');
    setTimeout(() => setStatusMsg(''), 2000);
  };

  const handleResetSlots = (havanamId) => {
    resetHavanamSlots(havanamId);
    setSlotTick((t) => t + 1);
    setStatusMsg('Booked slots reset to 0!');
    setTimeout(() => setStatusMsg(''), 2000);
  };

  useEffect(() => {
    loadData();
    syncHavanamDatesFromCloud().then(() => setSlotTick((t) => t + 1));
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
        setItems(data);
        localStorage.setItem('srivari_smarta_seva', JSON.stringify(data));
      }
    } catch (e) {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    const { _scheduledDates, ...cleanItem } = editingItem;
    let updated;
    const exists = items.some((i) => i.id === cleanItem.id);
    if (exists) {
      updated = items.map((i) => (i.id === cleanItem.id ? cleanItem : i));
    } else {
      updated = [...items, cleanItem];
    }
    setItems(updated);
    localStorage.setItem('srivari_smarta_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('samuhika-updated'));

    try {
      await saveSmartaSevaHavanam(cleanItem.id, cleanItem);
    } catch (err) {
      console.warn('Firebase sync failed, stored locally');
    }

    if (Array.isArray(_scheduledDates)) {
      await saveHavanamDates(cleanItem.id, _scheduledDates);
    }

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
    } catch (e) {}
  };

  const handleAddNew = () => {
    const newId = `havanam-${Date.now()}`;
    setEditingItem({
      no: items.length + 1,
      id: newId,
      nameEn: '',
      nameTe: '',
      scheduleEn: '',
      scheduleTe: '',
      cost: '₹1,116',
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

  if (loading) return <div>Loading Smarta Seva...</div>;

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + Add New Havanam
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {calendarTarget && (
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
      )}

      {editingItem && (
        <form onSubmit={handleSave} className="admin-form-card">
          <h3>{items.some((i) => i.id === editingItem.id) ? 'Edit Havanam' : 'New Havanam'}</h3>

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
              <label>Cost / Dakshina:</label>
              <input
                type="text"
                value={editingItem.cost || ''}
                onChange={(e) => setEditingItem({ ...editingItem, cost: e.target.value })}
                placeholder="₹1,116"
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
              folder="smarta-seva"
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
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Schedule</th>
              <th>Cost</th>
              <th>Slots (Booked / Max)</th>
              <th>{pick('Scheduled Dates', 'నిర్ణయించిన తేదీలు')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const slotInfo = getHavanamSlotInfo(item.id);
              return (
              <tr key={`${item.id}-${slotTick}`}>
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
                <td>{item.cost}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <input
                      type="number"
                      min="0"
                      max={slotInfo.max}
                      value={slotInfo.booked}
                      onChange={(e) => handleSlotChange(item.id, 'booked', e.target.value)}
                      title="Booked Slots"
                      style={{ width: '56px', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                    <span>/</span>
                    <input
                      type="number"
                      min="0"
                      value={slotInfo.max}
                      onChange={(e) => handleSlotChange(item.id, 'max', e.target.value)}
                      title="Max Slots"
                      style={{ width: '56px', padding: '4px 6px', border: '1px solid #ccc', borderRadius: '4px' }}
                    />
                    <span className="admin-tag" style={{ background: slotInfo.isFull ? '#ffebee' : '#e8f5e9', color: slotInfo.isFull ? '#c62828' : '#2e7d32' }}>
                      {slotInfo.isFull ? 'Full' : `${slotInfo.remaining} left`}
                    </span>
                    <button
                      type="button"
                      className="admin-btn admin-btn-sm admin-btn-secondary"
                      onClick={() => handleResetSlots(item.id)}
                      title="Reset booked count to 0"
                    >
                      Reset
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
                <td>
                  <button
                    className="admin-btn admin-btn-sm"
                    onClick={() => {
                      setCalendarTarget(null);
                      setEditingItem({ ...item, _scheduledDates: getHavanamDates(item.id) });
                    }}
                  >
                    {label('edit')}
                  </button>
                  <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDelete(item.id)}>{label('delete')}</button>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

