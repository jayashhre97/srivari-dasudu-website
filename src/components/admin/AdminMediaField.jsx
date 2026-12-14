import React, { useState } from 'react';
import { uploadImage, uploadVideo, isCloudflareConfigured } from '../../utils/adminDataService';
import { extractYouTubeId, resolveVideoSource } from '../../utils/videoPlayer';
import AdminImageCropModal from './AdminImageCropModal';

export default function AdminMediaField({
  label = 'Media',
  mediaType = 'image',
  mediaUrl = '',
  mediaFit = 'cover',
  onChange,
  folder = 'goseva-media',
  allowNone = true,
  showFitSelector = true,
  required = false
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState('');
  const [cropState, setCropState] = useState(null);

  const emit = (patch) => {
    if (!onChange) return;
    onChange({
      mediaType,
      mediaUrl,
      mediaFit,
      ...patch
    });
  };

  const closeCropModal = () => {
    if (cropState?.objectUrl) URL.revokeObjectURL(cropState.objectUrl);
    setCropState(null);
  };

  const processFile = async (file) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const nextType = isVideo ? 'video' : 'image';

    setUploading(true);
    setProgress(0);
    setNote(isVideo ? 'Uploading video to Cloudflare R2...' : 'Uploading image...');

    try {
      if (isCloudflareConfigured()) {
        if (isVideo) {
          const res = await uploadVideo(file, { folder }, (pct) => setProgress(pct));
          if (res?.url) {
            emit({ mediaType: 'video', mediaUrl: res.url });
            setNote('Video uploaded to Cloudflare R2!');
            setUploading(false);
            return;
          }
        } else {
          const safeName = String(file.name || 'image').replace(/[^a-zA-Z0-9._-]/g, '_');
          const url = await uploadImage(file, `${folder}/${Date.now()}-${safeName}`);
          if (url) {
            emit({ mediaType: 'image', mediaUrl: url });
            setNote('Image uploaded to Cloudflare R2!');
            setUploading(false);
            return;
          }
        }
      }

      if (isVideo && file.size > 2 * 1024 * 1024) {
        setNote('Videos larger than 2MB require Cloudflare R2 connection.');
        setUploading(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        emit({ mediaType: nextType, mediaUrl: String(reader.result || '') });
        setNote(isVideo ? 'Video ready (local preview)' : 'Image ready!');
        setUploading(false);
      };
      reader.onerror = () => {
        setNote('Failed to read selected file.');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setNote(err?.message || 'Upload failed.');
      setUploading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const objectUrl = URL.createObjectURL(file);
      setCropState({ src: objectUrl, file, fileName: file.name, objectUrl });
      return;
    }

    processFile(file);
  };

  const handleUrlInput = (val) => {
    const ytId = extractYouTubeId(val);
    const isVideoUrl = Boolean(ytId) || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(val.trim());
    emit({
      mediaType: mediaType === 'none' ? (isVideoUrl ? 'video' : 'image') : isVideoUrl ? 'video' : mediaType,
      mediaUrl: val
    });
  };

  const resolvedVideo = mediaType === 'video' ? resolveVideoSource({ mediaUrl }) : null;

  return (
    <div className="admin-form-group">
      <div className="admin-form-row" style={{ marginBottom: 8 }}>
        <div className="admin-form-group" style={{ marginBottom: 0 }}>
          <label>{label} Type:</label>
          <select
            value={mediaType || 'image'}
            onChange={(e) => emit({ mediaType: e.target.value })}
            className="admin-input"
          >
            <option value="image">Image (Photo / Graphic)</option>
            <option value="video">Video (YouTube URL or MP4/R2 Upload)</option>
            {allowNone && <option value="none">No Media (Text Card Only)</option>}
          </select>
        </div>

        {showFitSelector && mediaType !== 'none' && (
          <div className="admin-form-group" style={{ marginBottom: 0 }}>
            <label>Card Media Adjustment:</label>
            <select
              value={mediaFit || 'cover'}
              onChange={(e) => emit({ mediaFit: e.target.value })}
              className="admin-input"
            >
              <option value="cover">Fill Card (Crop to Fit)</option>
              <option value="contain">Fit Full Media (No Cropping)</option>
              <option value="auto">Auto / Natural Height</option>
            </select>
          </div>
        )}
      </div>

      {mediaType !== 'none' && (
        <>
          <div className="admin-form-row" style={{ marginBottom: 4 }}>
            <input
              type="file"
              accept={mediaType === 'video' ? 'video/*,image/*' : 'image/*,video/*'}
              onChange={handleFileChange}
              disabled={uploading}
              className="admin-input"
              title="Upload image or video file"
            />
            <input
              type="text"
              value={mediaUrl || ''}
              onChange={(e) => handleUrlInput(e.target.value)}
              required={required}
              placeholder={
                mediaType === 'video'
                  ? 'https://youtu.be/... or direct .mp4 URL'
                  : '/images/goseva/... or https://...'
              }
              className="admin-input"
            />
          </div>

          {uploading && (
            <div style={{ fontSize: '0.82rem', color: '#073B2A', fontWeight: 600, marginBottom: 6 }}>
              Uploading{progress > 0 ? `: ${progress}%` : '...'}
            </div>
          )}

          {note && !uploading && (
            <div style={{ fontSize: '0.8rem', color: '#555', marginBottom: 6 }}>{note}</div>
          )}

          {mediaUrl && (
            <div style={{ marginTop: 8 }}>
              {mediaType === 'video' && resolvedVideo ? (
                resolvedVideo.kind === 'youtube' ? (
                  <iframe
                    width="300"
                    height="170"
                    src={resolvedVideo.embedUrl}
                    title="Video preview"
                    style={{ border: 0, borderRadius: 6 }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={resolvedVideo.src}
                    controls
                    style={{ maxWidth: 300, maxHeight: 180, borderRadius: 6, background: '#000' }}
                  />
                )
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <img
                    src={mediaUrl}
                    alt="Preview"
                    style={{
                      maxHeight: 140,
                      maxWidth: '100%',
                      objectFit: mediaFit === 'contain' ? 'contain' : 'cover',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1'
                    }}
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-sm"
                    onClick={() => setCropState({ src: mediaUrl, file: null, fileName: 'media-image.jpg', objectUrl: '' })}
                    disabled={uploading}
                  >
                    ✂️ Crop Image
                  </button>
                </div>
              )}
            </div>
          )}

          <AdminImageCropModal
            isOpen={Boolean(cropState)}
            imageSrc={cropState?.src || ''}
            fileName={cropState?.fileName || 'media-image.jpg'}
            onCancel={closeCropModal}
            onUseOriginal={
              cropState?.file
                ? () => {
                    const orig = cropState.file;
                    closeCropModal();
                    processFile(orig);
                  }
                : undefined
            }
            onConfirm={(croppedFile) => {
              closeCropModal();
              processFile(croppedFile);
            }}
          />
        </>
      )}
    </div>
  );
}

