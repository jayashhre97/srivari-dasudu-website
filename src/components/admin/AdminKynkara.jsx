import React, { useState, useEffect } from 'react';
import { KYNKARA_CATEGORIES } from '../../data/kynkaraData';
import { getKynkaraCategories, saveKynkaraCategory } from '../../utils/adminDataService';
import { sortSevasAlphabetically } from '../../utils/sortSevas';
import { extractYouTubeId } from '../../utils/videoPlayer';
import AdminVideoField from './AdminVideoField';

export const KYNKARA_STORAGE_KEY = 'srivari_kynkara_categories';

export default function AdminKynkara() {
  const getInitialCategories = () => {
    try {
      const local = localStorage.getItem(KYNKARA_STORAGE_KEY);
      return sortSevasAlphabetically(local ? JSON.parse(local) : KYNKARA_CATEGORIES);
    } catch (e) {
      return sortSevasAlphabetically(KYNKARA_CATEGORIES);
    }
  };

  const [categories, setCategories] = useState(getInitialCategories);
  const [selectedCatId, setSelectedCatId] = useState('rice-savory');
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    getKynkaraCategories()
      .then((data) => {
        if (data && data.length > 0) {
          const sorted = sortSevasAlphabetically(data);
          setCategories(sorted);
          localStorage.setItem(KYNKARA_STORAGE_KEY, JSON.stringify(sorted));
        }
      })
      .catch(() => {});
  }, []);

  const currentCat = categories.find((c) => c.id === selectedCatId) || categories[0];

  const persistCategories = (updatedAll, updatedCat) => {
    const sorted = sortSevasAlphabetically(updatedAll);
    setCategories(sorted);
    localStorage.setItem(KYNKARA_STORAGE_KEY, JSON.stringify(sorted));
    window.dispatchEvent(new Event('kynkara-updated'));
    if (updatedCat) {
      saveKynkaraCategory(updatedCat.id, updatedCat).catch(() => {});
    }
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!currentCat) return;
    setStatusMsg('Saving...');

    const ytId = extractYouTubeId(editingItem.youtubeUrl || editingItem.youtubeId || editingItem.videoUrl) || editingItem.youtubeId || '';
    const cleaned = {
      ...editingItem,
      youtubeId: ytId,
      youtubeUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : (editingItem.youtubeUrl || ''),
      videoUrl: editingItem.videoUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '')
    };

    const existingItems = currentCat.items || [];
    const exists = existingItems.some((it) => it.no === cleaned.no);
    const updatedItems = exists
      ? existingItems.map((it) => (it.no === cleaned.no ? cleaned : it))
      : [...existingItems, cleaned];

    const updatedCat = { ...currentCat, items: updatedItems };
    const updatedAll = categories.map((c) => (c.id === updatedCat.id ? updatedCat : c));

    persistCategories(updatedAll, updatedCat);
    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDeleteItem = (no) => {
    if (!window.confirm('Delete this Kynkara video?')) return;
    const updatedItems = (currentCat.items || []).filter((it) => it.no !== no);
    const updatedCat = { ...currentCat, items: updatedItems };
    const updatedAll = categories.map((c) => (c.id === updatedCat.id ? updatedCat : c));
    persistCategories(updatedAll, updatedCat);
  };

  const handleAddNew = () => {
    const maxNo = categories.reduce(
      (max, c) => Math.max(max, ...(c.items || []).map((i) => i.no || 0)),
      0
    );
    setEditingItem({
      no: maxNo + 1,
      title: '',
      duration: '',
      youtubeId: '',
      youtubeUrl: '',
      videoUrl: '',
      videoProvider: ''
    });
  };

  return (
    <div className="admin-section-container">
      {statusMsg && <div className="admin-status-badge">{statusMsg}</div>}

      <div className="admin-tabs-bar" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`admin-btn ${selectedCatId === cat.id ? 'admin-btn-primary' : 'admin-btn-outline'}`}
            style={selectedCatId !== cat.id ? { color: '#073B2A', borderColor: '#073B2A' } : undefined}
            onClick={() => {
              setSelectedCatId(cat.id);
              setEditingItem(null);
            }}
          >
            {cat.titleEn} ({cat.items?.length || 0})
          </button>
        ))}
      </div>

      {currentCat && (
        <div>
          <div className="admin-actions-bar" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2 style={{ margin: 0 }}>{currentCat.titleEn}</h2>
              <p style={{ color: '#666', margin: '4px 0 0' }}>{currentCat.titleTe}</p>
            </div>
            <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
              + Add Video
            </button>
          </div>

          {editingItem && !(currentCat.items || []).some((i) => i.no === editingItem.no) && (
            <form onSubmit={handleSaveItem} className="admin-form-card" style={{ marginBottom: '20px' }}>
              <h3>New Kynkara Video</h3>

              <div className="admin-form-group">
                <label>Video Title (English / Telugu):</label>
                <input
                  type="text"
                  value={editingItem.title || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  required
                  className="admin-input"
                />
              </div>

              <AdminVideoField
                label="YouTube URL / ID or Upload Video (Cloudflare R2)"
                value={editingItem.videoUrl || editingItem.youtubeUrl || editingItem.youtubeId || ''}
                folder="kynkara"
                required
                onChange={({ url, youtubeId, provider }) =>
                  setEditingItem((prev) => ({
                    ...prev,
                    videoUrl: url,
                    youtubeId,
                    youtubeUrl: youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '',
                    videoProvider: provider
                  }))
                }
              />

              <div className="admin-form-group">
                <label>Duration (e.g. 15:02):</label>
                <input
                  type="text"
                  value={editingItem.duration || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, duration: e.target.value })}
                  placeholder="12:35"
                  className="admin-input"
                />
              </div>

              <div className="admin-form-btns">
                <button type="submit" className="admin-btn admin-btn-success">Save Video</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Title</th>
                  <th>Duration</th>
                  <th>Source</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(currentCat.items || []).map((it) => (
                  <React.Fragment key={it.no}>
                    <tr>
                      <td><strong>{it.no}</strong></td>
                      <td><strong>{it.title}</strong></td>
                      <td>{it.duration || '-'}</td>
                      <td>
                        {it.videoProvider === 'cloudflare-r2' ? (
                          <a href={it.videoUrl} target="_blank" rel="noreferrer" style={{ color: '#073B2A' }}>
                            <code>Cloudflare R2 Video</code>
                          </a>
                        ) : (
                          <a href={it.youtubeUrl || `https://youtu.be/${it.youtubeId}`} target="_blank" rel="noreferrer" style={{ color: '#0066cc' }}>
                            <code>{it.youtubeId || 'Video'}</code>
                          </a>
                        )}
                      </td>
                      <td>
                        <button
                          className="admin-btn admin-btn-sm"
                          onClick={() => setEditingItem(editingItem?.no === it.no ? null : it)}
                        >
                          {editingItem?.no === it.no ? 'Close' : 'Edit'}
                        </button>
                        <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDeleteItem(it.no)}>Delete</button>
                      </td>
                    </tr>
                    {editingItem?.no === it.no && (
                      <tr className="admin-inline-edit-row">
                        <td colSpan={5}>
                          <form onSubmit={handleSaveItem} className="admin-form-card">
                            <h3>Edit Video #{editingItem.no}</h3>
                            <div className="admin-form-group">
                              <label>Video Title (English / Telugu):</label>
                              <input
                                type="text"
                                value={editingItem.title || ''}
                                onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                                required
                                className="admin-input"
                              />
                            </div>
                            <AdminVideoField
                              label="YouTube URL / ID or Upload Video (Cloudflare R2)"
                              value={editingItem.videoUrl || editingItem.youtubeUrl || editingItem.youtubeId || ''}
                              folder="kynkara"
                              required
                              onChange={({ url, youtubeId, provider }) =>
                                setEditingItem((prev) => ({
                                  ...prev,
                                  videoUrl: url,
                                  youtubeId,
                                  youtubeUrl: youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '',
                                  videoProvider: provider
                                }))
                              }
                            />
                            <div className="admin-form-group">
                              <label>Duration (e.g. 15:02):</label>
                              <input
                                type="text"
                                value={editingItem.duration || ''}
                                onChange={(e) => setEditingItem({ ...editingItem, duration: e.target.value })}
                                placeholder="12:35"
                                className="admin-input"
                              />
                            </div>
                            <div className="admin-form-btns">
                              <button type="submit" className="admin-btn admin-btn-success">Save Video</button>
                              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingItem(null)}>Cancel</button>
                            </div>
                          </form>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
