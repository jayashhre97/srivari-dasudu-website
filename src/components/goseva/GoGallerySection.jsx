import React, { useState, useEffect } from 'react';
import LotusDivider from '../LotusDivider';
import { GOSEVA_GALLERY } from '../../data/gosevaData';
import { useEscapeKey } from './gosevaHelpers';
import { getGosevaGallery } from '../../utils/adminDataService';
import { GOSEVA_GALLERY_STORAGE_KEY } from '../admin/AdminGoseva';
import { detectMediaKind } from '../../utils/mediaType';
import MediaDisplay from '../MediaDisplay';

const GALLERY_FILTERS = [
  { id: 'All', labelEn: 'All Moments', labelTe: 'అన్నీ' },
  { id: 'Videos', labelEn: 'Videos', labelTe: 'వీడియోలు' },
  { id: 'Feeding', labelEn: 'Cow Feeding', labelTe: 'ఆహార సేవ' },
  { id: 'Pooja', labelEn: 'Monthly Go Pooja', labelTe: 'నెలవారీ గోపూజ' },
  { id: 'Healthcare', labelEn: 'Cow Healthcare', labelTe: 'వైద్య సేవ' },
  { id: 'Volunteers & Events', labelEn: 'Volunteers & Events', labelTe: 'సేవకులు & కార్యక్రమాలు' }
];

export default function GoGallerySection({ isEn }) {
  const readLocal = () => {
    try {
      const raw = localStorage.getItem(GOSEVA_GALLERY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : GOSEVA_GALLERY;
    } catch (e) {
      return GOSEVA_GALLERY;
    }
  };

  const [galleryItems, setGalleryItems] = useState(readLocal);
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxItem, setLightboxItem] = useState(null);

  useEffect(() => {
    const syncLocal = () => setGalleryItems(readLocal());
    window.addEventListener('goseva-gallery-updated', syncLocal);
    window.addEventListener('storage', syncLocal);

    getGosevaGallery()
      .then((data) => {
        if (data && data.length > 0) {
          setGalleryItems(data);
          localStorage.setItem(GOSEVA_GALLERY_STORAGE_KEY, JSON.stringify(data));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('goseva-gallery-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  useEscapeKey(Boolean(lightboxItem), () => setLightboxItem(null));

  const visibleItems =
    activeCategory === 'All'
      ? galleryItems
      : activeCategory === 'Videos'
        ? galleryItems.filter((item) => detectMediaKind(item).kind === 'video')
        : galleryItems.filter((item) => item.category === activeCategory);

  return (
    <section
      id="goseva-gallery"
      className="goseva-section goseva-gallery-section"
      aria-labelledby="gallery-heading"
    >
      <div className="goseva-container">
        <div className="goseva-section-header">
          <div className="goseva-sec-eyebrow">
            <span aria-hidden="true">✦</span>
            <span>{isEn ? 'MOMENTS OF DEVOTION' : 'గోసేవ దృశ్యాలు'}</span>
            <span aria-hidden="true">✦</span>
          </div>
          <h2 id="gallery-heading" className="goseva-sec-heading">
            {isEn ? 'Photo & Video Gallery' : 'ఫోటో & వీడియో గ్యాలరీ'}
          </h2>
          <LotusDivider />
          <p className="goseva-sec-sub">
            {isEn
              ? 'Glimpses of daily cow feeding, Monthly Go Pooja, cow healthcare, dedicated volunteers, and sacred community Go Seva events.'
              : 'నిత్య గోఆహార సేవ, నెలవారీ గోపూజ, వైద్య సంరక్షణ, స్వచ్ఛంద సేవకులు మరియు గోసేవ కార్యక్రమాల చిత్రమాలిక & వీడియోలు.'}
          </p>
        </div>

        <div className="goseva-gallery-filters" role="tablist" aria-label="Filter gallery media">
          {GALLERY_FILTERS.map((filter) => {
            const active = activeCategory === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`goseva-filter-pill ${active ? 'active' : ''}`}
                onClick={() => setActiveCategory(filter.id)}
              >
                {isEn ? filter.labelEn : filter.labelTe}
              </button>
            );
          })}
        </div>

        <div className="goseva-gallery-grid">
          {visibleItems.map((item) => {
            const media = detectMediaKind(item);
            const title = isEn ? item.titleEn : item.titleTe || item.titleEn;
            const caption = isEn ? item.captionEn : item.captionTe || item.captionEn;
            const fitClass = item.mediaFit === 'auto' ? 'is-auto' : item.mediaFit === 'contain' ? 'is-contain' : '';

            return (
              <figure
                key={item.id}
                className={`goseva-gallery-item ${media.kind === 'video' ? 'has-video' : ''} ${media.kind === 'none' ? 'no-media' : ''}`}
              >
                {media.kind === 'image' && (
                  <button
                    type="button"
                    className={`goseva-gallery-trigger ${fitClass}`}
                    onClick={() => setLightboxItem(item)}
                    aria-label={`View larger image: ${title}`}
                  >
                    <MediaDisplay item={item} alt={title} />
                  </button>
                )}

                {media.kind === 'video' && (
                  <div className={`goseva-gallery-trigger is-video ${fitClass}`}>
                    <MediaDisplay item={item} alt={title} />
                  </div>
                )}

                <figcaption className="goseva-gallery-body">
                  <div className="goseva-gallery-body-head">
                    <strong>{title}</strong>
                    {media.kind !== 'none' && (
                      <button
                        type="button"
                        className="goseva-gallery-expand-btn"
                        onClick={() => setLightboxItem(item)}
                        title={isEn ? 'View full size' : 'పూర్తిగా చూడండి'}
                      >
                        ⤢
                      </button>
                    )}
                  </div>
                  {caption && <p>{caption}</p>}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>

      {lightboxItem && (
        <div
          className="goseva-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? lightboxItem.titleEn : lightboxItem.titleTe}
          onClick={() => setLightboxItem(null)}
        >
          <div className="goseva-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="goseva-modal-close"
              onClick={() => setLightboxItem(null)}
              aria-label="Close media preview"
            >
              ✕
            </button>
            {detectMediaKind(lightboxItem).kind === 'video' ? (
              <div className="goseva-lightbox-video-wrap">
                <MediaDisplay
                  item={lightboxItem}
                  alt={isEn ? lightboxItem.titleEn : lightboxItem.titleTe}
                  fit="contain"
                  autoPlay={true}
                  showVideoOverlay={false}
                />
              </div>
            ) : (
              <img
                src={detectMediaKind(lightboxItem).url || lightboxItem.image}
                alt={isEn ? lightboxItem.titleEn : lightboxItem.titleTe}
                className="goseva-lightbox-img"
              />
            )}
            <div className="goseva-lightbox-caption">
              <h3>{isEn ? lightboxItem.titleEn : lightboxItem.titleTe}</h3>
              <p>{isEn ? lightboxItem.captionEn : lightboxItem.captionTe}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
