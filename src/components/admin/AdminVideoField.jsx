import React, { useState } from 'react';
import { uploadVideo, isCloudflareConfigured } from '../../utils/adminDataService';
import { resolveVideoSource, extractYouTubeId } from '../../utils/videoPlayer';

export default function AdminVideoField({
  label = 'Video (YouTube URL or Upload Video to Cloudflare R2)',
  value = '',
  onChange,
  folder = 'videos',
  required = false,
  placeholder = 'https://www.youtube.com/watch?v=... or upload video'
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isCloudflareConfigured()) {
      setNote('Connect Cloudflare Worker & R2 bucket first to upload video files.');
      return;
    }

    setUploading(true);
    setProgress(0);
    setNote('Uploading video to Cloudflare R2...');

    try {
      const res = await uploadVideo(file, { folder }, (pct) => setProgress(pct));
      if (res && res.url) {
        onChange({
          url: res.url,
          youtubeId: '',
          provider: 'cloudflare-r2'
        });
        setNote('Uploaded to Cloudflare R2!');
      } else {
        setNote('Upload failed.');
      }
    } catch (err) {
      setNote(err?.message || 'Video upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleTextChange = (raw) => {
    const ytId = extractYouTubeId(raw);
    onChange({
      url: raw,
      youtubeId: ytId,
      provider: ytId ? 'youtube' : ''
    });
  };

  const resolved = resolveVideoSource({ videoUrl: value });

  return (
    <div className="admin-form-group">
      <label>{label}:</label>
      <div className="admin-form-row" style={{ marginBottom: 4 }}>
        <input
          type="text"
          value={value || ''}
          onChange={(e) => handleTextChange(e.target.value)}
          required={required}
          placeholder={placeholder}
          className="admin-input"
        />
        <input
          type="file"
          accept="video/*"
          onChange={handleFileUpload}
          disabled={uploading}
          className="admin-input"
          title="Upload video to Cloudflare R2 Media Bucket"
        />
      </div>

      {uploading && (
        <div style={{ fontSize: '0.82rem', color: '#073B2A', fontWeight: 600, marginBottom: 6 }}>
          Uploading to Cloudflare R2: {progress}%
        </div>
      )}

      {note && !uploading && (
        <div style={{ fontSize: '0.8rem', color: '#555', marginBottom: 6 }}>{note}</div>
      )}

      {resolved.kind !== 'none' && (
        <div style={{ marginTop: 8 }}>
          {resolved.kind === 'youtube' ? (
            <iframe
              width="320"
              height="180"
              src={resolved.embedUrl}
              title="Video preview"
              style={{ border: 0, borderRadius: 6 }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              src={resolved.src}
              controls
              style={{ maxWidth: 320, maxHeight: 180, borderRadius: 6 }}
            />
          )}
        </div>
      )}
    </div>
  );
}
