import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { KAMYAMU_HOMAMS } from '../data/kamyamuData';
import { SMARTAM_FUNCTIONS } from '../data/smartamData';
import { resolveHomamPrices, formatInr } from '../data/kamyamuPricing';
import {
  getServicePrice,
  isServiceOnRequest,
  syncServicePricesFromCloud
} from '../utils/servicePricing';
import { getKamyamuHomams, getSmartamFunctions } from '../utils/adminDataService';
import { useCloudCollection } from '../hooks/useCloudSyncedData';

const MONTHLY_EVENTS = [
  {
    id: 1,
    category: 'kamyamu',
    serviceId: 'sudarshana-homam',
    dateEn: 'Ekadashi · Nov 20, 2026',
    dateTe: 'ఏకాదశి · నవం 20, 2026',
    badgeEn: 'Upcoming Auspicious Day',
    badgeTe: 'రాబోయే శుభ దినం',
    titleEn: 'Maha Sudarshana & Narasimha Homam',
    titleTe: 'మహా సుదర్శన & నరసింహ హోమం',
    image: '/images/cards/event-05-sudarshana.jpg',
    descEn:
      'Supreme Vaishnava fire offering invoking Lord Sudarshana and Lord Narasimha to shield the family against evil eyes, legal distress, and acute hurdles.',
    descTe:
      'కుటుంబాన్ని దృష్టి దోషం, చట్టపరమైన ఇబ్బందులు మరియు తీవ్ర అడ్డంకుల నుంచి రక్షించేందుకు సుదర్శన మరియు నరసింహ స్వామి అనుగ్రహం కోసం వైష్ణవ హోమం.',
    locationEn: 'Sri Mudupula Venkanna Mandapam & Live Sankalpam Stream',
    locationTe: 'శ్రీ ముడుపుల వెంకన్న మండపం & ప్రత్యక్ష సంకల్ప ప్రసారం',
    duration: '3.5 hrs',
    bookName: 'Maha Sudarshana Homam'
  },
  {
    id: 2,
    category: 'smartam',
    serviceId: 'satyanarayana-swami-vratam',
    dateEn: 'Purnima · Nov 24, 2026',
    dateTe: 'పూర్ణిమ · నవం 24, 2026',
    badgeEn: 'Full Moon Consecration',
    badgeTe: 'పూర్ణిమ కార్యక్రమం',
    titleEn: 'Sri Satyanarayana Swamy Maha Vratam',
    titleTe: 'శ్రీ సత్యనారాయణ స్వామి మహా వ్రతం',
    image: '/images/cards/satyanarayanaswami_vratham.jpg',
    descEn:
      'Sacred katha parayanam of five divine chapters invoking Sri Satyanarayana Swamy for domestic happiness, progeny blessings, and business success.',
    descTe:
      'గృహ సుఖం, సంతాన ఆశీస్సులు మరియు వ్యాపార విజయం కోసం శ్రీ సత్యనారాయణ స్వామి ఐదు అధ్యాయాల కథా పారాయణం.',
    locationEn: 'Temple Mandapam & Remote Devotee Sankalpam',
    locationTe: 'ఆలయ మండపం & దూరస్థ భక్త సంకల్పం',
    duration: '2.5 hrs',
    bookName: 'Satyanarayana Swamy Vratam'
  },
  {
    id: 3,
    category: 'kamyamu',
    serviceId: 'rudra-abhishekam',
    dateEn: 'Pradosham · Dec 08, 2026',
    dateTe: 'ప్రదోషం · డిసెం 08, 2026',
    badgeEn: 'Evening Sacred Tithi',
    badgeTe: 'సాయంత్ర పవిత్ర తిథి',
    titleEn: 'Sri Rudra Abhishekam with Chamakam',
    titleTe: 'శ్రీ రుద్రాభిషేకం చమకంతో',
    image: '/images/cards/rudra_abishekam.jpg',
    fit: 'contain',
    descEn:
      'Sacred eleven-dravya abhishekam with pristine Vedic recitations to pacify Saturn & Rahu-Ketu doshas, granting radiant health and longevity.',
    descTe:
      'శని, రాహు-కేతు దోష శాంతి కోసం పదకొండు ద్రవ్యాలతో రుద్రాభిషేకం — ఆరోగ్యం మరియు ఆయురారోగ్యం కోసం.',
    locationEn: 'Sri Mudupula Venkanna Mandir & Live Telecast',
    locationTe: 'శ్రీ ముడుపుల వెంకన్న మందిరం & ప్రత్యక్ష ప్రసారం',
    duration: '2.0 hrs',
    bookName: 'Rudra Abhishekam'
  }
];

