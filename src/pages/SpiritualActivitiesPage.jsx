import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getSpiritualActivities } from '../utils/adminDataService';
import {
  SPIRITUAL_ACTIVITIES_STORAGE_KEY
} from '../components/admin/AdminSpiritualActivities';
import { resolveVideoSource } from '../utils/videoPlayer';

export default function SpiritualActivitiesPage() {
  const { isEn } = useLanguage();

  const readLocal = () => {
    try {
      const raw = localStorage.getItem(SPIRITUAL_ACTIVITIES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  };

  const [activities, setActivities] = useState(readLocal);

  useEffect(() => {
    const syncLocal = () => setActivities(readLocal());
    window.addEventListener('spiritual-activities-updated', syncLocal);
    window.addEventListener('storage', syncLocal);

    getSpiritualActivities()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const clean = data.filter(Boolean);
          setActivities(clean);
          localStorage.setItem(SPIRITUAL_ACTIVITIES_STORAGE_KEY, JSON.stringify(clean));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('spiritual-activities-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  return (
    <div className="page-wrapper smartam-page spiritual-activities-page">
      <section className="smartam-hero-header" aria-label="Spiritual Activities Hero">
        <div className="smartam-hero-bg-overlay" aria-hidden="true" />
        <div className="smartam-hero-frame" aria-hidden="true" />

        <div className="wrap smartam-hero-content">
          <h1 className="smartam-hero-title">
            {isEn ? 'Spiritual Activities' : 'ఆధ్యాత్మిక కార్యక్రమాలు'}
          </h1>
          <div className="smartam-hero-subtitle">
            {isEn
              ? 'Sacred events, devotional moments, videos, and dharmic updates from Srivari Dasudu Adyatmika Kuteer.'
              : 'శ్రీవారి దాసుడు ఆధ్యాత్మిక కుటీరం నుండి పవిత్ర సేవలు, వీడియోలు మరియు ధార్మిక విశేషాలు.'}
          </div>
        </div>
      </section>

      <section className="wrap smartam-cards-section">
        {activities.length === 0 ? (
          <div className="temple-card kamyamu-empty-state" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <h3 className="kamyamu-empty-title">
              {isEn ? 'No Spiritual Activities Yet' : 'ఇంకా ఆధ్యాత్మిక కార్యక్రమాలు జోడించబడలేదు'}
            </h3>
            <p className="kamyamu-empty-text">
              {isEn
                ? 'Photos, videos, and updates added by the administrator will appear here.'
                : 'అడ్మిన్ ప్యానెల్ ద్వారా జోడించబడిన చిత్రాలు, వీడియోలు మరియు వివరాలు ఇక్కడ కనిపిస్తాయి.'}
            </p>
          </div>
        ) : (
          <div className="smartam-cards-grid">
            {activities.map((item) => {
              const title = isEn ? item.titleEn : item.titleTe || item.titleEn;
              const desc = isEn ? item.descriptionEn : item.descriptionTe || item.descriptionEn;
              const videoSrc = item.mediaType === 'video'
                ? resolveVideoSource({ mediaUrl: item.mediaUrl })
                : null;

              return (
                <article className="temple-card smartam-card" key={item.id}>
                  {item.mediaType === 'image' && item.mediaUrl && (
                    <div className="smartam-card-media">
                      <img
                        src={item.mediaUrl}
                        alt={title}
                        className="smartam-card-img"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {item.mediaType === 'video' && item.mediaUrl && (
                    <div className="smartam-card-media" style={{ background: '#000' }}>
                      {videoSrc && videoSrc.kind === 'youtube' ? (
                        <iframe
                          src={videoSrc.embedUrl}
                          title={title}
                          style={{ width: '100%', height: '100%', minHeight: '220px', border: 0 }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={item.mediaUrl}
                          controls
                          style={{ width: '100%', height: '100%', maxHeight: '260px', objectFit: 'cover' }}
                        />
                      )}
                    </div>
                  )}

                  <div className="smartam-card-body">
                    {item.tag && <div className="smartam-card-sub">{item.tag}</div>}
                    <h3 className="smartam-card-title">{title}</h3>
                    {desc && <p className="smartam-card-desc">{desc}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

