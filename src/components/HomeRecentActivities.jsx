import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getRecentActivities } from '../utils/adminDataService';
import { useCloudCollection } from '../hooks/useCloudSyncedData';
import { resolveVideoSource } from '../utils/videoPlayer';

const DEFAULT_ACTIVITIES = [
  {
    id: 'act-gouseva',
    type: 'gouseva',
    categoryEn: 'Gouseva',
    categoryTe: 'గోసేవ',
    image: '/images/goseva/activity-feeding.jpg',
    targetPage: 'goseva'
  },
  {
    id: 'act-kamyamu',
    type: 'kamyamu',
    categoryEn: 'Kamyamu',
    categoryTe: 'కామ్యము',
    image: '/images/cards/event-05-sudarshana.jpg',
    targetPage: 'kamyamu'
  },
  {
    id: 'act-smartam',
    type: 'smartam',
    categoryEn: 'Smartam',
    categoryTe: 'స్మార్తం',
    image: '/images/smartam/house-opening.jpg',
    targetPage: 'smartam'
  },
  {
    id: 'act-remedies',
    type: 'remedies',
    categoryEn: 'Remedies',
    categoryTe: 'పరిహారాలు',
    image: '/images/cards/remedy-1-health.jpg',
    targetPage: 'remedies'
  }
];

