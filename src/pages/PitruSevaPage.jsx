import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { PITRU_SERVICES } from '../data/pitruSevaData';
import { formatInr } from '../data/kamyamuPricing';
import {
  getServicePrice,
  isServiceOnRequest,
  syncServicePricesFromCloud
} from '../utils/servicePricing';
import { getPitruSevaServices } from '../utils/adminDataService';
import { useCloudCollection } from '../hooks/useCloudSyncedData';

export default function PitruSevaPage({ onNavigate, onBook }) {
  const { t, isEn } = useLanguage();
  const services = useCloudCollection(
    'srivari_pitru_seva',
    PITRU_SERVICES,
    getPitruSevaServices,
    'srivari-pitru-updated',
    { sortAlphabetically: true }
  );
  const [, setPriceTick] = useState(0);

  useEffect(() => {
    syncServicePricesFromCloud();
    const onPriceChange = () => setPriceTick((n) => n + 1);
    window.addEventListener('srivari-prices-updated', onPriceChange);
    return () => {
      window.removeEventListener('srivari-prices-updated', onPriceChange);
    };
  }, []);

  return (
    <div className="page-wrapper pitru-page">
      <div className="page-banner page-banner--parayanam page-banner--pos-40">
        <div className="wrap">
          <h1>{t('pitru.title')}</h1>
          <p className="page-banner-lead">{t('pitru.lead')}</p>
        </div>
      </div>

      <section className="page-section wrap">
        <div className="seva-cards-grid">
          {services.map((srv) => {
            const title = isEn ? srv.title : srv.titleTe;
            const subtitle = isEn ? srv.subtitle : srv.subtitleTe;
            const desc = isEn ? srv.desc : srv.descTe;
            const benefits = isEn ? srv.benefits : srv.benefitsTe;
            const action = isEn ? srv.action : srv.actionTe;
            const onRequest = isServiceOnRequest('pitruSeva', srv.id, srv);
            const price = onRequest ? 0 : getServicePrice('pitruSeva', srv.id, srv.price ?? 500);
            const priceLabel = onRequest
              ? isEn
                ? 'On Request'
                : 'అభ్యర్థన మేరకు'
              : formatInr(price);

            return (
              <article key={srv.id} className="temple-card seva-service-card">
                <div>
                  <div className="seva-card-badge">{subtitle}</div>
                  <h3 className="seva-card-title">{title}</h3>
                  <p className="seva-card-desc">{desc}</p>
                  <div className="seva-fruit-box">
                    <strong className="seva-fruit-label">{t('pitru.fruitLabel')} </strong>
                    <span className="seva-fruit-text">{benefits}</span>
                  </div>
                </div>

                <div className="seva-card-footer">
                  <div className="service-price-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '8px 12px', background: '#FFF8E9', border: '1px solid #DCCB9B', borderRadius: 8 }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#4F6354' }}>
                      {isEn ? 'Dakshina / Fee' : 'సేవా రుసుము'}
                    </span>
                    <strong style={{ fontSize: '1.08rem', color: '#073B2A' }}>{priceLabel}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn primary btn-full"
                    onClick={() =>
                      onBook({
                        serviceName: `${t('pitru.bookPrefix')} ${title}`,
                        pricingType: onRequest ? 'on_request' : 'fixed',
                        amount: price,
                        category: 'pitru-seva'
                      })
                    }
                  >
                    {onRequest ? action : `${action} (${priceLabel})`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="page-consult-strip">
          <h3 className="page-consult-title">{t('pitru.consultTitle')}</h3>
          <p className="page-consult-text">{t('pitru.consultText')}</p>
          <div className="page-consult-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                onBook({
                  serviceName: t('pitru.consultBook'),
                  pricingType: 'fixed',
                  amount: getServicePrice('pitruSeva', 'default', 500),
                  category: 'pitru-seva'
                })
              }
            >
              {t('pitru.consultCta')}
            </button>
            <a
              href={`https://wa.me/919014159790?text=${encodeURIComponent(t('pitru.waText'))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn ghost btn-on-dark"
            >
              {t('pitru.consultWa')}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
