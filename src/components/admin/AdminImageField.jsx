import React, { useState } from 'react';
import { uploadImage, isCloudflareConfigured } from '../../utils/adminDataService';
import AdminImageCropModal from './AdminImageCropModal';

async function compressImageFile(file, maxWidth = 800, quality = 0.78) {
  if (!file || !file.type?.startsWith('image/')) return file;
  // Skip SVG/GIF or already tiny (< 120 KB) WebP/JPEG
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  if (file.size <= 120 * 1024 && (file.type === 'image/webp' || file.type === 'image/jpeg')) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const cleanBase = String(file.name || 'image').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
            const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
            resolve(new File([blob], `${cleanBase}.${ext}`, { type: blob.type || 'image/jpeg' }));
          },
          'image/webp',
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export default function AdminImageField({
  label = 'Image',
  value = '',
  onChange,
  folder = 'admin-uploads',
  defaultAspect = '16:9',
  required = false,
  placeholder = '/images/cards/...'
}) {
  const [uploading, setUploading] = useState(false);
  const [cropState, setCropState] = useState(null); // { src, file, objectUrl }

  const uploadOrReadFile = async (rawFile) => {
    if (!rawFile) return;
    setUploading(true);
    try {
      const file = await compressImageFile(rawFile);
      if (isCloudflareConfigured()) {
        const safeName = String(file.name || 'image.webp').replace(/[^a-zA-Z0-9._-]/g, '_');
        const url = await uploadImage(file, `${folder}/${Date.now()}-${safeName}`);
        if (url) {
          onChange(url);
          setUploading(false);
          return;
        }
      }

      const reader = new FileReader();
      reader.onload = () => {
        onChange(reader.result);
        setUploading(false);
      };
      reader.onerror = () => {
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setUploading(false);
    }
  };

  const closeCropModal = () => {
    if (cropState?.objectUrl) {
      URL.revokeObjectURL(cropState.objectUrl);
    }
    setCropState(null);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setCropState({ src: objectUrl, file, fileName: file.name, objectUrl });
  };

  return (
    <div className="admin-form-group">
      <label>{label} (Choose File from Device or Paste URL):</label>
      <div className="admin-form-row" style={{ marginBottom: 0 }}>
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={uploading}
          className="admin-input"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          placeholder={uploading ? 'Uploading...' : placeholder}
          className="admin-input"
        />
      </div>
      {value && (
        <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <img
            src={value}
            alt="Preview"
            style={{ maxHeight: '110px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <button
            type="button"
            className="admin-btn admin-btn-sm"
            onClick={() => setCropState({ src: value, file: null, fileName: 'card-image.jpg', objectUrl: '' })}
            disabled={uploading}
          >
            ✂️ Crop Image
          </button>
        </div>
      )}

      <AdminImageCropModal
        isOpen={Boolean(cropState)}
        imageSrc={cropState?.src || ''}
        fileName={cropState?.fileName || 'card-image.jpg'}
        defaultAspect={defaultAspect}
        onCancel={closeCropModal}
        onUseOriginal={
          cropState?.file
            ? () => {
                const orig = cropState.file;
                closeCropModal();
                uploadOrReadFile(orig);
              }
            : undefined
        }
        onConfirm={(croppedFile) => {
          closeCropModal();
          uploadOrReadFile(croppedFile);
        }}
      />
    </div>
  );
}
