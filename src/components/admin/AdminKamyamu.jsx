import React, { useState, useEffect } from 'react';
import { KAMYAMU_HOMAMS } from '../../data/kamyamuData';
import { getKamyamuHomams, saveKamyamuHomam, deleteKamyamuHomam } from '../../utils/adminDataService';
import { getKamyamuSamagriForAdmin, syncKamyamuSamagriFromCloud } from '../../data/kamyamuSamagriData';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import AdminKamyamuSamagri from './AdminKamyamuSamagri';

export default function AdminKamyamu() {
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_kamyamu');
      return local ? JSON.parse(local) : KAMYAMU_HOMAMS;
    } catch (e) {
      return KAMYAMU_HOMAMS;
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [loading, setLoading] = useState(false);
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
        setItems(data);
        localStorage.setItem('srivari_kamyamu', JSON.stringify(data));
      }
    } catch (e) {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    let updated;
    const exists = items.some((i) => i.id === editingItem.id);
    if (exists) {
      updated = items.map((i) => (i.id === editingItem.id ? editingItem : i));
    } else {
      updated = [...items, editingItem];
    }
    setItems(updated);
    localStorage.setItem('srivari_kamyamu', JSON.stringify(updated));

    try {
      await saveKamyamuHomam(editingItem.id, editingItem);
    } catch (err) {
      console.warn('Firebase error, stored locally');
    }

    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this Homam?')) return;
    const updated = items.filter((i) => i.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_kamyamu', JSON.stringify(updated));
    try {
      await deleteKamyamuHomam(id);
    } catch (e) {}
  };

  const handleAddNew = () => {
    const newId = `homam-${Date.now()}`;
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
      price: '',
      image: '',
      deity: '',
      deityTe: '',
      fruits: '',
      fruitsTe: ''
    });
  };

  if (loading) return <div>Loading Kamyamu Homams...</div>;

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + Add New Homam
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {samagriTarget && (
        <AdminKamyamuSamagri
          homam={samagriTarget}
          onClose={() => setSamagriTarget(null)}
          onSaved={(action) => {
            setSamagriTick((t) => t + 1);
            setStatusMsg(action === 'reset' ? 'Samagri reset to default!' : 'Pooja Samagri saved!');
            setTimeout(() => setStatusMsg(''), 3000);
          }}
        />
      )}

      {editingItem && (
        <form onSubmit={handleSave} className="admin-form-card">
          <h3>{items.some((i) => i.id === editingItem.id) ? 'Edit Homam' : 'New Homam'}</h3>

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
              <label>Category:</label>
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
              <label>Price / Dakshina (e.g. 15,000 or On Request):</label>
              <input
                type="text"
                value={editingItem.price || ''}
                onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                className="admin-input"
              />
            </div>
          </div>

          <AdminBilingualField
            labelEn="Duration (English):"
            labelTe="Duration (Telugu):"
            valueEn={editingItem.duration || ''}
            valueTe={editingItem.durationTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, duration: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, durationTe: v }))}
          />

          <AdminImageField
            label="Image"
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem({ ...editingItem, image: url })}
            folder="kamyamu"
          />

          <AdminBilingualField
            labelEn="Deity (English):"
            labelTe="Deity (Telugu):"
            valueEn={editingItem.deity || ''}
            valueTe={editingItem.deityTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, deity: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, deityTe: v }))}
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
            <button type="submit" className="admin-btn admin-btn-success">Save</button>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Category</th>
              <th>Duration</th>
              <th>Price</th>
              <th>Pooja Samagri</th>
              <th>Actions</th>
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
                <td><span className="admin-tag">{item.category}</span></td>
                <td>{item.duration || '-'}</td>
                <td>{item.price ? `₹${item.price}` : 'On Request'}</td>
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
                <td>
                  <button
                    className="admin-btn admin-btn-sm"
                    onClick={() => {
                      setSamagriTarget(null);
                      setEditingItem(item);
                    }}
                  >
                    Edit
                  </button>
                  <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDelete(item.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

