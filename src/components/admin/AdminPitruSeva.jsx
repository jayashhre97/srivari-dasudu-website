import React, { useState, useEffect } from 'react';
import { PITRU_SERVICES } from '../../data/pitruSevaData';
import { getPitruSevaServices, savePitruSevaService, deletePitruSevaService } from '../../utils/adminDataService';
import { getAllServicePrices, getServicePrice, saveAllServicePrices } from '../../utils/servicePricing';
import AdminBilingualField from './AdminBilingualField';
import { useAdminI18n } from '../../utils/adminI18n';

export default function AdminPitruSeva() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_pitru_seva');
      return local ? JSON.parse(local) : PITRU_SERVICES;
    } catch {
      return PITRU_SERVICES;
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getPitruSevaServices();
      if (data && data.length > 0) {
        setItems(data);
        localStorage.setItem('srivari_pitru_seva', JSON.stringify(data));
      }
    } catch {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    const itemPrice = Math.max(0, Number(editingItem.price ?? 500));
    const itemToSave = { ...editingItem, price: itemPrice };

    const exists = items.some((i) => i.id === itemToSave.id);
    const updated = exists
      ? items.map((i) => (i.id === itemToSave.id ? itemToSave : i))
      : [...items, itemToSave];

    setItems(updated);
    localStorage.setItem('srivari_pitru_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('srivari-pitru-updated'));

    const allPrices = getAllServicePrices();
    allPrices.pitruSeva = { ...(allPrices.pitruSeva || {}), [itemToSave.id]: itemPrice };
    await saveAllServicePrices(allPrices);

    try {
      await savePitruSevaService(itemToSave.id, itemToSave);
    } catch {
      console.warn('Firebase sync failed, stored locally');
    }

    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this Pitru Seva service?')) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_pitru_seva', JSON.stringify(updated));
    window.dispatchEvent(new Event('srivari-pitru-updated'));
    try {
      await deletePitruSevaService(id);
    } catch {}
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
      price: 500
    });
  };

  return (
    <div className="admin-section-container">
      {statusMsg && <div className="admin-status-badge">{statusMsg}</div>}

      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          {pick('+ Add Pitru Seva Service', '+ కొత్త పితృ సేవను జోడించండి')}
        </button>
      </div>

      {editingItem && (
        <form onSubmit={handleSave} className="admin-form-card">
          <h3>{items.some((i) => i.id === editingItem.id) ? 'Edit Pitru Seva Service' : 'New Pitru Seva Service'}</h3>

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

          <div className="admin-form-group">
            <label>Price (₹ INR):</label>
            <input
              type="number"
              min="0"
              value={editingItem.price ?? getServicePrice('pitruSeva', editingItem.id, 500)}
              onChange={(e) => setEditingItem((prev) => ({ ...prev, price: e.target.value }))}
              required
              className="admin-input"
              style={{ maxWidth: 220 }}
            />
          </div>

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
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{pick('Service Name', 'సేవ పేరు')}</th>
              <th>{pick('Subtitle', 'ఉప శీర్షిక')}</th>
              <th>{label('price')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.title}</strong>
                  <div style={{ fontSize: '0.85em', color: '#666' }}>{item.titleTe}</div>
                </td>
                <td>{item.subtitle}</td>
                <td><strong>₹{getServicePrice('pitruSeva', item.id, item.price ?? 500)}</strong></td>
                <td>
                  <button
                    className="admin-btn admin-btn-sm"
                    onClick={() =>
                      setEditingItem({
                        ...item,
                        price: getServicePrice('pitruSeva', item.id, item.price ?? 500)
                      })
                    }
                  >
                    {label('edit')}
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
