import React, { useEffect, useState } from 'react';
import { PHONEPE_QR_IMAGE, PHONEPE_MERCHANT_LABEL } from '../utils/paymentService';

export function PhonePeQrCard({
  isEn = true,
  amountLabel = '',
  upiId = '',
  onCopyUpi = null,
  copiedUpi = false,
  onOpenUpiApp = null,
  compact = false
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        padding: compact ? 12 : 16,
        borderRadius: 12,
        background: '#111114',
        border: '1.5px solid #C9972D',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 12
      }}
    >
      <div style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.04em', color: '#E9D5FF' }}>
        {isEn ? 'PHONEPE / UPI ACCEPTED HERE' : 'PhonePe / UPI ద్వారా స్కాన్ చేసి చెల్లించండి'}
      </div>

      <div
        style={{
          background: '#000',
          borderRadius: 10,
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.14)',
          maxWidth: compact ? 210 : 250,
          width: '100%'
        }}
      >
        <img
          src={PHONEPE_QR_IMAGE}
          alt={`PhonePe QR Code - ${PHONEPE_MERCHANT_LABEL}`}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </div>

      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FDE68A' }}>
        {PHONEPE_MERCHANT_LABEL}
        {amountLabel ? ` · ${amountLabel}` : ''}
      </div>

      {upiId && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.08)',
            padding: '6px 10px',
            borderRadius: 8,
            width: '100%'
          }}
        >
          <code style={{ fontSize: '0.84rem', color: '#FFF8E9' }}>{upiId}</code>
          {onCopyUpi && (
            <button
              type="button"
              className="contact-copy-btn"
              onClick={onCopyUpi}
              style={{ marginLeft: 'auto' }}
            >
              {copiedUpi ? (isEn ? 'Copied' : 'కాపీ అయింది') : isEn ? 'Copy' : 'కాపీ'}
            </button>
          )}
        </div>
      )}

      {onOpenUpiApp && (
        <button type="button" className="btn primary btn-full" onClick={onOpenUpiApp}>
          {isEn ? 'Open PhonePe / UPI App' : 'PhonePe / UPI యాప్ తెరవండి'}
        </button>
      )}
    </div>
  );
}

export function PaymentScreenshotProofBox({
  isEn = true,
  amountLabel = '',
  screenshotFile = null,
  onScreenshotChange,
  transactionRef = '',
  onTransactionRefChange,
  confirmed = false,
  onConfirmedChange,
  requireScreenshot = true,
  showCheckbox = true
}) {
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!screenshotFile) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(screenshotFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [screenshotFile]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0] || null;
    if (onScreenshotChange) onScreenshotChange(file);
  };

  return (
    <div
      className="booking-pay-confirm-gate"
      style={{
        marginTop: 12,
        padding: 14,
        background: '#FFFDF8',
        border: '1.5px solid #DCCB9B',
        borderRadius: 10
      }}
    >
      <div style={{ marginBottom: 12 }}>
        <label
          style={{
            display: 'block',
            fontSize: '0.9rem',
            fontWeight: 700,
            color: '#073B2A',
            marginBottom: 6
          }}
        >
          {isEn
            ? `Upload Payment Screenshot ${requireScreenshot ? '*' : '(Optional)'}`
            : `చెల్లింపు స్క్రీన్‌షాట్ అప్‌లోడ్ చేయండి ${requireScreenshot ? '*' : '(ఐచ్ఛికం)'}`}
        </label>
        <p style={{ margin: '0 0 8px', fontSize: '0.8rem', color: '#4F6354' }}>
          {isEn
            ? 'After completing payment via PhonePe QR / UPI / Bank, attach your payment screenshot so our Admin team can verify it.'
            : 'PhonePe QR / UPI / బ్యాంక్ ద్వారా చెల్లింపు పూర్తయిన తర్వాత, అడ్మిన్ పరిశీలన కోసం స్క్రీన్‌షాట్ అప్‌లోడ్ చేయండి.'}
        </p>

        <input
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          style={{
            display: 'block',
            width: '100%',
            padding: '8px',
            background: '#FFFFFF',
            border: '1px dashed #C9972D',
            borderRadius: 8,
            fontSize: '0.86rem',
            cursor: 'pointer'
          }}
        />

        {previewUrl && (
          <div
            style={{
              marginTop: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: 8,
              background: '#F4FAF6',
              border: '1px solid #86EFAC',
              borderRadius: 8
            }}
          >
            <img
              src={previewUrl}
              alt="Payment screenshot preview"
              style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1' }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#166534', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                ✓ {screenshotFile?.name}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#4F6354' }}>
                {isEn ? 'Screenshot attached for Admin verification' : 'అడ్మిన్ పరిశీలనకు స్క్రీన్‌షాట్ జతచేయబడింది'}
              </div>
            </div>
            <button
              type="button"
              className="contact-copy-btn"
              onClick={() => onScreenshotChange && onScreenshotChange(null)}
            >
              {isEn ? 'Remove' : 'తొలగించు'}
            </button>
          </div>
        )}
      </div>

      <label
        style={{
          display: 'block',
          marginBottom: showCheckbox ? 10 : 0,
          fontSize: '0.88rem',
          fontWeight: 600,
          color: '#073B2A'
        }}
      >
        {isEn ? 'Transaction ID / UTR (Optional)' : 'లావాదేవీ ID / UTR (ఐచ్ఛికం)'}
        <input
          type="text"
          value={transactionRef}
          onChange={(e) => onTransactionRefChange && onTransactionRefChange(e.target.value)}
          placeholder={isEn ? 'Enter PhonePe / UPI / Bank UTR number' : 'PhonePe / UPI / బ్యాంక్ రిఫరెన్స్ నంబర్'}
          style={{
            marginTop: 4,
            width: '100%',
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid #DCCB9B',
            background: '#FFFFFF'
          }}
        />
      </label>

      {showCheckbox && (
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 600,
            color: '#073B2A'
          }}
        >
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onConfirmedChange && onConfirmedChange(e.target.checked)}
            style={{ width: 16, height: 16 }}
          />
          <span>
            {isEn
              ? `I have completed the ${amountLabel ? `${amountLabel} ` : ''}payment and uploaded the screenshot`
              : `నేను ${amountLabel ? `${amountLabel} ` : ''}చెల్లింపు పూర్తి చేసి స్క్రీన్‌షాట్ అప్‌లోడ్ చేశాను`}
          </span>
        </label>
      )}
    </div>
  );
}

