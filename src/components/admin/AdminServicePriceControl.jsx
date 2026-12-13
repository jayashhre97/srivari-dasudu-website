import React from 'react';
import { useAdminI18n } from '../../utils/adminI18n';

export default function AdminServicePriceControl({
  priceMode = 'fixed',
  price = '',
  isDirty = false,
  onModeChange,
  onPriceChange,
  onSave
}) {
  const { label, pick } = useAdminI18n();
  const isOnReq = priceMode === 'on_request';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 225 }}>
      <select
        value={priceMode}
        onChange={(e) => onModeChange(e.target.value)}
        style={{
          padding: '4px 8px',
          border: '1px solid #DCCB9B',
          borderRadius: 6,
          fontSize: '0.82rem',
          fontWeight: 600,
          background: isOnReq ? '#FFF8E9' : '#fff',
          color: '#073B2A'
        }}
      >
        <option value="fixed">{pick('Fixed (₹)', 'నిర్ణీత ధర (₹)')}</option>
        <option value="on_request">{pick('On Request', 'అభ్యర్థన మేరకు')}</option>
      </select>

      {isOnReq ? (
        <span
          className="admin-tag"
          style={{
            background: '#fef3c7',
            color: '#92400e',
            border: '1px solid #fcd34d'
          }}
        >
          {pick('On Request', 'అభ్యర్థన మేరకు')}
        </span>
      ) : (
        <input
          type="number"
          min="0"
          value={price}
          onChange={(e) => onPriceChange(e.target.value)}
          style={{ width: 82, padding: '4px 6px', border: '1px solid #ccc', borderRadius: 4 }}
        />
      )}

      <button
        type="button"
        className={`admin-btn admin-btn-sm ${isDirty ? 'admin-btn-success' : ''}`}
        onClick={onSave}
      >
        {isDirty ? pick('Save*', 'సేవ్*') : label('save')}
      </button>
    </div>
  );
}

