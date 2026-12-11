import React, { useState, useEffect } from 'react';
import { SMARTAM_FUNCTIONS } from '../../data/smartamData';
import { getSmartamFunctions, saveSmartamFunction, deleteSmartamFunction } from '../../utils/adminDataService';
import { getAllServicePrices, getServicePrice, saveAllServicePrices } from '../../utils/servicePricing';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import { useAdminI18n } from '../../utils/adminI18n';

export default function AdminSmartam() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_smartam');
      return local ? JSON.parse(local) : SMARTAM_FUNCTIONS;
    } catch (e) {
      return SMARTAM_FUNCTIONS;
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getSmartamFunctions();
      if (data && data.length > 0) {
        setItems(data);
        localStorage.setItem('srivari_smartam', JSON.stringify(data));
      }
    } catch (e) {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    const itemPrice = Math.max(0, Number(editingItem.price ?? 500));
    const itemToSave = { ...editingItem, price: itemPrice };
    let updated;
    const exists = items.some((i) => i.id === itemToSave.id);
    if (exists) {
      updated = items.map((i) => (i.id === itemToSave.id ? itemToSave : i));
    } else {
      updated = [...items, itemToSave];
    }
    setItems(updated);
    localStorage.setItem('srivari_smartam', JSON.stringify(updated));

    const allPrices = getAllServicePrices();
    allPrices.smartam = { ...(allPrices.smartam || {}), [itemToSave.id]: itemPrice };
    await saveAllServicePrices(allPrices);

    try {
      await saveSmartamFunction(itemToSave.id, itemToSave);
    } catch (err) {
      console.warn('Firebase sync failed, stored locally');
    }

    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this function?')) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_smartam', JSON.stringify(updated));
    try {
      await deleteSmartamFunction(id);
    } catch (e) {}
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
      significanceTe: ''
    });
  };

  if (loading) return <div>Loading Smartam Functions...</div>;

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + Add New Smartam Function
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && (
        <form onSubmit={handleSave} className="admin-form-card">
          <h3>{items.some((i) => i.id === editingItem.id) ? 'Edit Function' : 'New Function'}</h3>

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
              <label>Price (₹ INR):</label>
              <input
                type="number"
                min="0"
                value={editingItem.price ?? getServicePrice('smartam', editingItem.id, 500)}
                onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <AdminImageField
            label="Image"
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
            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>{label('cancel')}</button>
          </div>
        </form>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{label('image')}</th>
              <th>{pick('Name', 'పేరు')}</th>
              <th>{pick('Subtitle', 'ఉప శీర్షిక')}</th>
              <th>{pick('Duration', 'సమయం')}</th>
              <th>{label('price')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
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
                <td><strong>₹{getServicePrice('smartam', item.id, item.price)}</strong></td>
                <td>
                  <button className="admin-btn admin-btn-sm" onClick={() => setEditingItem({ ...item, price: getServicePrice('smartam', item.id, item.price) })}>{label('edit')}</button>
                  <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDelete(item.id)}>{label('delete')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

