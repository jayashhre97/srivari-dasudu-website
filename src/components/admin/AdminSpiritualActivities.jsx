import React, { useState, useEffect } from 'react';
import {
  getSpiritualActivities,
  saveSpiritualActivity,
  deleteSpiritualActivity,
  uploadImage,
  uploadVideo,
  isCloudflareConfigured
} from '../../utils/adminDataService';
import { extractYouTubeId, resolveVideoSource } from '../../utils/videoPlayer';

export const SPIRITUAL_ACTIVITIES_STORAGE_KEY = 'srivari_spiritual_activities';

export { extractYouTubeId };

export default function AdminSpiritualActivities() {
  const getInitialItems = () => {
    try {
      const local = localStorage.getItem(SPIRITUAL_ACTIVITIES_STORAGE_KEY);
      return local ? JSON.parse(local) : [];
    } catch (e) {
      return [];
    }
  };

  const [items, setItems] = useState(getInitialItems);
  const [editingItem, setEditingItem] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    getSpiritualActivities()
      .then((data) => {
        if (data && data.length > 0) {
          setItems(data);
          localStorage.setItem(SPIRITUAL_ACTIVITIES_STORAGE_KEY, JSON.stringify(data));
        }
      })
      .catch(() => {});
  }, []);

  const persistList = (updated) => {
    setItems(updated);
    localStorage.setItem(SPIRITUAL_ACTIVITIES_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('spiritual-activities-updated'));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingItem) return;

    const isVideo = file.type.startsWith('video/');
    setUploading(true);
    setStatusMsg(isVideo ? 'Uploading video to Cloudflare...' : 'Processing image...');

    try {
      if (isCloudflareConfigured()) {
        if (isVideo) {
          const res = await uploadVideo(
            file,
            { folder: 'spiritual-activities' },
            (pct) => setStatusMsg(`Uploading video to Cloudflare: ${pct}%`)
          );
          if (res && res.url) {
            setEditingItem((prev) => ({
              ...prev,
              mediaType: 'video',
              mediaUrl: res.url,
              videoProvider: res.provider
            }));
            setStatusMsg('Uploaded to Cloudflare R2!');
            setUploading(false);
            return;
          }
        } else {
          const url = await uploadImage(file, `spiritual-activities/${Date.now()}-${file.name}`);
          if (url) {
            setEditingItem((prev) => ({
              ...prev,
              mediaType: 'image',
              mediaUrl: url
            }));
            setStatusMsg('Uploaded to Cloudflare R2!');
            setUploading(false);
            return;
          }
        }
      }

      if (isVideo && file.size > 2 * 1024 * 1024) {
        setStatusMsg('Video >2MB requires Cloudflare DB keys in Cloudflare DB & Keys settings.');
        setUploading(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setEditingItem((prev) => ({
          ...prev,
          mediaType: isVideo ? 'video' : 'image',
          mediaUrl: reader.result
        }));
        setStatusMsg('Media ready!');
        setUploading(false);
      };
      reader.onerror = () => {
        setStatusMsg('Failed to read file.');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setStatusMsg(err?.message || 'Upload failed.');
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving...');

    const exists = items.some((it) => it.id === editingItem.id);
    const record = {
      ...editingItem,
      updatedAt: new Date().toISOString()
    };

    const updated = exists
      ? items.map((it) => (it.id === record.id ? record : it))
      : [record, ...items];

    persistList(updated);

    try {
      await saveSpiritualActivity(record.id, record);
    } catch (err) {
      console.warn('Cloudflare sync skipped, saved locally');
    }

    setStatusMsg('Saved successfully!');
    setEditingItem(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this spiritual activity?')) return;
    const updated = items.filter((it) => it.id !== id);
    persistList(updated);
    try {
      await deleteSpiritualActivity(id);
    } catch (e) {}
  };

  const handleAddNew = () => {
    setEditingItem({
      id: `sp-act-${Date.now()}`,
      mediaType: 'image',
      mediaUrl: '',
      titleEn: '',
      titleTe: '',
      tag: '',
      descriptionEn: '',
      descriptionTe: '',
      createdAt: new Date().toISOString()
    });
  };

  const previewVideo =
    editingItem?.mediaType === 'video'
      ? resolveVideoSource({ mediaUrl: editingItem.mediaUrl })
      : null;

  const isEditingExisting = Boolean(editingItem && items.some((i) => i.id === editingItem.id));

  const renderEditForm = () => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>
        {isEditingExisting
          ? 'Edit Spiritual Activity'
          : 'New Spiritual Activity'}
      </h3>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Media Type:</label>
              <select
                value={editingItem.mediaType || 'image'}
                onChange={(e) => setEditingItem({ ...editingItem, mediaType: e.target.value })}
                className="admin-input"
              >
                <option value="image">Image (Photo)</option>
                <option value="video">Video (YouTube Link or MP4)</option>
                <option value="none">Text Only (No Media)</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label>Date / Category Tag (Optional):</label>
              <input
                type="text"
                value={editingItem.tag || ''}
                onChange={(e) => setEditingItem({ ...editingItem, tag: e.target.value })}
                placeholder="e.g. Pournami Seva • Nov 2026"
                className="admin-input"
              />
            </div>
          </div>

          {editingItem.mediaType !== 'none' && (
            <div className="admin-form-row">
              <div className="admin-form-group">
                <label>
                  {editingItem.mediaType === 'video'
                    ? 'YouTube URL / ID or Direct Video URL (.mp4):'
                    : 'Image URL / Path:'}
                </label>
                <input
                  type="text"
                  value={editingItem.mediaUrl || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, mediaUrl: e.target.value })}
                  placeholder={
                    editingItem.mediaType === 'video'
                      ? 'https://youtu.be/... or /videos/...'
                      : '/images/cards/... or https://...'
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <label>
                  {editingItem.mediaType === 'video'
                    ? 'Or Upload Video File:'
                    : 'Or Upload Image File:'}
                </label>
                <input
                  type="file"
                  accept={editingItem.mediaType === 'video' ? 'video/*' : 'image/*'}
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="admin-input"
                />
              </div>
            </div>
          )}

          {editingItem.mediaType === 'image' && editingItem.mediaUrl && (
            <div style={{ marginBottom: '14px' }}>
              <img
                src={editingItem.mediaUrl}
                alt="Preview"
                style={{ maxHeight: '160px', borderRadius: '6px', border: '1px solid #ddd' }}
              />
            </div>
          )}

          {editingItem.mediaType === 'video' && editingItem.mediaUrl && (
            <div style={{ marginBottom: '14px' }}>
              {previewVideo && previewVideo.kind === 'youtube' ? (
                <iframe
                  width="320"
                  height="180"
                  src={previewVideo.embedUrl}
                  title="Video preview"
                  style={{ border: 0, borderRadius: '6px' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={editingItem.mediaUrl}
                  controls
                  style={{ maxWidth: '320px', maxHeight: '180px', borderRadius: '6px' }}
                />
              )}
            </div>
          )}

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label>Title (English):</label>
              <input
                type="text"
                value={editingItem.titleEn || ''}
                onChange={(e) => setEditingItem({ ...editingItem, titleEn: e.target.value })}
                required
                placeholder="Enter activity title"
                className="admin-input"
              />
            </div>
            <div className="admin-form-group">
              <label>Title (Telugu):</label>
              <input
                type="text"
                value={editingItem.titleTe || ''}
                onChange={(e) => setEditingItem({ ...editingItem, titleTe: e.target.value })}
                placeholder="కార్యక్రమం శీర్షిక"
                className="admin-input"
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label>Description (English — shown below image/video):</label>
            <textarea
              rows="3"
              value={editingItem.descriptionEn || ''}
              onChange={(e) => setEditingItem({ ...editingItem, descriptionEn: e.target.value })}
              required
              placeholder="Write details or description for this activity..."
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label>Description (Telugu — optional):</label>
            <textarea
              rows="3"
              value={editingItem.descriptionTe || ''}
              onChange={(e) => setEditingItem({ ...editingItem, descriptionTe: e.target.value })}
              placeholder="తెలుగులో వివరాలు..."
              className="admin-input"
            />
          </div>

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Save Activity'}
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => setEditingItem(null)}
        >
          Cancel
        </button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button className="admin-btn admin-btn-primary" onClick={handleAddNew}>
          + Add Spiritual Activity
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {editingItem && !isEditingExisting && renderEditForm()}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Media</th>
              <th>Title</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ textAlign: 'center', padding: '28px', color: '#666' }}>
                  No spiritual activities added yet. Click <strong>+ Add Spiritual Activity</strong> above to add images, videos, and descriptions.
                </td>
              </tr>
            ) : (
              items.map((act) => {
                const ytId = act.mediaType === 'video' ? extractYouTubeId(act.mediaUrl) : '';
                return (
                  <React.Fragment key={act.id}>
                    <tr>
                      <td>
                        {act.mediaType === 'image' && act.mediaUrl ? (
                          <img
                            src={act.mediaUrl}
                            alt={act.titleEn}
                            style={{ width: '64px', height: '44px', objectFit: 'cover', borderRadius: '4px' }}
                          />
                        ) : act.mediaType === 'video' ? (
                          <span className="admin-tag">{ytId ? 'YouTube Video' : 'Video'}</span>
                        ) : (
                          <span className="admin-tag">Text</span>
                        )}
                      </td>
                      <td>
                        <strong>{act.titleEn}</strong>
                        {act.titleTe && <div style={{ fontSize: '0.85em', color: '#666' }}>{act.titleTe}</div>}
                        {act.tag && <div style={{ fontSize: '0.78em', color: '#999' }}>{act.tag}</div>}
                      </td>
                      <td style={{ maxWidth: '340px' }}>{act.descriptionEn}</td>
                      <td>
                        <button
                          className="admin-btn admin-btn-sm"
                          onClick={() => setEditingItem(editingItem?.id === act.id ? null : act)}
                        >
                          {editingItem?.id === act.id ? 'Close' : 'Edit'}
                        </button>
                        <button
                          className="admin-btn admin-btn-sm admin-btn-danger"
                          style={{ marginLeft: '6px' }}
                          onClick={() => handleDelete(act.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                    {editingItem?.id === act.id && (
                      <tr className="admin-inline-edit-row">
                        <td colSpan={4}>{renderEditForm()}</td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

