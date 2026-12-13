import React from 'react';
import LotusDivider from '../LotusDivider';
import { GOSEVA_ACTIVITIES } from '../../data/gosevaData';
import { getGosevaActivities } from '../../utils/adminDataService';
import { useCloudCollection } from '../../hooks/useCloudSyncedData';
import { detectMediaKind } from '../../utils/mediaType';
import MediaDisplay from '../MediaDisplay';

export default function GoActivitiesSection({ isEn }) {
  const activitiesList = useCloudCollection(
    'srivari_goseva_activities',
    GOSEVA_ACTIVITIES,
    getGosevaActivities,
    'goseva-activities-updated'
  );
  return (
    <section
      id="goseva-activities"
      className="goseva-section goseva-activities-section"
      aria-labelledby="activities-heading"
    >
      <div className="goseva-container">
        <div className="goseva-section-header">
          <div className="goseva-sec-eyebrow">
            <span aria-hidden="true">✦</span>
            <span>{isEn ? 'DAILY GOSHALA CARE' : 'నిత్య గోశాల సేవలు'}</span>
            <span aria-hidden="true">✦</span>
          </div>
          <h2 id="activities-heading" className="goseva-sec-heading">
            {isEn ? 'Go Seva Activities' : 'గోసేవ కార్యక్రమాలు'}
          </h2>
          <LotusDivider />
          <p className="goseva-sec-sub">
            {isEn
              ? 'Every contribution directly supports daily nourishment, safe shelter, attentive veterinary treatment, and hygienic upkeep for Gomatha.'
              : 'ప్రతి సహాయం గోవులకు రోజువారీ పచ్చిగడ్డి, సురక్షిత ఆశ్రయం, వైద్య సంరక్షణ మరియు శుభ్రమైన గోశాల నిర్వహణకు తోడ్పడుతుంది.'}
          </p>
        </div>

        <div className="goseva-activity-cards-grid">
          {activitiesList.map((activity) => {
            const media = detectMediaKind(activity);
            const fitClass = activity.mediaFit === 'auto' ? 'is-auto' : activity.mediaFit === 'contain' ? 'is-contain' : '';
            return (
              <article
                key={activity.id}
                className={`temple-card goseva-activity-img-card ${media.kind === 'video' ? 'has-video' : ''} ${media.kind === 'none' ? 'no-media' : ''}`}
              >
                {media.kind !== 'none' && (
                  <div className={`goseva-activity-media ${media.kind === 'video' ? 'is-video' : ''} ${fitClass}`}>
                    <MediaDisplay
                      item={activity}
                      alt={isEn ? activity.titleEn : activity.titleTe}
                    />
                  </div>
                )}
                <div className="goseva-activity-content">
                  <h3>{isEn ? activity.titleEn : activity.titleTe}</h3>
                  <p>{isEn ? activity.descEn : activity.descTe}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

