import React, { useState, useEffect } from 'react';
import { getRecentActivities, saveRecentActivity, deleteRecentActivity } from '../../utils/adminDataService';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import { useAdminI18n } from '../../utils/adminI18n';

const DEFAULT_ACTIVITIES = [
  {
    id: 'act-gouseva',
    type: 'gouseva',
    categoryEn: 'Gouseva',
    categoryTe: 'గోసేవ',
    image: '/images/goseva/activity-feeding.jpg',
    targetPage: 'goseva'
  },
  {
    id: 'act-kamyamu',
    type: 'kamyamu',
    categoryEn: 'Kamyamu',
    categoryTe: 'కామ్యము',
    image: '/images/cards/event-05-sudarshana.jpg',
    targetPage: 'kamyamu'
  },
  {
    id: 'act-smartam',
    type: 'smartam',
    categoryEn: 'Smartam',
    categoryTe: 'స్మార్తం',
    image: '/images/smartam/house-opening.jpg',
    targetPage: 'smartam'
  },
  {
    id: 'act-remedies',
    type: 'remedies',
    categoryEn: 'Remedies',
    categoryTe: 'పరిహారాలు',
    image: '/images/cards/remedy-1-health.jpg',
    targetPage: 'remedies'
  }
];

export default function AdminRecentActivities() {
  const { label, pick } = useAdminI18n();
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem('srivari_recent_activities');
      return local ? JSON.parse(local) : DEFAULT_ACTIVITIES;
    } catch (e) {
      return DEFAULT_ACTIVITIES;
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [loading, setLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  const loadData = async () => {
    try {
      const data = await getRecentActivities();
      if (data && data.length > 0) {
        setItems(data);
        localStorage.setItem('srivari_recent_activities', JSON.stringify(data));
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    const updated = items.map((it) => (it.id === editingItem.id ? editingItem : it));
    if (!items.find((it) => it.id === editingItem.id)) {
      updated.push(editingItem);
    }
    setItems(updated);
    localStorage.setItem('srivari_recent_activities', JSON.stringify(updated));
    window.dispatchEvent(new Event('recent-activities-updated'));

    try {
      await saveRecentActivity(editingItem.id, editingItem);
    } catch (err) {
      console.warn('Cloudflare sync failed, saved locally');
    }

    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this activity?')) return;
    const updated = items.filter((it) => it.id !== id);
    setItems(updated);
    localStorage.setItem('srivari_recent_activities', JSON.stringify(updated));
    window.dispatchEvent(new Event('recent-activities-updated'));
    try {
      await deleteRecentActivity(id);
    } catch (e) {}
  };

  const handleAddNew = () => {
    const newId = `act-${Date.now()}`;
    setEditingItem({
      id: newId,
      type: 'custom',
      categoryEn: '',
      categoryTe: '',
      image: '',
      targetPage: 'home'
    });
  };

  if (loading) return <div>Loading Recent Activities...</div>;

  const isEditingExisting = Boolean(editingItem && items.some((i) => i.id === editingItem.id));

  const renderEditForm = () => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>{isEditingExisting ? 'Edit Activity' : 'New Activity'}</h3>

          <AdminBilingualField
            labelEn="Category Name (English):"
            labelTe="Category Name (Telugu):"
            valueEn={editingItem.categoryEn || ''}
            valueTe={editingItem.categoryTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, categoryEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, categoryTe: v }))}
            requiredEn
            requiredTe
          />

          <AdminImageField
            label="Image"
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem({ ...editingItem, image: url })}
            folder="recent-activities"
            required
            placeholder="/images/cards/..."
          />

          <div className="admin-form-group">
            <label>Target Page Link (e.g. goseva, kamyamu, smartam, remedies):</label>
            <input
              type="text"
              value={editingItem.targetPage || ''}
              onChange={(e) => setEditingItem({ ...editingItem, targetPage: e.target.value })}
              required
              className="admin-input"
            />
          </div>

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success">
          {label('save')}
        </button>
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
          {pick('+ Add New Activity', '+ కొత్త కార్యక్రమాన్ని జోడించండి')}
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && !isEditingExisting && renderEditForm()}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{label('image')}</th>
              <th>{pick('English Name', 'ఆంగ్ల పేరు')}</th>
              <th>{pick('Telugu Name', 'తెలుగు పేరు')}</th>
              <th>{pick('Target Page', 'లక్ష్య పేజీ')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((act) => (
              <React.Fragment key={act.id}>
                <tr>
                  <td>
                    <img
                      src={act.image}
                      alt={act.categoryEn}
                      style={{ width: '60px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </td>
                  <td><strong>{act.categoryEn}</strong></td>
                  <td>{act.categoryTe}</td>
                  <td><code>{act.targetPage}</code></td>
                  <td>
                    <button
                      className="admin-btn admin-btn-sm"
                      onClick={() => setEditingItem(editingItem?.id === act.id ? null : act)}
                    >
                      {editingItem?.id === act.id ? pick('Close', 'మూసివేయండి') : label('edit')}
                    </button>
                    <button
                      className="admin-btn admin-btn-sm admin-btn-danger"
                      onClick={() => handleDelete(act.id)}
                      style={{ marginLeft: '8px' }}
                    >
                      {label('delete')}
                    </button>
                  </td>
                </tr>
                {editingItem?.id === act.id && (
                  <tr className="admin-inline-edit-row">
                    <td colSpan={5}>{renderEditForm()}</td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

