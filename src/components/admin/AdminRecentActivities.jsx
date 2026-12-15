import React, { useState, useEffect } from 'react';
import { getRecentActivities, saveRecentActivity, deleteRecentActivity } from '../../utils/adminDataService';
import AdminImageField from './AdminImageField';
import AdminVideoField from './AdminVideoField';
import AdminBilingualField from './AdminBilingualField';
import { resolveVideoSource } from '../../utils/videoPlayer';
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
      const parsed = local ? JSON.parse(local) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACTIVITIES;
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
      if (Array.isArray(data) && data.length > 0) {
        const hasAnyDefault = DEFAULT_ACTIVITIES.some((def) => data.some((d) => d.id === def.id));
        if (!hasAnyDefault) {
          const merged = [...data, ...DEFAULT_ACTIVITIES];
          setItems(merged);
          localStorage.setItem('srivari_recent_activities', JSON.stringify(merged));
          // Seed defaults into Cloudflare D1 so live site keeps all cards
          Promise.all(DEFAULT_ACTIVITIES.map((def) => saveRecentActivity(def.id, def).catch(() => {})));
        } else {
          setItems(data);
          localStorage.setItem('srivari_recent_activities', JSON.stringify(data));
        }
      } else {
        setItems(DEFAULT_ACTIVITIES);
        localStorage.setItem('srivari_recent_activities', JSON.stringify(DEFAULT_ACTIVITIES));
        Promise.all(DEFAULT_ACTIVITIES.map((def) => saveRecentActivity(def.id, def).catch(() => {})));
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');
    let itemToSave = { ...editingItem };
    if (itemToSave.videoUrl && !itemToSave.image) {
      const resolved = resolveVideoSource({ videoUrl: itemToSave.videoUrl });
      if (resolved?.thumbnailUrl) {
        itemToSave.image = resolved.thumbnailUrl;
      }
    }
    const updated = items.map((it) => (it.id === itemToSave.id ? itemToSave : it));
    if (!items.find((it) => it.id === itemToSave.id)) {
      updated.push(itemToSave);
    }
    setItems(updated);
    localStorage.setItem('srivari_recent_activities', JSON.stringify(updated));
    window.dispatchEvent(new Event('recent-activities-updated'));

    try {
      await saveRecentActivity(itemToSave.id, itemToSave);
      // Ensure any unseeded default items in state are also persisted to D1
      const defaultsToSeed = updated.filter((it) =>
        DEFAULT_ACTIVITIES.some((def) => def.id === it.id)
      );
      await Promise.all(
        defaultsToSeed.map((def) => saveRecentActivity(def.id, def).catch(() => {}))
      );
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
      descriptionEn: '',
      descriptionTe: '',
      image: '',
      videoUrl: '',
      targetPage: 'spiritual-activities'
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

          <AdminBilingualField
            labelEn="Description (English - Optional):"
            labelTe="Description (Telugu - Optional):"
            valueEn={editingItem.descriptionEn || ''}
            valueTe={editingItem.descriptionTe || ''}
            onChangeEn={(v) => setEditingItem((prev) => ({ ...prev, descriptionEn: v }))}
            onChangeTe={(v) => setEditingItem((prev) => ({ ...prev, descriptionTe: v }))}
            multiline
            rows={2}
            placeholderEn="Optional short description shown on Home page card..."
            placeholderTe="హోమ్ పేజీ కార్డులో కనిపించే ఐచ్ఛిక వివరణ..."
          />

          <AdminImageField
            label={pick('Image (or Thumbnail if Video is added)', 'చిత్రం (వీడియో ఉంటే థంబ్‌నెయిల్)')}
            value={editingItem.image || ''}
            onChange={(url) => setEditingItem((prev) => ({ ...prev, image: url }))}
            folder="recent-activities"
            required={!editingItem.videoUrl}
            placeholder="/images/cards/..."
          />

          <AdminVideoField
            label={pick('Video (Optional — YouTube URL or Upload Video for Home Page)', 'వీడియో (ఐచ్ఛికం — YouTube లింక్ లేదా వీడియో అప్‌లోడ్)')}
            value={editingItem.videoUrl || ''}
            onChange={({ url }) => setEditingItem((prev) => ({ ...prev, videoUrl: url }))}
            folder="recent-activities"
          />

          <div className="admin-form-group">
            <label>{pick('Target Page (Where "View Details" opens):', 'లక్ష్య పేజీ ("View Details" క్లిక్ చేసినప్పుడు తెరిచే పేజీ):')}</label>
            <select
              value={editingItem.targetPage || 'spiritual-activities'}
              onChange={(e) => setEditingItem({ ...editingItem, targetPage: e.target.value })}
              className="admin-input"
            >
              <option value="spiritual-activities">{pick('Spiritual Activities', 'ఆధ్యాత్మిక కార్యక్రమాలు (Spiritual Activities)')}</option>
              <option value="goseva">{pick('Gouseva', 'గోసేవ (Gouseva)')}</option>
              <option value="kamyamu">{pick('Kamyamu Homams', 'కామ్యము హోమాలు (Kamyamu)')}</option>
              <option value="smartam">{pick('Smartam', 'స్మార్తం (Smartam)')}</option>
              <option value="smarta-seva">{pick('Samuhika Havanalu', 'సామూహిక హవనాలు (Samuhika Havanalu)')}</option>
              <option value="pitru-seva">{pick('Pitru Seva', 'పితృ సేవ (Pitru Seva)')}</option>
              <option value="muhurtham">{pick('Muhurtham', 'ముహూర్తం (Muhurtham)')}</option>
              <option value="kynkara">{pick('Kynkara Prasadams', 'కైంకర్య (Kynkara)')}</option>
              <option value="remedies">{pick('Remedies', 'పరిహారాలు (Remedies)')}</option>
              <option value="vedic-school">{pick('Vedic School', 'వేద పాఠశాల (Vedic School)')}</option>
              <option value="about">{pick('About Us', 'మా గురించి (About Us)')}</option>
              <option value="contact">{pick('Contact', 'సంప్రదించండి (Contact)')}</option>
              <option value="none">{pick('Popup Preview Only (Image / Video / Description)', 'పాప్-అప్ ప్రివ్యూ మాత్రమే')}</option>
            </select>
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
                  <td>
                    <strong>{act.categoryEn}</strong>
                    {act.videoUrl && (
                      <span style={{ marginLeft: 8, fontSize: '0.75rem', padding: '2px 6px', borderRadius: 6, background: '#E6F4EC', color: '#073B2A', fontWeight: 700 }}>
                        🎬 Video
                      </span>
                    )}
                    {act.descriptionEn && (
                      <div style={{ fontSize: '0.78rem', color: '#5A6D62', marginTop: 3, maxWidth: 260, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {act.descriptionEn}
                      </div>
                    )}
                  </td>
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

