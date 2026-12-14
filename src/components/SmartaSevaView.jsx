import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SMARTA_SEVA_HAVANALU, mergeDefaultSamuhikaHavanalu } from '../data/smartaSevaData';
import { sortSevasAlphabetically } from '../utils/sortSevas';
import { useLanguage } from '../context/LanguageContext';
import { getHavanamSlotInfo, syncHavanamSlotsFromCloud } from '../utils/havanamSlots';
import { formatHavanamDate, getUpcomingHavanamDates, syncHavanamDatesFromCloud } from '../utils/havanamDates';
import { getSmartaSevaHavanalu } from '../utils/adminDataService';
import LocationMapEmbed, { GOOGLE_MAPS_DIRECTIONS_URL } from './LocationMapEmbed';

const GOOGLE_MAPS_LOCATION_URL = GOOGLE_MAPS_DIRECTIONS_URL;
const VENUE_FULL_ADDRESS =
  'Srivari Dasudu Adyatmika Kuteer, Peetam Street, Opp Govt ZP High School, Majjivalasa Village, Bheemili Mandal, Visakhapatnam – 531162';

function readLocalHavanalu() {
  try {
    const raw = localStorage.getItem('srivari_smarta_seva');
    const list = raw ? mergeDefaultSamuhikaHavanalu(JSON.parse(raw)) : SMARTA_SEVA_HAVANALU;
    return sortSevasAlphabetically(list);
  } catch (e) {
    return sortSevasAlphabetically(SMARTA_SEVA_HAVANALU);
  }
}

function readAllSlotInfo(list = SMARTA_SEVA_HAVANALU) {
  const map = {};
  (list || []).forEach((item) => {
    map[item.id] = getHavanamSlotInfo(item.id, item.maxSlots);
  });
  return map;
}

function parseSamuhikaCost(costStr) {
  const raw = String(costStr || '').trim();
  if (/on\s*request/i.test(raw)) return 0;
  const num = Number(raw.replace(/[^\d.]/g, ''));
  return Number.isFinite(num) && num > 0 ? num : 1116;
}