export default function HomeMonthlyEvents({ onNavigate, onBook }) {
  const { t, isEn } = useLanguage();
  const kamyamuList = useCloudCollection(
    'srivari_kamyamu',
    KAMYAMU_HOMAMS,
    getKamyamuHomams,
    'srivari-kamyamu-updated'
  );
  const smartamList = useCloudCollection(
    'srivari_smartam',
    SMARTAM_FUNCTIONS,
    getSmartamFunctions,
    'srivari-smartam-updated'
  );
  const [, setPriceTick] = useState(0);

  useEffect(() => {
    syncServicePricesFromCloud();
    const onPriceChange = () => setPriceTick((n) => n + 1);
    window.addEventListener('srivari-prices-updated', onPriceChange);
    return () => window.removeEventListener('srivari-prices-updated', onPriceChange);
  }, []);

  return (
    <section className="temple-section events-section" aria-label={t('home.events.title')}>
      <div className="wrap">
        <div className="temple-sec-head">
          <div className="sec-head-content">
            <h2 className="temple-sec-title">{t('home.events.title')}</h2>

            <div className="temple-lotus-divider" aria-hidden="true">
              <span className="divider-line" />
              <svg width="28" height="18" viewBox="0 0 28 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 2C12 6 8 8 5 9C9 11 11 13 14 17C17 13 19 11 23 9C20 8 16 6 14 2Z" fill="#C9972D" />
                <circle cx="14" cy="9.5" r="1.5" fill="#FFF8E9" />
              </svg>
              <span className="divider-line" />
            </div>

            <p className="temple-sec-subtitle">{t('home.events.subtitle')}</p>
          </div>

          <button type="button" className="view-all-gold-btn" onClick={() => onNavigate('events')}>
            <span>{t('home.events.viewAll')}</span>
          </button>
        </div>

        <div className="rituals-devotional-grid">
          {MONTHLY_EVENTS.map((event) => {
            const isKamyamu = event.category === 'kamyamu';
            const matchedKamyamu = isKamyamu
              ? kamyamuList.find((k) => k.id === event.serviceId)
              : null;
            const matchedSmartam = !isKamyamu
              ? smartamList.find((s) => s.id === event.serviceId)
              : null;

            const kamyamuPrices = isKamyamu
              ? resolveHomamPrices(matchedKamyamu || { id: event.serviceId })
              : null;

            const smartamOnRequest = !isKamyamu
              ? isServiceOnRequest('smartam', event.serviceId, matchedSmartam)
              : false;
            const smartamPrice = !isKamyamu && !smartamOnRequest
              ? getServicePrice('smartam', event.serviceId, matchedSmartam?.price ?? 1500)
              : 0;

            const handleBookClick = () => {
              if (isKamyamu) {
                const labelName = matchedKamyamu
                  ? (isEn
                      ? `${matchedKamyamu.no}. ${matchedKamyamu.name} (Kamyamu)`
                      : `${matchedKamyamu.no}. ${matchedKamyamu.teluguName} (కామ్యము)`)
                  : (isEn ? `${event.titleEn} (Kamyamu)` : `${event.titleTe} (కామ్యము)`);
                onBook({
                  serviceName: labelName,
                  pricingType: 'kamyamu',
                  category: 'kamyamu',
                  kamyamuPricing: {
                    isOnRequest: kamyamuPrices.isOnRequest,
                    without: kamyamuPrices.withoutPrice,
                    with: kamyamuPrices.withPrice
                  }
                });
              } else {
                const labelName = matchedSmartam
                  ? (isEn ? `${matchedSmartam.name} (Smartam)` : `${matchedSmartam.teluguName} (స్మార్తం)`)
                  : (isEn ? `${event.titleEn} (Smartam)` : `${event.titleTe} (స్మార్తం)`);
                onBook({
                  serviceName: labelName,
                  pricingType: smartamOnRequest ? 'on_request' : 'fixed',
                  amount: smartamPrice,
                  category: 'smartam'
                });
              }
            };

            return (
              <article className="temple-card ritual-card" key={event.id}>
                <div className="card-corner corner-tl" />
                <div className="card-corner corner-tr" />
                <div className="card-corner corner-bl" />
                <div className="card-corner corner-br" />

                <div className="ritual-media-wrap">
                  <img
                    src={event.image}
                    alt={isEn ? event.titleEn : event.titleTe}
                    className="ritual-photo"
                    style={event.fit === 'contain' ? { objectFit: 'contain', backgroundColor: '#FFF8E9' } : undefined}
                    loading="lazy"
                  />
                </div>

                <div className="ritual-body">
                  <h3 className="ritual-title">{isEn ? event.titleEn : event.titleTe}</h3>
                  <p className="ritual-desc">{isEn ? event.descEn : event.descTe}</p>

                  <div className="ritual-meta-box">
                    <div className="meta-row">
                      <span className="meta-lbl">{t('home.events.venue')}</span>
                      <span className="meta-val">{isEn ? event.locationEn : event.locationTe}</span>
                    </div>
                    <div className="meta-row">
                      <span className="meta-lbl">{t('home.events.duration')}</span>
                      <span className="meta-val">{event.duration}</span>
                    </div>
                  </div>

                  {isKamyamu ? (
                    <div className="kamyamu-price-box kamyamu-price-box--simple" style={{ marginBottom: 12 }}>
                      {kamyamuPrices.isOnRequest ? (
                        <>
                          <span className="meta-lbl">{t('kamyamu.dakshina')}</span>
                          <strong className="kamyamu-price-single">
                            {isEn ? 'On Request' : 'అభ్యర్థన మేరకు'}
                          </strong>
                        </>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <span className="meta-lbl">{isEn ? 'Without Samagri:' : 'సామగ్రి లేకుండా:'}</span>
                            <strong className="kamyamu-price-single">{formatInr(kamyamuPrices.withoutPrice)}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <span className="meta-lbl">{isEn ? 'With Samagri:' : 'సామగ్రితో:'}</span>
                            <strong style={{ color: '#073B2A', fontSize: '0.96rem' }}>{formatInr(kamyamuPrices.withPrice)}</strong>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      className="service-price-row"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 12px',
                        marginBottom: 12,
                        background: '#FFF8E9',
                        border: '1px solid #DCCB9B',
                        borderRadius: 8
                      }}
                    >
                      <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#4F6354' }}>
                        {isEn ? 'Booking Fee' : 'బుకింగ్ రుసుము'}
                      </span>
                      <strong style={{ fontSize: '1.08rem', color: '#073B2A' }}>
                        {smartamOnRequest ? (isEn ? 'On Request' : 'అభ్యర్థన మేరకు') : formatInr(smartamPrice)}
                      </strong>
                    </div>
                  )}

                  <div className="card-action-bar">
                    <button
                      type="button"
                      className="btn primary ritual-btn"
                      onClick={handleBookClick}
                    >
                      {t('home.events.book')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
