import React, { useState } from 'react';
import { uploadImage, isCloudflareConfigured } from '../../utils/adminDataService';

export default function AdminImageField({
  label = 'Image',
  value = '',
  onChange,
  folder = 'admin-uploads',
  required = false,
  placeholder = '/images/cards/...'
}) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      if (isCloudflareConfigured()) {
        const url = await uploadImage(file, `${folder}/${Date.now()}-${file.name}`);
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
        <div style={{ marginTop: '8px' }}>
          <img
            src={value}
            alt="Preview"
            style={{ maxHeight: '110px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}
    </div>
  );
}