export default function HomeRecentActivities({ onNavigate, onBook }) {
  const { isEn } = useLanguage();
  const [isPaused, setIsPaused] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [activePreview, setActivePreview] = useState(null);
  const rawActivities = useCloudCollection(
    'srivari_recent_activities',
    DEFAULT_ACTIVITIES,
    getRecentActivities,
    'recent-activities-updated'
  );

  // If D1 only has newly added custom items (defaults not seeded yet), keep defaults alongside them
  const hasAnyDefault = DEFAULT_ACTIVITIES.some((def) => rawActivities.some((a) => a.id === def.id));
  const activitiesList =
    rawActivities.length > 0 && !hasAnyDefault
      ? [...rawActivities, ...DEFAULT_ACTIVITIES]
      : rawActivities;

  // Quadruple items only when there are multiple cards for seamless infinite marquee
  const displayActivities =
    activitiesList.length > 1
      ? [...activitiesList, ...activitiesList, ...activitiesList, ...activitiesList]
      : activitiesList;

  const openVideoModal = (act) => {
    const src = resolveVideoSource({ videoUrl: act.videoUrl }, true);
    if (!src) return;
    setIsPaused(true);
    setActiveVideo({
      title: isEn ? act.categoryEn : act.categoryTe,
      videoSrc: src
    });
  };

  const openPreviewModal = (act) => {
    setIsPaused(true);
    setActivePreview({
      title: isEn ? act.categoryEn : act.categoryTe || act.categoryEn,
      desc: isEn ? (act.descriptionEn || '') : (act.descriptionTe || act.descriptionEn || ''),
      image: act.image || ''
    });
  };

  const handleCardAction = (act, hasVideo) => {
    const target = String(act.targetPage || '').trim().toLowerCase();
    if (hasVideo) {
      openVideoModal(act);
      return;
    }
    if (!target || target === 'home' || target === 'none') {
      openPreviewModal(act);
      return;
    }
    onNavigate(act.targetPage);
  };

  return (
    <section className="temple-section recent-activities-section" aria-label="Recent Sacred Activities">
      <div className="wrap">
        {/* Clean Centered Title Only */}
        <div className="temple-sec-head recent-act-head-center">
          <h2 className="temple-sec-title">
            {isEn ? 'Recent Dharmic Activities & Sevas' : 'ఇటీవలి ధార్మిక కార్యక్రమాలు & సేవలు'}
          </h2>
        </div>

        {/* Continuous Auto-Scrolling Marquee Track */}
        <div
          className="recent-act-carousel-wrap"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => !activeVideo && setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => !activeVideo && setIsPaused(false)}
        >
          <div className={`recent-act-scroll-track ${isPaused ? 'is-paused' : ''}`}>
            {displayActivities.map((act, idx) => {
              const hasVideo = Boolean(act.videoUrl && String(act.videoUrl).trim());
              const previewVideo = hasVideo ? resolveVideoSource({ videoUrl: act.videoUrl }, false) : null;
              const thumbSrc = act.image || previewVideo?.thumbnailUrl || '';
              const titleText = isEn ? act.categoryEn : act.categoryTe || act.categoryEn;
              const descText = isEn
                ? (act.descriptionEn || '').trim()
                : (act.descriptionTe || act.descriptionEn || '').trim();
              const isVideoOnlyAction = hasVideo && (!act.targetPage || act.targetPage === 'home');

              return (
                <article key={`${act.id}-${idx}`} className="recent-act-card">
                  <span className="card-corner corner-tl" aria-hidden="true" />
                  <span className="card-corner corner-tr" aria-hidden="true" />
                  <span className="card-corner corner-bl" aria-hidden="true" />
                  <span className="card-corner corner-br" aria-hidden="true" />

                  <div
                    className="recent-act-media-wrap is-clickable"
                    style={{ position: 'relative' }}
                    onClick={() => handleCardAction(act, hasVideo)}
                  >
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={titleText}
                        className="recent-act-img"
                        loading="lazy"
                      />
                    ) : hasVideo && previewVideo?.kind === 'video' ? (
                      <video
                        src={previewVideo.src}
                        muted
                        playsInline
                        preload="metadata"
                        className="recent-act-img"
                      />
                    ) : null}

                    {hasVideo && (
                      <span
                        aria-label={isEn ? 'Play video' : 'వీడియో చూడండి'}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(7, 59, 42, 0.25)'
                        }}
                      >
                        <span
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            background: 'rgba(200, 155, 60, 0.94)',
                            color: '#073B2A',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.15rem',
                            boxShadow: '0 4px 14px rgba(0,0,0,0.35)'
                          }}
                        >
                          ▶
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="recent-act-body">
                    <h3
                      className="recent-act-title is-clickable"
                      onClick={() => handleCardAction(act, hasVideo)}
                    >
                      {titleText}
                    </h3>

                    {descText && (
                      <p
                        style={{
                          margin: '6px 0 12px',
                          fontSize: '0.86rem',
                          lineHeight: 1.45,
                          color: '#4F6354',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden'
                        }}
                      >
                        {descText}
                      </p>
                    )}

                    <div className="recent-act-actions">
                      <button
                        type="button"
                        className="btn primary recent-act-detail-btn-full"
                        onClick={() => handleCardAction(act, hasVideo)}
                      >
                        <span>
                          {isVideoOnlyAction
                            ? (isEn ? '▶ Watch Video' : '▶ వీడియో చూడండి')
                            : (isEn ? 'View Details' : 'పూర్తి వివరాలు')}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {activeVideo && (
        <div
          className="video-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
          onClick={() => {
            setActiveVideo(null);
            setIsPaused(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(7, 25, 18, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 820,
              background: '#0A2E21',
              border: '1px solid #C89B3C',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderBottom: '1px solid rgba(200, 155, 60, 0.25)',
                color: '#F5E7C1'
              }}
            >
              <strong style={{ fontSize: '1rem' }}>{activeVideo.title}</strong>
              <button
                type="button"
                aria-label="Close video"
                onClick={() => {
                  setActiveVideo(null);
                  setIsPaused(false);
                }}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFF',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: 8,
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ position: 'relative', paddingTop: '56.25%', background: '#000' }}>
              {activeVideo.videoSrc?.kind === 'youtube' ? (
                <iframe
                  src={activeVideo.videoSrc.embedUrl}
                  title={activeVideo.title}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={activeVideo.videoSrc?.src}
                  controls
                  autoPlay
                  playsInline
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
            </div>
          </div>
        </div>
      )}
      {activePreview && (
        <div
          className="video-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activePreview.title}
          onClick={() => {
            setActivePreview(null);
            setIsPaused(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(7, 25, 18, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 640,
              background: '#FFFDF8',
              border: '1.5px solid #C89B3C',
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(0,0,0,0.45)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                background: '#073B2A',
                color: '#F5E7C1'
              }}
            >
              <strong style={{ fontSize: '1rem' }}>{activePreview.title}</strong>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setActivePreview(null);
                  setIsPaused(false);
                }}
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#FFF',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: 8,
                  padding: '4px 10px',
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                ✕
              </button>
            </div>
            {activePreview.image && (
              <img
                src={activePreview.image}
                alt={activePreview.title}
                style={{ width: '100%', maxHeight: 400, objectFit: 'cover', display: 'block' }}
              />
            )}
            {activePreview.desc && (
              <div style={{ padding: '16px 20px', color: '#213529', lineHeight: 1.6 }}>
                {activePreview.desc}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
