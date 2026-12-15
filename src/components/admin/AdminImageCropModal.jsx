import React, { useEffect, useRef, useState } from 'react';

const ASPECT_PRESETS = [
  { id: '2:1', label: 'Kamyamu / Wide Card (2:1)', ratio: 2 / 1 },
  { id: '16:9', label: 'Card Landscape (16:9)', ratio: 16 / 9 },
  { id: '4:3', label: 'Standard Card (4:3)', ratio: 4 / 3 },
  { id: '1:1', label: 'Square (1:1)', ratio: 1 }
];

const FRAME_BASE_WIDTH = 440;

export default function AdminImageCropModal({
  isOpen,
  imageSrc,
  fileName = 'cropped-image.jpg',
  defaultAspect = '16:9',
  onCancel,
  onConfirm,
  onUseOriginal
}) {
  const [aspectId, setAspectId] = useState(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [natSize, setNatSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [cropError, setCropError] = useState('');
  const dragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });
  const imgRef = useRef(null);

  const preset = ASPECT_PRESETS.find((p) => p.id === aspectId) || ASPECT_PRESETS[0];
  const frameWidth = FRAME_BASE_WIDTH;
  const frameHeight = Math.round(frameWidth / preset.ratio);

  useEffect(() => {
    if (!isOpen) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setCropError('');
    setAspectId(defaultAspect);
  }, [isOpen, imageSrc, defaultAspect]);

  if (!isOpen || !imageSrc) return null;

  // Base scale so image covers the crop frame at zoom = 1
  const baseScale =
    natSize.w > 0 && natSize.h > 0
      ? Math.max(frameWidth / natSize.w, frameHeight / natSize.h)
      : 1;
  const effectiveScale = baseScale * zoom;
  const displayW = natSize.w * effectiveScale;
  const displayH = natSize.h * effectiveScale;

  const clampOffset = (nx, ny, w = displayW, h = displayH) => {
    const maxX = Math.max(0, (w - frameWidth) / 2);
    const maxY = Math.max(0, (h - frameHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny))
    };
  };

  const handleImageLoad = (e) => {
    const img = e.currentTarget;
    setNatSize({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 });
    setOffset({ x: 0, y: 0 });
  };

  const startDrag = (clientX, clientY) => {
    setDragging(true);
    dragStartRef.current = {
      x: clientX,
      y: clientY,
      startX: offset.x,
      startY: offset.y
    };
  };

  const moveDrag = (clientX, clientY) => {
    if (!dragging) return;
    const dx = clientX - dragStartRef.current.x;
    const dy = clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.startX + dx, dragStartRef.current.startY + dy));
  };

  const endDrag = () => setDragging(false);

  const handleZoomChange = (nextZoom) => {
    const z = Number(nextZoom);
    const nextScale = baseScale * z;
    const nextW = natSize.w * nextScale;
    const nextH = natSize.h * nextScale;
    setZoom(z);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextW, nextH));
  };

  const handleAspectChange = (nextId) => {
    setAspectId(nextId);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || !natSize.w || !natSize.h) return;

    try {
      // Calculate source rectangle in natural image pixels
      const imgLeftInFrame = (frameWidth - displayW) / 2 + offset.x;
      const imgTopInFrame = (frameHeight - displayH) / 2 + offset.y;

      const sx = Math.max(0, (-imgLeftInFrame) / effectiveScale);
      const sy = Math.max(0, (-imgTopInFrame) / effectiveScale);
      const sw = Math.min(natSize.w - sx, frameWidth / effectiveScale);
      const sh = Math.min(natSize.h - sy, frameHeight / effectiveScale);

      const outWidth = Math.min(800, Math.max(420, Math.round(sw)));
      const outHeight = Math.round(outWidth / preset.ratio);

      const canvas = document.createElement('canvas');
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outWidth, outHeight);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setCropError('Could not export cropped image.');
            return;
          }
          const cleanBase = String(fileName || 'image').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
          const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
          const croppedFile = new File([blob], `${cleanBase}-cropped.${ext}`, { type: blob.type || 'image/jpeg' });
          onConfirm(croppedFile);
        },
        'image/webp',
        0.78
      );
    } catch (err) {
      setCropError(
        'This external image URL blocks cropping in browser security settings. Please upload the image file from your device or click "Use Original".'
      );
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{ zIndex: 2200 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="modal-dialog booking-modal-wide"
        role="dialog"
        aria-modal="true"
        aria-label="Crop Card Image"
        style={{ maxWidth: 540 }}
      >
        <div className="dhead" style={{ flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8A641A', fontWeight: 700 }}>
              ✂️ Card Image Cropper
            </div>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Select Area to Fit Card</h3>
          </div>
          <button type="button" className="ib" onClick={onCancel} aria-label="Close">
            ✕
          </button>
        </div>

        <div style={{ padding: '16px 20px 20px', overflowY: 'auto', flex: '1 1 auto' }}>
          {/* Aspect Ratio Presets */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12, justifyContent: 'center' }}>
            {ASPECT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleAspectChange(p.id)}
                className={`admin-btn admin-btn-sm ${aspectId === p.id ? 'admin-btn-primary' : ''}`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Interactive Crop Viewport */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div
              onMouseDown={(e) => {
                e.preventDefault();
                startDrag(e.clientX, e.clientY);
              }}
              onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
              onMouseUp={endDrag}
              onMouseLeave={endDrag}
              onTouchStart={(e) => {
                if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
              }}
              onTouchEnd={endDrag}
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: frameWidth,
                aspectRatio: `${frameWidth} / ${frameHeight}`,
                overflow: 'hidden',
                borderRadius: 10,
                border: '2px solid #C9972D',
                background: '#073B2A',
                cursor: dragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                touchAction: 'none'
              }}
              title="Drag image to adjust crop area"
            >
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Crop preview"
                crossOrigin="anonymous"
                onLoad={handleImageLoad}
                draggable={false}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: displayW || '100%',
                  height: displayH || '100%',
                  maxWidth: 'none',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                  pointerEvents: 'none'
                }}
              />
              {/* Subtle rule-of-thirds grid */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                  backgroundSize: '33.333% 33.333%'
                }}
              />
            </div>
          </div>

          {/* Zoom Slider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#073B2A', minWidth: 56 }}>
              Zoom: {zoom.toFixed(1)}×
            </span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              style={{ flex: 1, accentColor: '#073B2A' }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-secondary"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
            >
              Reset
            </button>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>
            Drag the photo inside the frame and adjust zoom so it fits the card cleanly.
          </p>

          {cropError && (
            <div style={{ padding: '8px 12px', marginBottom: 12, background: '#fee2e2', color: '#991b1b', borderRadius: 8, fontSize: '0.82rem', fontWeight: 600 }}>
              {cropError}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {typeof onUseOriginal === 'function' && (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={onUseOriginal}
              >
                Use Original
              </button>
            )}
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="admin-btn admin-btn-success" onClick={handleApplyCrop}>
              ✂️ Crop & Save Image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
