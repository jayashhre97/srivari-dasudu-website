import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function HomeGosevaUpdates({ onNavigate, onBook }) {
  const { t } = useLanguage();
  const sectionRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setRevealed(true);
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="goseva-home-section-80vh goseva-parallax-section"
      aria-label="Kamadhenu Samrakshana & Cow Protection"
    >
      <div className="wrap goseva-80vh-wrap goseva-hanging-wrap">
        <div className={`goseva-hanging-rig ${revealed ? 'is-revealed' : ''}`}>
          {/* Two short vertical hanging cords attaching card to top */}
          <div className="goseva-hang-lines" aria-hidden="true">
            <span className="goseva-hang-line" />
            <span className="goseva-hang-line" />
          </div>

          <div className="goseva-compact-card goseva-vertical-card">
            <div className="goseva-eyebrow-badge">
              <span className="eyebrow-symbol">✦</span>
              <span>{t('home.goseva.eyebrow')}</span>
              <span className="eyebrow-symbol">✦</span>
            </div>

            <h2 className="goseva-compact-title">{t('home.goseva.title')}</h2>
            <div className="goseva-compact-telugu">{t('home.goseva.telugu')}</div>
            <p className="goseva-compact-desc">{t('home.goseva.desc')}</p>

            <div className="goseva-compact-actions goseva-vertical-actions">
              <button
                type="button"
                className="btn primary"
                onClick={() => onNavigate('godhanam')}
              >
                {t('home.goseva.contribute')}
              </button>
              <button
                type="button"
                className="btn ghost goseva-ghost-btn"
                onClick={() => onBook('Maha Go Dhanam Sankalpam')}
              >
                {t('home.goseva.sponsor')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
