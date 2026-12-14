import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { KAMYAMU_PAYMENT, buildUpiPayLink, formatInr } from '../data/kamyamuPricing';
import {
  getServicePrice,
  isServiceOnRequest,
  syncServicePricesFromCloud
} from '../utils/servicePricing';
import { PhonePeQrCard, PaymentScreenshotProofBox } from '../components/PaymentQrProofBox';
import { recordPaymentSubmission } from '../utils/paymentService';
import { MUHURTHAM_CEREMONIES } from '../data/muhurthamData';
import { getMuhurthams } from '../utils/adminDataService';
import { useCloudCollection } from '../hooks/useCloudSyncedData';

const WHATSAPP_BASE = 'https://wa.me/919014159790?text=';

const INITIAL_FORM = {
  ceremonyType: '',
  selectionMode: 'priest',
  preferredDate1: '',
  preferredDate2: '',
  fullName: '',
  phone: '',
  location: '',
  gotram: '',
  nakshatram: '',
  sankalpam: ''
};

export default function MuhurthamPage() {
  const { isEn } = useLanguage();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState('');
  const [submittedOnRequest, setSubmittedOnRequest] = useState(false);
  const [formStep, setFormStep] = useState('details'); // 'details' | 'payment'
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentDoneChecked, setPaymentDoneChecked] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [payingRazorpay, setPayingRazorpay] = useState(false);
  const [razorpayError, setRazorpayError] = useState('');
  const [, setPriceTick] = useState(0);
  const rawCeremoniesList = useCloudCollection(
    'srivari_muhurthams',
    MUHURTHAM_CEREMONIES,
    getMuhurthams,
    'srivari-muhurtham-updated',
    { sortAlphabetically: true }
  );

  const ceremoniesList = useMemo(() => {
    const othersDefault = MUHURTHAM_CEREMONIES.find((c) => c.id === 'others');
    const withoutOthers = (rawCeremoniesList || []).filter((c) => c.id !== 'others' && !c.isOthers);
    const existingOthers = (rawCeremoniesList || []).find((c) => c.id === 'others' || c.isOthers);
    const othersCard = existingOthers || othersDefault;
    return othersCard ? [...withoutOthers, othersCard] : withoutOthers;
  }, [rawCeremoniesList]);

  useEffect(() => {
    syncServicePricesFromCloud();
    const onPriceChange = () => setPriceTick((n) => n + 1);
    window.addEventListener('srivari-prices-updated', onPriceChange);
    return () => window.removeEventListener('srivari-prices-updated', onPriceChange);
  }, []);

  useEffect(() => {
    if (!isFormOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsFormOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFormOpen]);

  const selectedCeremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
  const selectedIsOthers = Boolean(selectedCeremony?.isOthers || form.ceremonyType === 'others');
  const selectedOnRequest =
    selectedIsOthers ||
    isServiceOnRequest(
      'muhurtham',
      selectedCeremony?.id || form.ceremonyType || 'default',
      selectedCeremony
    );
  const selectedAmount = selectedOnRequest
    ? 0
    : getServicePrice(
        'muhurtham',
        form.ceremonyType || 'default',
        Number(selectedCeremony?.price) > 0 ? Number(selectedCeremony.price) : 500
      );
  const selectedAmountLabel = selectedOnRequest
    ? isEn
      ? 'On Request'
      : 'అభ్యర్థన మేరకు'
    : formatInr(selectedAmount);
  const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || '';

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const ceremonyLabel = (item) => (isEn ? item.titleEn : item.titleTe);
  const ceremonyDesc = (item) => (isEn ? item.descEn : item.descTe);

  const openRequestModal = (ceremonyId = '') => {
    setSubmitted(false);
    setSubmittedOnRequest(false);
    setSubmittedWhatsAppUrl('');
    setFormStep('details');
    setSubmitError('');
    setErrors({});
    if (ceremonyId) {
      setForm((prev) => ({ ...prev, ceremonyType: ceremonyId }));
    }
    setIsFormOpen(true);
  };

  const selectCeremony = (ceremonyId) => {
    openRequestModal(ceremonyId);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (submitError) setSubmitError('');
  };

  const setSelectionMode = (mode) => {
    setForm((prev) => ({
      ...prev,
      selectionMode: mode,
      preferredDate1: mode === 'priest' ? '' : prev.preferredDate1,
      preferredDate2: mode === 'priest' ? '' : prev.preferredDate2
    }));
    setErrors((prev) => ({ ...prev, preferredDate1: '', preferredDate2: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.ceremonyType) {
      next.ceremonyType = isEn ? 'Please select a Muhurtham type' : 'దయచేసి ముహూర్త రకాన్ని ఎంచుకోండి';
    }
    if (!form.fullName.trim()) {
      next.fullName = isEn ? 'Please enter your full name' : 'దయచేసి పూర్తి పేరు నమోదు చేయండి';
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      next.phone = isEn
        ? 'Enter a valid 10-digit Indian mobile number'
        : 'సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్ ఇవ్వండి';
    }
    if (!form.location.trim()) {
      next.location = isEn
        ? 'Please enter your city or area'
        : 'దయచేసి మీ నగరం లేదా ప్రాంతం నమోదు చేయండి';
    }
    if (form.selectionMode === 'preferred' && !form.preferredDate1) {
      next.preferredDate1 = isEn
        ? 'Please select Preferred Date 1'
        : 'దయచేసి ప్రాధాన్య తేదీ 1 ఎంచుకోండి';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildPayload = () => {
    const ceremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
    return {
      ceremonyType: ceremony ? ceremony.titleEn : form.ceremonyType,
      muhurthamSelection:
        form.selectionMode === 'priest' ? 'Priest to Suggest Dates' : 'Devotee Preferred Dates',
      preferredDate1: form.selectionMode === 'preferred' ? form.preferredDate1 : null,
      preferredDate2:
        form.selectionMode === 'preferred' && form.preferredDate2 ? form.preferredDate2 : null,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      gotram: form.gotram.trim() || null,
      nakshatram: form.nakshatram.trim() || null,
      specialSankalpam: form.sankalpam.trim() || null
    };
  };

  const submitRequestAfterPayment = async (paymentNote) => {
    setIsSubmitting(true);
    setSubmitError('');
    const payload = buildPayload();

    try {
      const lines = [
        'Namaskaram Acharyulu Garu,',
        'I would like to request an auspicious Muhurtham.',
        '',
        `Ceremony Type: ${payload.ceremonyType}`,
        `Muhurtham Selection: ${payload.muhurthamSelection}`,
        payload.preferredDate1 ? `Preferred Date 1: ${payload.preferredDate1}` : null,
        payload.preferredDate2 ? `Preferred Date 2: ${payload.preferredDate2}` : null,
        `Full Name: ${payload.fullName}`,
        `Phone: ${payload.phone}`,
        `Devotee Location: ${payload.location}`,
        payload.gotram ? `Gotram: ${payload.gotram}` : null,
        payload.nakshatram ? `Nakshatram: ${payload.nakshatram}` : null,
        payload.specialSankalpam ? `Special Sankalpam: ${payload.specialSankalpam}` : null,
        selectedOnRequest ? `Fee: On Request` : `Fee Paid: ${selectedAmountLabel}`,
        `Payment Details: ${paymentNote}`
      ].filter(Boolean);

      const url = `${WHATSAPP_BASE}${encodeURIComponent(lines.join('\n'))}`;
      setSubmittedWhatsAppUrl(url);
      setSubmittedOnRequest(selectedOnRequest);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened && !selectedOnRequest) {
        throw new Error(
          isEn
            ? 'Unable to open WhatsApp. Please allow pop-ups and try again.'
            : 'WhatsApp తెరవలేకపోయాం. పాప్-అప్‌లను అనుమతించి మళ్లీ ప్రయత్నించండి.'
        );
      }
      setSubmitted(true);
      setFormStep('details');
    } catch (err) {
      setSubmitError(
        err?.message ||
          (isEn
            ? 'Submission failed. Please try again or contact us on WhatsApp.'
            : 'సమర్పణ విఫలమైంది. మళ్లీ ప్రయత్నించండి లేదా WhatsAppలో సంప్రదించండి.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    if (selectedOnRequest) {
      setIsSubmitting(true);
      try {
        const ceremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
        await recordPaymentSubmission({
          category: 'muhurtham',
          pricingType: 'on_request',
          serviceName: `Muhurtham: ${ceremony ? ceremony.titleEn : form.ceremonyType}`,
          devoteeName: form.fullName,
          phone: form.phone,
          serviceDate: form.preferredDate1 || '',
          notes: form.sankalpam || form.location,
          amount: 0,
          paymentMethod: 'on_request',
          transactionRef: 'ON_REQUEST',
          metadata: { requestType: 'on_request' }
        });
        await submitRequestAfterPayment(
          isEn
            ? 'On Request (Automatically Sent to Admin — No Payment Needed)'
            : 'అభ్యర్థన మేరకు (అడ్మిన్‌కు పంపబడింది — చెల్లింపు అవసరం లేదు)'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setRazorpayError('');
    setPaymentDoneChecked(false);
    setPaymentRef('');
    setScreenshotFile(null);
    setFormStep('payment');
  };

  const handleCopyPay = async (key, val) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      setCopiedKey('');
    }
  };

  const handleMuhurthamUpi = () => {
    const ceremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
    const link = buildUpiPayLink({
      amount: selectedAmount,
      note: `Muhurtham: ${ceremony ? ceremony.titleEn : 'Request'} - ${form.fullName}`
    });
    window.location.href = link;
  };

  const handleMuhurthamRazorpay = async () => {
    setRazorpayError('');
    if (!razorpayKey) {
      setRazorpayError(
        isEn
          ? 'Razorpay key not configured. Please pay via UPI or Bank Transfer below.'
          : 'Razorpay కీ సెట్ కాలేదు. దయచేసి UPI లేదా బ్యాంక్ బదిలీ ద్వారా చెల్లించండి.'
      );
      return;
    }
    setPayingRazorpay(true);
    try {
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = resolve;
          s.onerror = reject;
          document.body.appendChild(s);
        });
      }
      const ceremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
      const rzp = new window.Razorpay({
        key: razorpayKey,
        amount: selectedAmount * 100,
        currency: 'INR',
        name: KAMYAMU_PAYMENT.merchantName,
        description: `Muhurtham: ${ceremony ? ceremony.titleEn : 'Consultation'}`,
        prefill: { name: form.fullName, contact: form.phone },
        theme: { color: '#073B2A' },
        handler: async (resp) => {
          const pid = resp?.razorpay_payment_id ? ` (${resp.razorpay_payment_id})` : '';
          await recordPaymentSubmission({
            category: 'muhurtham',
            serviceName: `Muhurtham: ${ceremony ? ceremony.titleEn : form.ceremonyType}`,
            devoteeName: form.fullName,
            phone: form.phone,
            serviceDate: form.preferredDate1 || '',
            notes: form.sankalpam || form.location,
            amount: selectedAmount,
            paymentMethod: 'card',
            transactionRef: resp?.razorpay_payment_id || ''
          });
          submitRequestAfterPayment(`Razorpay Paid ${selectedAmountLabel}${pid}`);
        },
        modal: { ondismiss: () => setPayingRazorpay(false) }
      });
      rzp.open();
    } catch {
      setRazorpayError(isEn ? 'Unable to load Razorpay. Use UPI or Bank Transfer.' : 'Razorpay లోడ్ కాలేదు. UPI ఉపయోగించండి.');
    } finally {
      setPayingRazorpay(false);
    }
  };

  const handleConfirmManualPayment = async () => {
    if (!screenshotFile) return;
    setIsSubmitting(true);
    try {
      const ceremony = ceremoniesList.find((c) => c.id === form.ceremonyType);
      await recordPaymentSubmission({
        category: 'muhurtham',
        serviceName: `Muhurtham: ${ceremony ? ceremony.titleEn : form.ceremonyType}`,
        devoteeName: form.fullName,
        phone: form.phone,
        serviceDate: form.preferredDate1 || '',
        notes: form.sankalpam || form.location,
        amount: selectedAmount,
        paymentMethod,
        transactionRef: paymentRef,
        screenshotFile
      });
    } finally {
      setIsSubmitting(false);
    }

    const refPart = paymentRef.trim() ? ` | Ref: ${paymentRef.trim()}` : '';
    const note =
      paymentMethod === 'upi'
        ? `UPI ${selectedAmountLabel} (Screenshot Uploaded${refPart})`
        : `Bank Transfer ${selectedAmountLabel} (Screenshot Uploaded${refPart})`;
    submitRequestAfterPayment(note);
  };

  return (
    <div className="page-wrapper muhurtham-page">
      {/* Hero */}
      <section className="muh-hero" aria-label="Auspicious Muhurthams Hero">
        <div className="muh-hero-bg" aria-hidden="true" />
        <div className="muh-hero-frame" aria-hidden="true" />
        <div className="wrap muh-hero-content muh-fade-in">
          <h1 className="muh-hero-title">
            {isEn ? 'Auspicious Muhurthams' : 'శుభ ముహూర్తాలు'}
          </h1>
          <p className="muh-hero-sub">
            {isEn
              ? 'Every sacred beginning deserves an auspicious moment.'
              : 'ప్రతి పవిత్ర ప్రారంభానికి శుభ ముహూర్తం అవసరం.'}
          </p>
          <p className="muh-hero-desc">
            {isEn
              ? "Seek divine blessings and begin life's important milestones at the right time with guidance from our experienced priests."
              : 'అనుభవజ్ఞులైన ఆచార్యుల మార్గదర్శనంతో జీవిత ముఖ్య మైలురాళ్లను సరైన సమయంలో ప్రారంభించండి.'}
          </p>
        </div>
      </section>

      {/* Services */}
      <section className="wrap muh-section" aria-label="Muhurtham Services">
        <div className="muh-section-head">
          <div className="temple-eyebrow">
            <span className="eyebrow-symbol">✦</span>
            <span>{isEn ? 'Sacred Ceremonies' : 'పవిత్ర కార్యక్రమాలు'}</span>
            <span className="eyebrow-symbol">✦</span>
          </div>
          <h2 className="muh-section-title">
            {isEn ? 'Choose Your Muhurtham Service' : 'మీ ముహూర్త సేవను ఎంచుకోండి'}
          </h2>
          <p className="muh-section-lead">
            {isEn
              ? 'Select a ceremony to begin your Muhurtham request.'
              : 'ముహూర్త అభ్యర్థన ప్రారంభించడానికి కార్యక్రమాన్ని ఎంచుకోండి.'}
          </p>
        </div>

        <div className="muh-services-grid">
          {ceremoniesList.map((item) => {
            const isOthersCard = Boolean(item.isOthers || item.id === 'others');
            const itemOnRequest = isOthersCard || isServiceOnRequest('muhurtham', item.id, item);
            const itemPrice = itemOnRequest
              ? 0
              : getServicePrice(
                  'muhurtham',
                  item.id,
                  Number(item.price) > 0 ? Number(item.price) : 500
                );
            const priceLabel = itemOnRequest
              ? isEn
                ? 'On Request'
                : 'అభ్యర్థన మేరకు'
              : formatInr(itemPrice);
            return (
            <article
              key={item.id}
              className={`muh-service-card ${form.ceremonyType === item.id ? 'is-selected' : ''}`}
            >
              <button
                type="button"
                className="muh-service-media"
                onClick={() => selectCeremony(item.id)}
                aria-label={ceremonyLabel(item)}
              >
                <img src={item.image} alt={ceremonyLabel(item)} loading="lazy" />
              </button>
              <div className="muh-service-body">
                <h3 className="muh-service-title">{ceremonyLabel(item)}</h3>
                <p className="muh-service-desc">{ceremonyDesc(item)}</p>
                {!isOthersCard && (
                  <div className="service-price-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '6px 10px', background: '#FFF8E9', border: '1px solid #DCCB9B', borderRadius: 8 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4F6354' }}>
                      {isEn ? 'Muhurtham Fee' : 'ముహూర్త రుసుము'}
                    </span>
                    <strong style={{ fontSize: '1.05rem', color: '#073B2A' }}>{priceLabel}</strong>
                  </div>
                )}
                <button
                  type="button"
                  className="btn primary muh-service-btn"
                  onClick={() => selectCeremony(item.id)}
                >
                  {isEn ? 'Send Request' : 'అభ్యర్థన పంపండి'}
                </button>
              </div>
            </article>
            );
          })}
        </div>
      </section>

      {/* Inline Popup Form Modal */}
      {isFormOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFormOpen(false);
          }}
        >
          <div
            className="modal-dialog booking-modal-wide muh-modal-shell"
            role="dialog"
            aria-modal="true"
            aria-label="Muhurtham Request Form"
            style={{ maxWidth: 680 }}
          >
            <div className="dhead" style={{ flexShrink: 0 }}>
              <div>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8A641A', fontWeight: 700, marginBottom: 2 }}>
                  ✦ {isEn ? 'Muhurtham Request' : 'ముహూర్త అభ్యర్థన'} ✦
                </div>
                <h3 style={{ margin: 0 }}>
                  {selectedCeremony
                    ? ceremonyLabel(selectedCeremony)
                    : isEn
                      ? 'Request Your Auspicious Muhurtham'
                      : 'మీ శుభ ముహూర్తాన్ని అభ్యర్థించండి'}
                </h3>
              </div>
              <button
                type="button"
                className="ib"
                onClick={() => setIsFormOpen(false)}
                aria-label={isEn ? 'Close' : 'మూసివేయండి'}
                title={isEn ? 'Close' : 'మూసివేయండి'}
              >
                ✕
              </button>
            </div>

            <div
              className="muh-form-shell"
              style={{
                border: 'none',
                boxShadow: 'none',
                borderRadius: 0,
                flex: '1 1 auto',
                minHeight: 0,
                overflowY: 'auto',
                WebkitOverflowScrolling: 'touch'
              }}
            >

          {submitted ? (
            <div className="muh-success-card" role="status">
              <div className="muh-success-icon">✓</div>
              <h3>
                {submittedOnRequest
                  ? isEn
                    ? 'Request Sent to Admin'
                    : 'అభ్యర్థన అడ్మిన్‌కు పంపబడింది'
                  : isEn
                    ? 'Request Ready on WhatsApp'
                    : 'WhatsAppలో అభ్యర్థన సిద్ధం'}
              </h3>
              <p>
                {submittedOnRequest
                  ? isEn
                    ? 'Your Muhurtham request has been sent to Admin automatically (no upfront payment required). You can also message us on WhatsApp below.'
                    : 'మీ ముహూర్త అభ్యర్థన అడ్మిన్‌కు స్వయంచాలకంగా పంపబడింది (ముందస్తు చెల్లింపు అవసరం లేదు). కావాలంటే WhatsAppలో కూడా సందేశం పంపవచ్చు.'
                  : isEn
                    ? 'WhatsApp has been opened with your Muhurtham request details. Please send the message to confirm with our priest.'
                    : 'మీ ముహూర్త అభ్యర్థన వివరాలతో WhatsApp తెరవబడింది. ఆచార్యులకు సందేశం పంపి నిర్ధారించండి.'}
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                {submittedWhatsAppUrl && (
                  <a
                    href={submittedWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn primary"
                  >
                    {isEn ? 'Open WhatsApp' : 'WhatsApp తెరవండి'}
                  </a>
                )}
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => {
                    setSubmitted(false);
                    setSubmittedOnRequest(false);
                    setSubmittedWhatsAppUrl('');
                    setForm(INITIAL_FORM);
                    setErrors({});
                  }}
                >
                  {isEn ? 'Submit Another Request' : 'మరో అభ్యర్థన పంపండి'}
                </button>
              </div>
            </div>
          ) : formStep === 'payment' ? (
            <div className="muh-form" style={{ padding: 24 }}>
              <div className="booking-order-card" style={{ marginBottom: 18 }}>
                <div className="booking-order-row">
                  <span>{isEn ? 'Ceremony' : 'కార్యక్రమం'}</span>
                  <strong>{ceremoniesList.find((c) => c.id === form.ceremonyType)?.titleEn || form.ceremonyType}</strong>
                </div>
                <div className="booking-order-row">
                  <span>{isEn ? 'Devotee Name' : 'భక్తుని పేరు'}</span>
                  <strong>{form.fullName}</strong>
                </div>
                <div className="booking-order-row booking-order-total">
                  <span>{isEn ? 'Muhurtham Consultation Fee' : 'ముహూర్త రుసుము'}</span>
                  <strong>{selectedAmountLabel}</strong>
                </div>
              </div>

              <div className="booking-pay-methods" role="tablist">
                {[
                  { id: 'upi', label: 'UPI' },
                  { id: 'card', label: isEn ? 'Card / Netbanking' : 'కార్డు / నెట్‌బ్యాంకింగ్' },
                  { id: 'bank', label: isEn ? 'Bank Transfer' : 'బ్యాంక్ బదిలీ' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={paymentMethod === m.id}
                    className={`booking-pay-chip ${paymentMethod === m.id ? 'is-active' : ''}`}
                    onClick={() => setPaymentMethod(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {paymentMethod === 'upi' && (
                <div className="booking-pay-panel">
                  <p className="booking-pay-lead">
                    {isEn ? 'Scan the PhonePe QR or pay via any UPI app (GPay, PhonePe, Paytm, BHIM).' : 'PhonePe QR స్కాన్ చేయండి లేదా GPay, PhonePe, Paytm, BHIM యాప్‌తో చెల్లించండి.'}
                  </p>
                  <PhonePeQrCard
                    isEn={isEn}
                    amountLabel={selectedAmountLabel}
                    upiId={KAMYAMU_PAYMENT.upiId}
                    onCopyUpi={() => handleCopyPay('upi', KAMYAMU_PAYMENT.upiId)}
                    copiedUpi={copiedKey === 'upi'}
                    onOpenUpiApp={handleMuhurthamUpi}
                  />
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="booking-pay-panel">
                  <p className="booking-pay-lead">
                    {isEn ? 'Pay securely with debit/credit card or netbanking via Razorpay.' : 'Razorpay ద్వారా కార్డు లేదా నెట్‌బ్యాంకింగ్‌తో చెల్లించండి.'}
                  </p>
                  <div className="booking-amount-hero">{selectedAmountLabel}</div>
                  <button type="button" className="btn primary btn-full" disabled={payingRazorpay} onClick={handleMuhurthamRazorpay}>
                    {payingRazorpay ? (isEn ? 'Loading...' : 'లోడ్ అవుతోంది...') : (isEn ? `Pay ${selectedAmountLabel} with Razorpay` : `Razorpayతో ${selectedAmountLabel} చెల్లించండి`)}
                  </button>
                  {razorpayError && <p className="booking-pay-warn">{razorpayError}</p>}
                </div>
              )}

              {paymentMethod === 'bank' && (
                <div className="booking-pay-panel">
                  <div className="booking-bank-list">
                    {[
                      { k: 'name', label: isEn ? 'Account Name' : 'ఖాతా పేరు', v: KAMYAMU_PAYMENT.bank.accountName },
                      { k: 'bank', label: isEn ? 'Bank Name' : 'బ్యాంక్ పేరు', v: KAMYAMU_PAYMENT.bank.bankName },
                      { k: 'ac', label: isEn ? 'Account No.' : 'ఖాతా నంబర్', v: KAMYAMU_PAYMENT.bank.accountNumber },
                      { k: 'ifsc', label: 'IFSC', v: KAMYAMU_PAYMENT.bank.ifsc }
                    ].map((row) => (
                      <div className="booking-upi-box" key={row.k}>
                        <div>
                          <span className="detail-title">{row.label}</span>
                          <div className="detail-value">{row.v}</div>
                        </div>
                        <button type="button" className="contact-copy-btn" onClick={() => handleCopyPay(row.k, row.v)}>
                          {copiedKey === row.k ? (isEn ? 'Copied' : 'కాపీ') : (isEn ? 'Copy' : 'కాపీ')}
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="booking-amount-hero">{selectedAmountLabel}</div>
                </div>
              )}

              {paymentMethod !== 'card' && (
                <PaymentScreenshotProofBox
                  isEn={isEn}
                  amountLabel={selectedAmountLabel}
                  screenshotFile={screenshotFile}
                  onScreenshotChange={setScreenshotFile}
                  transactionRef={paymentRef}
                  onTransactionRefChange={setPaymentRef}
                  confirmed={paymentDoneChecked}
                  onConfirmedChange={setPaymentDoneChecked}
                  requireScreenshot={true}
                />
              )}

              {submitError && (
                <div className="muh-error-banner" role="alert" style={{ marginTop: 12 }}>
                  {submitError}
                </div>
              )}

              <div className="booking-pay-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn ghost" onClick={() => setFormStep('details')}>
                  {isEn ? 'Back to Details' : 'వివరాలకు తిరిగి వెళ్లండి'}
                </button>
                {paymentMethod !== 'card' && (
                  <button
                    type="button"
                    className="btn primary"
                    disabled={!paymentDoneChecked || !screenshotFile || isSubmitting}
                    onClick={handleConfirmManualPayment}
                  >
                    {isSubmitting
                      ? isEn ? 'Submitting...' : 'సమర్పిస్తున్నాం...'
                      : isEn ? 'I Have Paid – Submit Request ✓' : 'చెల్లించాను – అభ్యర్థన పంపండి ✓'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form className="muh-form" onSubmit={handleSubmit} noValidate>
              {/* A. Ceremony Details */}
              <div className="muh-fieldset" role="group" aria-labelledby="muh-section-a">
                <h3 id="muh-section-a" className="muh-fieldset-title">
                  {isEn ? 'A. Ceremony Details' : 'ఎ. కార్యక్రమ వివరాలు'}
                </h3>
                <div className="form-field-group">
                  <label className="field-label" htmlFor="ceremonyType">
                    {isEn ? 'Select Muhurtham Type' : 'ముహూర్త రకం ఎంచుకోండి'}{' '}
                    <span className="req">*</span>
                  </label>
                  <select
                    id="ceremonyType"
                    name="ceremonyType"
                    className={`muh-input ${errors.ceremonyType ? 'has-error' : ''}`}
                    value={form.ceremonyType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">
                      {isEn ? 'Choose a ceremony...' : 'కార్యక్రమం ఎంచుకోండి...'}
                    </option>
                    {ceremoniesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {ceremonyLabel(c)}
                      </option>
                    ))}
                  </select>
                  {errors.ceremonyType && <span className="error-text">{errors.ceremonyType}</span>}
                </div>
              </div>

              {/* B. Muhurtham Selection */}
              <div className="muh-fieldset" role="group" aria-labelledby="muh-section-b">
                <h3 id="muh-section-b" className="muh-fieldset-title">
                  {isEn ? 'B. Muhurtham Selection' : 'బి. ముహూర్త ఎంపిక'}
                </h3>
                <div className="muh-option-grid">
                  <button
                    type="button"
                    className={`muh-option-card ${form.selectionMode === 'priest' ? 'is-selected' : ''}`}
                    onClick={() => setSelectionMode('priest')}
                    aria-pressed={form.selectionMode === 'priest'}
                  >
                    <strong>
                      {isEn ? 'Priest to Suggest Auspicious Dates' : 'ఆచార్యులు శుభ తేదీలు సూచిస్తారు'}
                    </strong>
                    <p>
                      {isEn
                        ? 'Share your ceremony and personal details. Our priest will consult the Panchangam and recommend suitable auspicious dates and timings.'
                        : 'మీ కార్యక్రమం మరియు వ్యక్తిగత వివరాలు పంచుకోండి. ఆచార్యులు పంచాంగం చూసి సరైన శుభ తేదీలు సూచిస్తారు.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    className={`muh-option-card ${form.selectionMode === 'preferred' ? 'is-selected' : ''}`}
                    onClick={() => setSelectionMode('preferred')}
                    aria-pressed={form.selectionMode === 'preferred'}
                  >
                    <strong>
                      {isEn ? 'I Have Preferred Dates' : 'నాకు ప్రాధాన్య తేదీలు ఉన్నాయి'}
                    </strong>
                    <p>
                      {isEn
                        ? 'If you have specific dates in mind, share your preferred dates. Our priest will review them and determine their suitability according to the Panchangam.'
                        : 'మీకు నచ్చిన తేదీలు ఉంటే పంచుకోండి. ఆచార్యులు పంచాంగం ప్రకారం వాటి అనుకూలతను పరిశీలిస్తారు.'}
                    </p>
                  </button>
                </div>

                {form.selectionMode === 'priest' ? (
                  <div className="muh-priest-note" role="status">
                    {isEn
                      ? 'No date selection needed. Our priest will suggest suitable auspicious dates after reviewing your details.'
                      : 'తేదీ ఎంపిక అవసరం లేదు. మీ వివరాలు పరిశీలించి ఆచార్యులు సరైన శుభ తేదీలు సూచిస్తారు.'}
                  </div>
                ) : (
                  <div className="muh-date-fields">
                    <p className="muh-date-note">
                      {isEn
                        ? 'Preferred dates must be verified by our priest according to the Panchangam.'
                        : 'ప్రాధాన్య తేదీలను ఆచార్యులు పంచాంగం ప్రకారం తప్పనిసరిగా ధృవీకరిస్తారు.'}
                    </p>
                    <div className="muh-form-row">
                      <div className="form-field-group">
                        <label className="field-label" htmlFor="preferredDate1">
                          {isEn ? 'Preferred Date 1' : 'ప్రాధాన్య తేదీ 1'}{' '}
                          <span className="req">*</span>
                        </label>
                        <input
                          id="preferredDate1"
                          name="preferredDate1"
                          type="date"
                          min={todayStr}
                          className={`muh-input ${errors.preferredDate1 ? 'has-error' : ''}`}
                          value={form.preferredDate1}
                          onChange={handleChange}
                        />
                        {errors.preferredDate1 && (
                          <span className="error-text">{errors.preferredDate1}</span>
                        )}
                      </div>
                      <div className="form-field-group">
                        <label className="field-label" htmlFor="preferredDate2">
                          {isEn ? 'Preferred Date 2 (optional)' : 'ప్రాధాన్య తేదీ 2 (ఐచ్ఛికం)'}
                        </label>
                        <input
                          id="preferredDate2"
                          name="preferredDate2"
                          type="date"
                          min={todayStr}
                          className="muh-input"
                          value={form.preferredDate2}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* C. Devotee Details */}
              <div className="muh-fieldset" role="group" aria-labelledby="muh-section-c">
                <h3 id="muh-section-c" className="muh-fieldset-title">
                  {isEn ? 'C. Devotee Details' : 'సి. భక్తుల వివరాలు'}
                </h3>
                <div className="muh-form-row">
                  <div className="form-field-group">
                    <label className="field-label" htmlFor="fullName">
                      {isEn ? 'Full Name' : 'పూర్తి పేరు'} <span className="req">*</span>
                    </label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      className={`muh-input ${errors.fullName ? 'has-error' : ''}`}
                      placeholder={isEn ? 'Enter your full name' : 'మీ పూర్తి పేరు నమోదు చేయండి'}
                      value={form.fullName}
                      onChange={handleChange}
                      required
                    />
                    {errors.fullName && <span className="error-text">{errors.fullName}</span>}
                  </div>
                  <div className="form-field-group">
                    <label className="field-label" htmlFor="phone">
                      {isEn ? 'Phone / WhatsApp Number' : 'ఫోన్ / WhatsApp నంబర్'}{' '}
                      <span className="req">*</span>
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      autoComplete="tel"
                      className={`muh-input ${errors.phone ? 'has-error' : ''}`}
                      placeholder={isEn ? '10-digit mobile number' : '10 అంకెల మొబైల్ నంబర్'}
                      value={form.phone}
                      onChange={handleChange}
                      required
                    />
                    {errors.phone && <span className="error-text">{errors.phone}</span>}
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label" htmlFor="location">
                    {isEn ? 'Your City / Area' : 'మీ నగరం / ప్రాంతం'}{' '}
                    <span className="req">*</span>
                  </label>
                  <input
                    id="location"
                    name="location"
                    type="text"
                    autoComplete="street-address"
                    className={`muh-input ${errors.location ? 'has-error' : ''}`}
                    placeholder={
                      isEn
                        ? 'City or area you are coming from'
                        : 'మీరు వస్తున్న నగరం లేదా ప్రాంతం'
                    }
                    value={form.location}
                    onChange={handleChange}
                    required
                  />
                  {errors.location && <span className="error-text">{errors.location}</span>}
                </div>

                <div className="muh-form-row">
                  <div className="form-field-group">
                    <label className="field-label" htmlFor="gotram">
                      {isEn ? 'Gotram' : 'గోత్రం'}
                    </label>
                    <input
                      id="gotram"
                      name="gotram"
                      type="text"
                      className="muh-input"
                      placeholder={isEn ? 'Optional' : 'ఐచ్ఛికం'}
                      value={form.gotram}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-field-group">
                    <label className="field-label" htmlFor="nakshatram">
                      {isEn ? 'Nakshatram' : 'నక్షత్రం'}
                    </label>
                    <input
                      id="nakshatram"
                      name="nakshatram"
                      type="text"
                      className="muh-input"
                      placeholder={isEn ? 'Optional' : 'ఐచ్ఛికం'}
                      value={form.nakshatram}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label" htmlFor="sankalpam">
                    {isEn ? 'Special Sankalpam' : 'ప్రత్యేక సంకల్పం'}
                  </label>
                  <textarea
                    id="sankalpam"
                    name="sankalpam"
                    rows={4}
                    className="muh-input muh-textarea"
                    placeholder={
                      isEn
                        ? 'Share any special prayer intentions (optional)'
                        : 'ప్రత్యేక ప్రార్థన ఉద్దేశాలు పంచుకోండి (ఐచ్ఛికం)'
                    }
                    value={form.sankalpam}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {submitError && (
                <div className="muh-error-banner" role="alert">
                  {submitError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', marginBottom: 14, background: '#FFF8E9', border: '1px solid #DCCB9B', borderRadius: 10 }}>
                <span style={{ fontWeight: 600, color: '#4F6354' }}>
                  {isEn ? 'Muhurtham Consultation Fee' : 'ముహూర్త రుసుము'}
                </span>
                <strong style={{ fontSize: '1.15rem', color: '#073B2A' }}>{selectedAmountLabel}</strong>
              </div>

              <button
                type="submit"
                className="btn primary btn-full muh-submit-btn"
                disabled={isSubmitting}
              >
                {selectedOnRequest
                  ? isSubmitting
                    ? isEn
                      ? 'Sending Request...'
                      : 'అభ్యర్థన పంపబడుతోంది...'
                    : isEn
                      ? 'Send Request to Admin (No Payment Needed)'
                      : 'అడ్మిన్‌కు అభ్యర్థన పంపండి (చెల్లింపు అవసరం లేదు)'
                  : isEn
                    ? `Proceed to Payment (${selectedAmountLabel})`
                    : `చెల్లింపుకు వెళ్లండి (${selectedAmountLabel})`}
              </button>
              <p className="muh-form-footnote">
                {selectedOnRequest
                  ? isEn
                    ? 'No upfront payment required — your Muhurtham request goes directly to Admin.'
                    : 'ముందస్తు చెల్లింపు అవసరం లేదు — మీ ముహూర్త అభ్యర్థన నేరుగా అడ్మిన్‌కు పంపబడుతుంది.'
                  : isEn
                    ? 'After payment is completed, your Muhurtham request opens on WhatsApp for priest confirmation.'
                    : 'చెల్లింపు పూర్తయిన తర్వాత మీ ముహూర్త అభ్యర్థన ఆచార్యుల నిర్ధారణ కోసం WhatsAppలో తెరవబడుతుంది.'}
              </p>
            </form>
          )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
