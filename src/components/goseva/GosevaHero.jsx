import React from 'react';
import { getGosevaHeroFromCloud } from '../../utils/adminDataService';
import { useCloudDocument } from '../../hooks/useCloudSyncedData';

export const GOSEVA_HERO_STORAGE_KEY = 'srivari_goseva_hero';

export const DEFAULT_GOSEVA_HERO = {
  image: '/images/kamadhenu-bg.jpg',
  headingEn: 'Gouseva – Serve, Protect & Care for Gomatha',
  headingTe: 'గోసేవ – గోమాతను సేవించండి, రక్షించండి & పోషించండి',
  textEn:
    'Join us in protecting and serving Gomatha. Your contribution helps provide food, shelter, healthcare and care for cows.',
  textTe:
    'గోమాత రక్షణ మరియు సేవలో మాతో చేరండి. మీ సహాయం గోవులకు ఆహారం, ఆశ్రయం, వైద్యం మరియు సంరక్షణ అందించడానికి తోడ్పడుతుంది.'
};

export default function GosevaHero({ isEn }) {
  const hero = useCloudDocument(
    GOSEVA_HERO_STORAGE_KEY,
    DEFAULT_GOSEVA_HERO,
    getGosevaHeroFromCloud,
    'srivari-goseva-hero-updated'
  );

  const bgUrl = hero?.image || DEFAULT_GOSEVA_HERO.image;
  const heading = isEn
    ? (hero?.headingEn || DEFAULT_GOSEVA_HERO.headingEn)
    : (hero?.headingTe || hero?.headingEn || DEFAULT_GOSEVA_HERO.headingTe);
  const subtitle = isEn
    ? (hero?.textEn || DEFAULT_GOSEVA_HERO.textEn)
    : (hero?.textTe || hero?.textEn || DEFAULT_GOSEVA_HERO.textTe);

  return (
    <section
      className="goseva-hero-banner"
      aria-label="Gouseva Hero Section"
      style={{
        background: `linear-gradient(135deg, rgba(6, 42, 31, 0.84) 0%, rgba(10, 56, 40, 0.78) 50%, rgba(5, 32, 24, 0.9) 100%), url("${bgUrl}") center 35% / cover no-repeat`
      }}
    >
      <div className="goseva-hero-scrim" aria-hidden="true" />
      <div className="card-corner corner-tl" aria-hidden="true" />
      <div className="card-corner corner-tr" aria-hidden="true" />
      <div className="card-corner corner-bl" aria-hidden="true" />
      <div className="card-corner corner-br" aria-hidden="true" />

      <div className="goseva-container goseva-hero-inner">
        <h1 className="goseva-hero-heading">{heading}</h1>
        <p className="goseva-hero-text">{subtitle}</p>
      </div>
    </section>
  );
}
