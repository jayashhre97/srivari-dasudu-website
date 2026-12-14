import React, { useState } from 'react';
import { uploadImage, isCloudflareConfigured } from '../../utils/adminDataService';
import AdminImageCropModal from './AdminImageCropModal';

export default function AdminImageField({
  label = 'Image',
  value = '',
  onChange,
  folder = 'admin-uploads',
  required = false,
  placeholder = '/images/cards/...'
}) {
  const [uploading, setUploading] = useState(false);
  const [cropState, setCropState] = useState(null); // { src, file, objectUrl }

  const uploadOrReadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      if (isCloudflareConfigured()) {
        const safeName = String(file.name || 'image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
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
