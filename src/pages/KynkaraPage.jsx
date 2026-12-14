import React, { useState, useMemo, useEffect } from 'react';
import { KYNKARA_CATEGORIES } from '../data/kynkaraData';
import { useLanguage } from '../context/LanguageContext';
import { getKynkaraCategories } from '../utils/adminDataService';
import { KYNKARA_STORAGE_KEY } from '../components/admin/AdminKynkara';
import { resolveVideoSource } from '../utils/videoPlayer';
import { sortSevasAlphabetically } from '../utils/sortSevas';

export default function KynkaraPage() {
  const { isEn } = useLanguage();

  const readLocal = () => {
    try {
      const raw = localStorage.getItem(KYNKARA_STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : KYNKARA_CATEGORIES;
      return sortSevasAlphabetically(list);
    } catch (e) {
      return sortSevasAlphabetically(KYNKARA_CATEGORIES);
    }
  };

  const [categories, setCategories] = useState(readLocal);
  const [activeTab, setActiveTab] = useState('all');
  const [playingId, setPlayingId] = useState(null);

  useEffect(() => {
    const syncLocal = () => setCategories(readLocal());
    window.addEventListener('kynkara-updated', syncLocal);
    window.addEventListener('storage', syncLocal);

    getKynkaraCategories()
      .then((data) => {
        if (data && data.length > 0) {
          const sorted = sortSevasAlphabetically(data);
          setCategories(sorted);
          localStorage.setItem(KYNKARA_STORAGE_KEY, JSON.stringify(sorted));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('kynkara-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  const totalCount = useMemo(
    () => categories.reduce((sum, cat) => sum + (cat.items?.length || 0), 0),
    [categories]
  );

  const visibleCategories =
    activeTab === 'all'
      ? categories
      : categories.filter((cat) => cat.id === activeTab);

  return (
    <div className="page-wrapper remedies-page-wrapper kynkara-page">
      <section className="remedies-hero-header" aria-label="Kynkara Hero">
        <div className="remedies-hero-bg-overlay" aria-hidden="true" />
        <div className="remedies-hero-mandala-left" aria-hidden="true" />
        <div className="remedies-hero-mandala-right" aria-hidden="true" />

        <div className="remedies-hero-corner corner-tl" aria-hidden="true" />
        <div className="remedies-hero-corner corner-tr" aria-hidden="true" />
        <div className="remedies-hero-corner corner-bl" aria-hidden="true" />
        <div className="remedies-hero-corner corner-br" aria-hidden="true" />

        <div className="remedies-container remedies-hero-content">
          <h1 className="remedies-hero-title">
            {isEn ? 'Kynkara — Temple Prasadam & Kainkaryam' : 'కైంకర్య — ఆలయ ప్రసాదాలు & కైంకర్యం'}
          </h1>
          <p className="remedies-hero-desc">
            {isEn
              ? 'Traditional temple-style Naivedyam, Prasadam recipes, and sacred Kainkaryam video guides.'
              : 'ఆలయ సాంప్రదాయ నైవేద్యం, ప్రసాదాల తయారీ విధానాలు మరియు పవిత్ర కైంకర్య వీడియో మార్గదర్శకాలు.'}
          </p>
        </div>
      </section>

      <section className="remedies-intro-section" aria-label="Kynkara Video Categories">
        <div className="remedies-container">
          {/* Category Filter Tabs */}
          <div className="remedies-tabs-container">
            <div className="remedies-tabs-scroll" role="tablist" aria-label="Kynkara Categories">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`remedy-tab-pill ${activeTab === 'all' ? 'active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                <span>{isEn ? 'All Categories' : 'అన్ని వర్గాలు'}</span>
                <span className="tab-badge">({totalCount})</span>
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === cat.id}
                  className={`remedy-tab-pill ${activeTab === cat.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(cat.id)}
                >
                  <span>{isEn ? cat.titleEn : cat.titleTe}</span>
                  <span className="tab-badge">({cat.items.length})</span>
                </button>
              ))}
            </div>
          </div>

          {visibleCategories.map((cat) => (
            <div key={cat.id} style={{ marginBottom: '44px' }}>
              <div className="remedy-items-section-head" style={{ marginBottom: '20px' }}>
                <h2>{isEn ? cat.titleEn : cat.titleTe}</h2>
                <p>{isEn ? cat.descEn : cat.descTe}</p>
              </div>

              <div className="remedies-cards-grid" aria-live="polite">
                {cat.items.map((item) => {
                  const itemKey = item.youtubeId || item.videoUrl || `kyn-${item.no}`;
                  const isPlaying = playingId === itemKey;
                  const video = resolveVideoSource(item, true);
                  const preview = resolveVideoSource(item, false);
                  return (
                    <article key={itemKey} className="remedy-devotional-card">
                      <span className="card-corner corner-tl" aria-hidden="true" />
                      <span className="card-corner corner-tr" aria-hidden="true" />
                      <span className="card-corner corner-bl" aria-hidden="true" />
                      <span className="card-corner corner-br" aria-hidden="true" />

                      <div
                        className="remedy-card-image-wrap is-clickable"
                        style={{ background: '#000', position: 'relative' }}
                        onClick={() => !isPlaying && setPlayingId(itemKey)}
                      >
                        {isPlaying ? (
                          video.kind === 'youtube' ? (
                            <iframe
                              src={video.embedUrl}
                              title={item.title}
                              style={{ width: '100%', height: '100%', border: 0 }}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          ) : (
                            <video
                              src={video.src}
                              controls
                              autoPlay
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          )
                        ) : (
                          <>
                            {preview.thumbnailUrl ? (
                              <img
                                src={preview.thumbnailUrl}
                                alt={item.title}
                                className="remedy-card-img"
                                loading="lazy"
                              />
                            ) : (
                              <div className="remedy-card-img" style={{ background: '#073B2A', width: '100%', height: '100%' }} />
                            )}
                            <div className="remedy-img-gradient" aria-hidden="true" />
                            <span
                              style={{
                                position: 'absolute',
                                top: '50%',
                                left: '50%',
                                transform: 'translate(-50%, -50%)',
                                width: '54px',
                                height: '54px',
                                borderRadius: '50%',
                                background: 'rgba(201, 151, 45, 0.92)',
                                color: '#073B2A',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '20px',
                                fontWeight: 'bold',
                                boxShadow: '0 4px 14px rgba(0,0,0,0.4)'
                              }}
                              aria-hidden="true"
                            >
                              ▶
                            </span>
                            {item.duration && (
                              <span
                                style={{
                                  position: 'absolute',
                                  bottom: '10px',
                                  right: '10px',
                                  background: 'rgba(0,0,0,0.78)',
                                  color: '#fff',
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                  fontSize: '0.78rem',
                                  fontWeight: 600
                                }}
                              >
                                {item.duration}
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="remedy-card-content">
                        <div className="remedy-title-group">
                          <h3
                            className="remedy-card-heading is-clickable"
                            onClick={() => setPlayingId(itemKey)}
                          >
                            {item.title}
                          </h3>
                        </div>

                        <div className="remedy-card-divider" aria-hidden="true" />

                        <div className="remedy-card-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn primary remedy-view-action-btn"
                            onClick={() => setPlayingId(itemKey)}
                          >
                            <span>▶ {isEn ? 'Watch Video' : 'వీడియో చూడండి'}</span>
                          </button>
                          {preview.externalUrl && (
                            <a
                              href={preview.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn ghost"
                              style={{ fontSize: '0.85rem' }}
                            >
                              {preview.kind === 'youtube' ? 'YouTube ↗' : 'Open Video ↗'}
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