export default function SmartaSevaView({ onNavigate, onBook }) {
  const { isEn } = useLanguage();
  const [havanaluList, setHavanaluList] = useState(readLocalHavanalu);
  const havanaluRef = useRef(havanaluList);
  havanaluRef.current = havanaluList;
  const [slotsById, setSlotsById] = useState(() => readAllSlotInfo(readLocalHavanalu()));
  const [, setDatesTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const [mapShared, setMapShared] = useState(false);

  useEffect(() => {
    const syncLocal = () => {
      const next = readLocalHavanalu();
      setHavanaluList(next);
      setSlotsById(readAllSlotInfo(next));
      setDatesTick((t) => t + 1);
    };
    window.addEventListener('samuhika-updated', syncLocal);
    window.addEventListener('srivari-havanam-dates-updated', syncLocal);
    window.addEventListener('storage', syncLocal);
    syncHavanamDatesFromCloud().then(() => setDatesTick((t) => t + 1));
    syncHavanamSlotsFromCloud().then(() => setSlotsById(readAllSlotInfo(havanaluRef.current)));

    getSmartaSevaHavanalu()
      .then((data) => {
        if (data && data.length > 0) {
          const merged = sortSevasAlphabetically(mergeDefaultSamuhikaHavanalu(data));
          setHavanaluList(merged);
          setSlotsById(readAllSlotInfo(merged));
          localStorage.setItem('srivari_smarta_seva', JSON.stringify(merged));
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener('samuhika-updated', syncLocal);
      window.removeEventListener('srivari-havanam-dates-updated', syncLocal);
      window.removeEventListener('storage', syncLocal);
    };
  }, []);

  const handleCopyAddress = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(VENUE_FULL_ADDRESS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShareMap = async () => {
    const shareText = `${VENUE_FULL_ADDRESS}\n${GOOGLE_MAPS_LOCATION_URL}`;
    if (navigator?.share) {
      try {
        await navigator.share({
          title: isEn
            ? 'Bilva Patra Trust – Samuhika Havanam Venue'
            : 'బిల్వ పత్ర ట్రస్ట్ – సామూహిక హవన వేదిక',
          text: VENUE_FULL_ADDRESS,
          url: GOOGLE_MAPS_LOCATION_URL
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText);
      setMapShared(true);
      setTimeout(() => setMapShared(false), 2500);
    }
  };

  const refreshSlots = useCallback(() => {
    setSlotsById(readAllSlotInfo(havanaluRef.current));
  }, []);

  useEffect(() => {
    refreshSlots();
    const onStorage = (e) => {
      if (e.key === 'srivari_havanam_slots_v1') refreshSlots();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refreshSlots);
    window.addEventListener('havanam-slots-updated', refreshSlots);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', refreshSlots);
      window.removeEventListener('havanam-slots-updated', refreshSlots);
    };
  }, [refreshSlots]);

  const openBooking = (item) => {
    const info = getHavanamSlotInfo(item.id, item.maxSlots);
    if (info.isFull) return;
    const isOnRequest = item.priceMode === 'on_request' || /on\s*request/i.test(String(item.cost || ''));
    const fee = isOnRequest ? 0 : parseSamuhikaCost(item.cost);
    onBook({
      serviceName: isEn ? item.nameEn : item.nameTe,
      pricingType: isOnRequest ? 'on_request' : 'samuhika',
      amount: fee,
      havanamId: item.id,
      category: 'samuhika',
      onBooked: refreshSlots
    });
  };

  return (
    <div className="page-wrapper smartam-page smarta-seva-page">
      <section className="smartam-hero-header" aria-label="Samuhika Havanalu Hero">
        <div className="smartam-hero-bg-overlay" aria-hidden="true" />
        <div className="smartam-hero-frame" aria-hidden="true" />

        <div className="wrap smartam-hero-content">
          <h1 className="smartam-hero-title">
            {isEn ? 'Samuhika Havanalu' : 'సామూహిక హవనాలు'}
          </h1>

          <div className="smartam-hero-subtitle">
            {isEn
              ? 'Sacred monthly Samuhika Havanalu performed on Chitta, Moola, Amavasya, Swathi, and Punarvasu Nakshatra with personal Gotra Sankalpam.'
              : 'చిత్తా, మూలా, అమావాస్య, స్వాతి మరియు పునర్వసు నక్షత్రాల నాడు భక్తుల గోత్ర నామ సంకల్పంతో నిర్వహించబడే పవిత్ర మాస సామూహిక హవనాలు.'}
          </div>
        </div>
      </section>

      <section className="wrap smartam-cards-section">
        <div className="temple-sec-head seva-sec-head">
          <div className="sec-head-content">
            <h2 className="temple-sec-title">
              {isEn
                ? 'Monthly Samuhika Havanalu & Homams'
                : 'ప్రతి నెల నిర్వహించబడే సామూహిక హవనాలు'}
            </h2>
          </div>
        </div>

        <div className="smartam-cards-grid">
          {havanaluList.map((item) => {
            const slots = slotsById[item.id] || getHavanamSlotInfo(item.id, item.maxSlots);
            const isFull = slots.isFull;
            const upcomingDates = getUpcomingHavanamDates(item.id);
            const hasScheduledDates = upcomingDates.length > 0;
            const isOnRequest = item.priceMode === 'on_request' || /on\s*request/i.test(String(item.cost || ''));
            const displayCost = isOnRequest
              ? isEn
                ? 'On Request'
                : 'అభ్యర్థన మేరకు'
              : item.cost || '₹1,116';

            return (
              <article className="temple-card smartam-card" key={item.id}>
                <div className="smartam-card-media">
                  <img
                    src={item.image}
                    alt={isEn ? item.nameEn : item.nameTe}
                    className="smartam-card-img"
                    style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
                    loading="lazy"
                  />
                </div>

                <div className="smartam-card-body">
                  <h3 className="smartam-card-title">
                    {isEn ? item.nameEn : item.nameTe}
                  </h3>
                  <div className="smartam-card-sub">
                    {isEn ? item.scheduleEn : item.scheduleTe}
                  </div>

                  <div className="smarta-card-price-row">
                    <div className="smarta-price-chip">
                      <span className="smarta-price-lbl">
                        {isEn ? 'Seva Contribution:' : 'సేవా రుసుము:'}
                      </span>
                      <span className="smarta-price-val">
                        {displayCost}
                      </span>
                    </div>
                    {!hasScheduledDates ? (
                      <span
                        className="smarta-slot-pill"
                        style={{
                          background: '#FFF8E9',
                          borderColor: '#C9972D',
                          color: '#7A540E'
                        }}
                      >
                        <span className="slot-dot" aria-hidden="true" style={{ background: '#C9972D' }} />
                        {isEn ? 'Dates Not Open Yet' : 'తేదీలు ఇంకా తెరవబడలేదు'}
                      </span>
                    ) : slots.remaining > 0 ? (
                      <span className={`smarta-slot-pill ${slots.booked > 0 ? 'is-filling' : ''}`}>
                        <span className="slot-dot" aria-hidden="true" />
                        {slots.booked > 0
                          ? isEn
                            ? `Slots are filling fast · ${slots.remaining} left`
                            : `స్లాట్లు వేగంగా భర్తీ అవుతున్నాయి · ${slots.remaining} మిగిలాయి`
                          : isEn
                            ? `${slots.remaining} slots left`
                            : `${slots.remaining} స్లాట్లు మిగిలాయి`}
                      </span>
                    ) : null}
                  </div>

                  <p className="smartam-card-desc">
                    {isEn ? item.descEn : item.descTe}
                  </p>

                  <div className="samuhika-card-note">
                    <span className="samuhika-note-label">{isEn ? 'Note: ' : 'గమనిక: '}</span>
                    <span className="samuhika-note-text">
                      {isEn
                        ? 'Devotees are kindly requested to visit Adhyatmika Kuteer and attend the session in person. Only two persons are permitted.'
                        : 'భక్తులు ఆధ్యాత్మిక కుటీరాన్ని సందర్శించి ప్రత్యక్షంగా పాల్గొనవలసిందిగా మనవి. ఇద్దరు వ్యక్తులకు మాత్రమే అనుమతి కలదు.'}
                    </span>
                  </div>

                  <div className="smartam-card-actions">
                    <button
                      type="button"
                      className="btn primary smartam-book-btn"
                      disabled={isFull || !hasScheduledDates}
                      onClick={() => openBooking(item)}
                      title={
                        !hasScheduledDates
                          ? isEn
                            ? 'Booking opens once the priest schedules upcoming dates'
                            : 'ఆచార్యులు తేదీలు ప్రకటించిన తర్వాత బుకింగ్ ప్రారంభమవుతుంది'
                          : undefined
                      }
                    >
                      {!hasScheduledDates
                        ? isEn
                          ? 'Dates Not Open Yet'
                          : 'తేదీలు ఇంకా తెరవబడలేదు'
                        : isFull
                          ? isEn
                            ? 'No Slots Available'
                            : 'స్లాట్లు లేవు'
                          : isEn
                            ? 'Book Havanam'
                            : 'హవనం బుక్ చేయండి'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Sacred Havanam Venue & Location Section */}
      <section className="wrap samuhika-venue-section" aria-label="Havanam Venue Location">
        <div className="samuhika-venue-head">
          <div className="temple-eyebrow">
            <span className="eyebrow-symbol">✦</span>
            <span>{isEn ? 'Havanam Venue & Directions' : 'హవన వేదిక & లొకేషన్'}</span>
            <span className="eyebrow-symbol">✦</span>
          </div>
          <h2 className="samuhika-venue-title">
            {isEn ? 'Sacred Venue & Navigation' : 'పవిత్ర హవన వేదిక & మార్గదర్శనం'}
          </h2>
          <p className="samuhika-venue-lead">
            {isEn
              ? 'Devotees attending the sacred Samuhika Havanam in person are welcomed to attend at our serene venue in Visakhapatnam. Easily locate and navigate via Google Maps.'
              : 'సామూహిక హవనాలలో ప్రత్యక్షంగా పాల్గొనే భక్తులు విశాఖపట్నంలోని మా పవిత్ర వేదిక వద్దకు విచ్చేయవచ్చు. Google Maps ద్వారా సులభంగా చేరుకోండి.'}
          </p>
        </div>

        <div className="samuhika-venue-card">
          <div className="samuhika-venue-info">
            <div className="samuhika-venue-badge">
              <span className="venue-pin-icon" aria-hidden="true">📍</span>
              <span>{isEn ? 'In-Person Havanam Venue' : 'ప్రత్యక్ష హవన వేదిక'}</span>
            </div>

            <h3 className="samuhika-venue-name">
              {isEn ? 'Srivari Dasudu Adyatmika Kuteer' : 'శ్రీ వారి దాసుడు ఆధ్యాత్మిక కుటీరం'}
            </h3>
            <div className="samuhika-venue-subname">
              {isEn
                ? 'Majjivalasa Village, Bheemili Mandal'
                : 'మజ్జివలస గ్రామం, భీమిలి మండలం'}
            </div>

            <div className="samuhika-address-box">
              <div className="samuhika-address-icon" aria-hidden="true">🏛️</div>
              <div className="samuhika-address-text">
                <span className="samuhika-address-label">
                  {isEn ? 'Full Venue Address:' : 'పూర్తి చిరునామా వివరాలు:'}
                </span>
                <p className="addr-strong">Srivari Dasudu Adyatmika Kuteer,</p>
                <p>Peetam Street, Opp Govt ZP High School,</p>
                <p>Majjivalasa Village, Bheemili Mandal,</p>
                <p>Visakhapatnam – 531162</p>
              </div>
            </div>

            <div className="samuhika-venue-highlights">
              <div className="samuhika-highlight-item">
                <span className="highlight-icon" aria-hidden="true">👥</span>
                <div className="highlight-text">
                  <strong>{isEn ? 'In-Person Attendance' : 'ప్రత్యక్ష హాజరు'}</strong>
                  <span>
                    {isEn
                      ? 'Maximum 2 persons permitted per booked slot'
                      : 'ఒక బుకింగ్‌కు గరిష్టంగా ఇద్దరు వ్యక్తులకు మాత్రమే అనుమతి'}
                  </span>
                </div>
              </div>

              <div className="samuhika-highlight-item">
                <span className="highlight-icon" aria-hidden="true">⏱️</span>
                <div className="highlight-text">
                  <strong>{isEn ? 'Punctual Arrival' : 'సమయపాలన'}</strong>
                  <span>
                    {isEn
                      ? 'Kindly reach the venue 15 minutes prior to Sankalpam'
                      : 'సంకల్ప సమయానికి 15 నిమిషాల ముందుగా వేదికకు చేరుకోగలరు'}
                  </span>
                </div>
              </div>

              <div className="samuhika-highlight-item">
                <span className="highlight-icon" aria-hidden="true">🚗</span>
                <div className="highlight-text">
                  <strong>{isEn ? 'Easy Accessibility' : 'సులభ ప్రవేశం'}</strong>
                  <span>
                    {isEn
                      ? 'Convenient road connectivity & devotee parking in Majjivalasa, Bheemili'
                      : 'మజ్జివలస, భీమిలి వద్ద సులభమైన ప్రయాణ మార్గం మరియు భక్తుల పార్కింగ్'}
                  </span>
                </div>
              </div>
            </div>

            <div className="samuhika-venue-actions">
              <a
                href={GOOGLE_MAPS_LOCATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn primary samuhika-maps-btn"
              >
                <span>📍</span>
                <span>{isEn ? 'Open in Google Maps ↗' : 'Google Maps లో తెరవండి ↗'}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyAddress}
                className={`btn secondary samuhika-copy-btn ${copied ? 'is-copied' : ''}`}
              >
                <span>{copied ? '✓' : '📋'}</span>
                <span>
                  {copied
                    ? isEn
                      ? 'Address Copied!'
                      : 'చిరునామా కాపీ అయింది!'
                    : isEn
                      ? 'Copy Full Address'
                      : 'చిరునామా కాపీ చేయండి'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleShareMap}
                className={`btn secondary samuhika-copy-btn samuhika-share-btn ${mapShared ? 'is-copied' : ''}`}
              >
                <span>{mapShared ? '✓' : '🔗'}</span>
                <span>
                  {mapShared
                    ? isEn
                      ? 'Map Link Copied!'
                      : 'మ్యాప్ లింక్ కాపీ అయింది!'
                    : isEn
                      ? 'Share Map Address'
                      : 'మ్యాప్ చిరునామా షేర్ చేయండి'}
                </span>
              </button>
            </div>
          </div>

          <div className="samuhika-venue-map-wrap">
            <div className="samuhika-map-frame-container">
              <LocationMapEmbed title="Samuhika Havanalu Venue Map" />
            </div>
            <div className="samuhika-map-overlay-bar">
              <div className="map-overlay-text">
                <span className="map-overlay-pin">📍</span>
                <span className="map-overlay-title">Srivari Dasudu Adyatmika Kuteer · Majjivalasa, Vizag</span>
              </div>
              <a
                href={GOOGLE_MAPS_LOCATION_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="map-overlay-link"
              >
                {isEn ? 'Directions ↗' : 'దారి చూడండి ↗'}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap smartam-bottom-cta">
        <div className="smartam-cta-box">
          <h3 className="smartam-cta-heading">
            {isEn
              ? 'Participate in Monthly Samuhika Havanalu with Your Family Sankalpam'
              : 'మీ కుటుంబ గోత్ర నామ సంకల్పంతో మాస సామూహిక హవనాలలో పాల్గొనండి'}
          </h3>
          <p className="smartam-cta-desc">
            {isEn
              ? 'Each monthly havanam has limited seats only. Advance booking is advised as slots are filling fast.'
              : 'ప్రతి మాస హవనానికి పరిమిత సీట్లు మాత్రమే. స్లాట్లు వేగంగా భర్తీ అవుతున్నందున ముందస్తు నమోదు చేసుకోగలరు.'}
          </p>

          <div className="smartam-cta-buttons">
            <button
              type="button"
              className="btn ghost smartam-ghost-btn"
              onClick={() => onNavigate('contact')}
            >
              {isEn ? 'Contact Help Desk' : 'హెల్ప్ డెస్క్ సంప్రదించండి'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
