import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  KAMYAMU_PAYMENT,
  KAMYAMU_PRICE_WITH_SAMAGRI,
  KAMYAMU_PRICE_WITHOUT_SAMAGRI,
  buildUpiPayLink,
  formatInr,
  getKamyamuAmount
} from '../data/kamyamuPricing';
import {
  bookHavanamSlot,
  getHavanamSlotInfo,
  syncHavanamSlotsFromCloud
} from '../utils/havanamSlots';
import {
  formatHavanamDate,
  getUpcomingHavanamDates,
  groupDatesByMonth,
  syncHavanamDatesFromCloud
} from '../utils/havanamDates';
import { getKamyamuSamagri, syncKamyamuSamagriFromCloud } from '../data/kamyamuSamagriData';
import { PhonePeQrCard, PaymentScreenshotProofBox } from './PaymentQrProofBox';
import { recordPaymentSubmission } from '../utils/paymentService';

const SAMAGRI_MODES = [
  {
    id: 'without',
    kickerEn: 'OPTION 1 · WITHOUT POOJA SAMAGRI',
    kickerTe: 'ఎంపిక 1 · పూజా సామగ్రి లేకుండా',
    titleEn: 'Without Pooja Samagri (I Will Arrange Myself)',
    titleTe: 'పూజా సామగ్రి లేకుండా (నేనే ఏర్పాటు చేసుకుంటాను)',
    descEn:
      'Arrange and bring the required Pooja Samagri yourself for the ceremony.',
    descTe: 'పూజకు కావలసిన సామగ్రిని మీరే ఏర్పాటు చేసుకుని తీసుకురండి.',
    noteEn:
      'Without Pooja Samagri: You will arrange the required Pooja Samagri yourself (Acharyulu Garu can share a list if needed).',
    noteTe:
      'పూజా సామగ్రి లేకుండా: కావలసిన పూజా సామగ్రిని మీరే ఏర్పాటు చేసుకుంటారు (అవసరమైతే ఆచార్యులు జాబితా అందిస్తారు).',
    payloadEn: 'Without Pooja Samagri (Devotee Will Arrange)',
    payloadTe: 'పూజా సామగ్రి లేకుండా (భక్తులు ఏర్పాటు చేసుకుంటారు)',
    amount: KAMYAMU_PRICE_WITHOUT_SAMAGRI
  },
  {
    id: 'with',
    kickerEn: 'OPTION 2 · WITH POOJA SAMAGRI',
    kickerTe: 'ఎంపిక 2 · పూజా సామగ్రితో',
    titleEn: 'With Pooja Samagri (We Will Provide)',
    titleTe: 'పూజా సామగ్రితో (మేము అందిస్తాము)',
    descEn: 'Complete authentic Pooja Samagri will be arranged and provided by the Trust.',
    descTe: 'సంపూర్ణ పవిత్ర పూజా సామగ్రిని ట్రస్ట్ ఏర్పాటు చేసి అందిస్తుంది.',
    noteEn:
      'With Pooja Samagri: Complete, authentic Pooja Samagri will be provided by the Trust.',
    noteTe: 'పూజా సామగ్రితో: ట్రస్ట్ ద్వారా సంపూర్ణ పూజా సామగ్రి అందించబడుతుంది.',
    payloadEn: 'With Pooja Samagri (Trust Will Provide)',
    payloadTe: 'పూజా సామగ్రితో (ట్రస్ట్ అందిస్తుంది)',
    amount: KAMYAMU_PRICE_WITH_SAMAGRI
  }
];

const REQUIRED_SAMAGRI_ITEMS = [
  { itemEn: 'Pure Desi Cow Ghee (ఆవు నెయ్యి)', qty: '1 kg' },
  { itemEn: 'Dry Coconuts (ఎండు కొబ్బరి చిప్పలు)', qty: '4 pieces' },
  { itemEn: 'Fresh Pooja Coconuts (పూజా కొబ్బరికాయలు)', qty: '2 pieces' },
  { itemEn: 'Homa Samagri Dravyam (హోమ ద్రవ్యాలు)', qty: '500 g' },
  { itemEn: 'Samidhalu (సమిధలు - మోదుగ/రావి కట్టలు)', qty: '2 bundles' },
  { itemEn: 'Navadhanyalu (నవధాన్యాలు)', qty: '1 set' },
  { itemEn: 'Pasupu & Kumkuma (పసుపు & కుంకుమ)', qty: '100g each' },
  { itemEn: 'Gandham & Akshantalu (గంధం, అక్షతలు)', qty: '1 box' },
  { itemEn: 'Camphor & Agarbatti (కర్పూరం, అగర్‌బత్తి)', qty: '1 pack' },
  { itemEn: 'Betel Leaves & Supari (తమలపాకులు, వక్కలు)', qty: '25 leaves' },
  { itemEn: 'Blouse Piece / Kalasa Vastram (రవికె గుడ్డ)', qty: '2 pieces' },
  { itemEn: 'Fresh Flowers & Garlands (పూలు, పూలదండలు)', qty: '500 g' },
  { itemEn: 'Seasonal Fruits (5 రకాల పండ్లు)', qty: '5 varieties' },
  { itemEn: 'Jaggery / Naivedyam Prasadam (బెల్లం)', qty: '250 g' }
];

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function BookingModal({
  isOpen,
  serviceName,
  pricingType = null,
  fixedAmount = 0,
  havanamId = null,
  category = null,
  kamyamuPricing = null,
  onBooked = null,
  onClose
}) {
  const { t, isEn } = useLanguage();
  const isKamyamu = pricingType === 'kamyamu';
  const isKamyamuOnRequest = isKamyamu && Boolean(kamyamuPricing?.isOnRequest);
  const isOnRequest = pricingType === 'on_request' || isKamyamuOnRequest;
  const isFixedPrice = (pricingType === 'fixed' || pricingType === 'samuhika') && Number(fixedAmount) > 0;
  const hasPayment = (isKamyamu && !isOnRequest) || isFixedPrice;
  const isSamuhika = pricingType === 'samuhika' || Boolean(havanamId);

  const [step, setStep] = useState('details');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    date: '',
    samagriMode: 'without',
    notes: '',
    paymentMethod: 'upi'
  });
  const [submitted, setSubmitted] = useState(false);
  const [summary, setSummary] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [copied, setCopied] = useState('');
  const [paying, setPaying] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentDoneChecked, setPaymentDoneChecked] = useState(false);
  const [paymentRef, setPaymentRef] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [showSamagriModal, setShowSamagriModal] = useState(false);
  const [datesTick, setDatesTick] = useState(0);

  const samagriModes = useMemo(() => {
    const withoutAmt =
      Number(kamyamuPricing?.without) > 0
        ? Number(kamyamuPricing.without)
        : KAMYAMU_PRICE_WITHOUT_SAMAGRI;
    const withAmt =
      Number(kamyamuPricing?.with) > 0
        ? Number(kamyamuPricing.with)
        : KAMYAMU_PRICE_WITH_SAMAGRI;
    return SAMAGRI_MODES.map((m) => ({
      ...m,
      amount: m.id === 'with' ? withAmt : withoutAmt
    }));
  }, [kamyamuPricing]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const activeSamagri = samagriModes.find((s) => s.id === formData.samagriMode) || samagriModes[0];
  const amount = useMemo(
    () => (isKamyamu && !isKamyamuOnRequest ? activeSamagri.amount : isFixedPrice ? Number(fixedAmount) : 0),
    [isKamyamu, isKamyamuOnRequest, isFixedPrice, fixedAmount, activeSamagri]
  );
  const amountLabel = formatInr(amount);
  const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
  const kamyamuSamagri = useMemo(
    () => (isKamyamu ? getKamyamuSamagri(serviceName) : null),
    [isKamyamu, serviceName, datesTick]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      const upcoming = isSamuhika && havanamId ? getUpcomingHavanamDates(havanamId) : [];
      setFormData({
        name: '',
        phone: '',
        date: isSamuhika ? upcoming[0] || '' : todayStr,
        samagriMode: 'without',
        notes: '',
        paymentMethod: 'upi'
      });
      setStep('details');
      setSubmitted(false);
      setCopied('');
      setPaying(false);
      setPaymentStatus(null);
      setPaymentDoneChecked(false);
      setPaymentRef('');
      setScreenshotFile(null);
      setUploadingProof(false);
      setSubmittingRequest(false);
      if (isKamyamu) {
        syncKamyamuSamagriFromCloud().then(() => setDatesTick((n) => n + 1));
      }
      if (isSamuhika && havanamId) {
        syncHavanamSlotsFromCloud().then(() => setDatesTick((n) => n + 1));
        syncHavanamDatesFromCloud().then(() => {
          const fresh = getUpcomingHavanamDates(havanamId);
          setDatesTick((n) => n + 1);
          setFormData((prev) => ({
            ...prev,
            date: prev.date && fresh.includes(prev.date) ? prev.date : fresh[0] || ''
          }));
        });
      }
    }
  }, [isOpen, serviceName, pricingType, fixedAmount, havanamId, isSamuhika, todayStr]);

  useEffect(() => {
    const onDatesUpdate = () => setDatesTick((n) => n + 1);
    const onStorage = (e) => {
      if (e.key === 'srivari_havanam_dates' || e.key === 'srivari_kamyamu_samagri') {
        setDatesTick((n) => n + 1);
      }
    };
    window.addEventListener('srivari-havanam-dates-updated', onDatesUpdate);
    window.addEventListener('havanam-slots-updated', onDatesUpdate);
    window.addEventListener('srivari-samagri-updated', onDatesUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('srivari-havanam-dates-updated', onDatesUpdate);
      window.removeEventListener('havanam-slots-updated', onDatesUpdate);
      window.removeEventListener('srivari-samagri-updated', onDatesUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  if (!isOpen) return null;

  const samagriLabel = isEn ? activeSamagri.payloadEn : activeSamagri.payloadTe;
  const samuhikaSlots = isSamuhika && havanamId ? getHavanamSlotInfo(havanamId) : null;
  const upcomingHavanamDates = isSamuhika && havanamId ? getUpcomingHavanamDates(havanamId) : [];
  const hasSamuhikaDates = !isSamuhika || upcomingHavanamDates.length > 0;
  const upcomingMonthGroups = groupDatesByMonth(upcomingHavanamDates, isEn ? 'en-IN' : 'te-IN');

  const buildWhatsAppMessage = (paymentNote) => {
    let msg =
      `${t('booking.msgIntro')}\n` +
      `*${t('booking.msgCeremony')}:* ${serviceName}\n` +
      `*${t('booking.msgName')}:* ${formData.name}\n` +
      `*${t('booking.msgPhone')}:* ${formData.phone}`;

    if (formData.date) {
      msg += `\n*${t('booking.msgDate')}:* ${
        isSamuhika ? formatHavanamDate(formData.date, isEn ? 'en-IN' : 'te-IN') : formData.date
      }`;
    }

    if (isSamuhika && havanamId) {
      const info = getHavanamSlotInfo(havanamId);
      msg += `\n*Slots:* ${info.booked}/${info.max}`;
    }

    if (isKamyamu) {
      msg += `\n*${t('booking.msgSamagri')}:* ${samagriLabel}`;
    }

    if (isOnRequest) {
      msg += `\n*${t('booking.msgAmount')}:* ${isEn ? 'On Request' : 'అభ్యర్థన మేరకు'}`;
      msg += `\n*${t('booking.msgPayMethod')}:* ${paymentNote}`;
    } else if (hasPayment) {
      msg += `\n*${t('booking.msgAmount')}:* ${amountLabel}`;
      msg += `\n*${t('booking.msgPayMethod')}:* ${paymentNote}`;
    }

    if (formData.notes) {
      msg += `\n*${t('booking.msgNotes')}:* ${formData.notes}`;
    }
    return msg;
  };

  const finishBooking = async (paymentNote) => {
    if (isSamuhika && havanamId) {
      const before = getHavanamSlotInfo(havanamId);
      if (before.isFull) {
        setSummary(
          isEn
            ? 'No more slots available for this month.'
            : 'ఈ నెలకు స్లాట్లు అందుబాటులో లేవు.'
        );
        setSubmitted(true);
        setStep('done');
        return;
      }
      await bookHavanamSlot(havanamId);
      if (typeof onBooked === 'function') onBooked();
    }

    const msg = buildWhatsAppMessage(paymentNote);
    setSummary(
      isOnRequest
        ? isEn
          ? `${serviceName} on ${formData.date} — Request sent to Admin${isKamyamu ? ` (${samagriLabel})` : ''} for ${formData.name}.`
          : `${serviceName} ${t('booking.summaryOn')} ${formData.date} — అభ్యర్థన అడ్మిన్‌కు పంపబడింది${isKamyamu ? ` (${samagriLabel})` : ''} ${t('booking.summaryFor')} ${formData.name}.`
        : isKamyamu
          ? isEn
            ? `${serviceName} on ${formData.date} — ${amountLabel} (${samagriLabel}) for ${formData.name}.`
            : `${serviceName} ${t('booking.summaryOn')} ${formData.date} — ${amountLabel} (${samagriLabel}) ${t('booking.summaryFor')} ${formData.name}.`
          : isSamuhika
            ? isEn
              ? `${serviceName}${formData.date ? ` on ${formatHavanamDate(formData.date)}` : ''} seat booked${isFixedPrice ? ` (${amountLabel} paid)` : ''} for ${formData.name}.`
              : `${serviceName}${formData.date ? ` (${formatHavanamDate(formData.date, 'te-IN')})` : ''} సీటు ${formData.name} కోసం బుక్ అయింది${isFixedPrice ? ` (${amountLabel} చెల్లించబడింది)` : ''}.`
            : isFixedPrice
              ? isEn
                ? `${serviceName} on ${formData.date} — Paid ${amountLabel} for ${formData.name}.`
                : `${serviceName} ${t('booking.summaryOn')} ${formData.date} — ${amountLabel} చెల్లింపు ${t('booking.summaryFor')} ${formData.name}.`
              : isEn
                ? `${serviceName} on ${formData.date} for ${formData.name}.`
                : `${serviceName} ${t('booking.summaryOn')} ${formData.date} ${t('booking.summaryFor')} ${formData.name}.`
    );
    setWhatsappUrl(`https://wa.me/919014159790?text=${encodeURIComponent(msg)}`);
    setSubmitted(true);
    setStep('done');
  };

  const handleDetailsContinue = async (e) => {
    e.preventDefault();
    if (isSamuhika && (!hasSamuhikaDates || !formData.date)) {
      return;
    }
    if (isSamuhika && havanamId && getHavanamSlotInfo(havanamId).isFull) {
      setSummary(
        isEn
          ? 'No more slots available for this month.'
          : 'ఈ నెలకు స్లాట్లు అందుబాటులో లేవు.'
      );
      setSubmitted(true);
      setStep('done');
      return;
    }
    if (hasPayment) {
      setStep('payment');
      return;
    }
    if (isOnRequest) {
      setSubmittingRequest(true);
      try {
        await recordPaymentSubmission({
          category: category || (isKamyamu ? 'kamyamu' : 'general'),
          pricingType: pricingType || 'on_request',
          serviceName,
          devoteeName: formData.name,
          phone: formData.phone,
          serviceDate: formData.date,
          samagriMode: isKamyamu ? samagriLabel : '',
          notes: formData.notes,
          amount: 0,
          paymentMethod: 'on_request',
          transactionRef: 'ON_REQUEST',
          metadata: { requestType: 'on_request' }
        });
        setPaymentStatus('on_request');
        await finishBooking(
          isEn
            ? 'On Request (Automatically Sent to Admin — No Payment Needed)'
            : 'అభ్యర్థన మేరకు (అడ్మిన్‌కు పంపబడింది — చెల్లింపు అవసరం లేదు)'
        );
      } finally {
        setSubmittingRequest(false);
      }
      return;
    }
    await finishBooking(isEn ? 'Confirm via WhatsApp' : 'WhatsApp ద్వారా నిర్ధారణ');
  };

  const handleCopy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      setCopied('');
    }
  };

  const buildSamagriListText = () => {
    if (isKamyamu && kamyamuSamagri) {
      const formatGroup = (heading, list) =>
        [`*${heading}*`, ...list.map((i, idx) => `${idx + 1}. ${isEn ? `${i.nameEn} (${i.nameTe})` : i.nameTe} - ${i.qty}`)].join('\n');
      return [
        formatGroup(isEn ? '1. Main Pooja & Homa Items' : '1. ప్రధాన పూజా & హోమ సామగ్రి', kamyamuSamagri.main),
        '',
        formatGroup(isEn ? '2. Fresh Items (తాజా వస్తువులు)' : '2. తాజా వస్తువులు', kamyamuSamagri.fresh),
        '',
        formatGroup(isEn ? '3. Items to Arrange at Home (ఇంట్లో సమకూర్చేవి)' : '3. ఇంట్లో సమకూర్చేవి', kamyamuSamagri.home)
      ].join('\n');
    }
    return REQUIRED_SAMAGRI_ITEMS.map(
      (i, idx) => `${idx + 1}. ${i.itemEn} - ${i.qty}`
    ).join('\n');
  };

  const handleShareSamagri = () => {
    const listText = buildSamagriListText();
    const shareMessage = [
      `*🚩 Srivari Dasudu - Required Pooja Samagri List*`,
      `*Ceremony:* ${serviceName || 'Sacred Homam'}`,
      '',
      listText,
      '',
      '*(Note: Acharyulu Garu will provide copper homa kundam, kalasam, and primary puja vessels)*',
      '',
      'Adhyatmika Kuteer • Srivari Dasudu'
    ].join('\n');

    if (navigator.share) {
      navigator
        .share({
          title: `Required Pooja Samagri List - ${serviceName || 'Homam'}`,
          text: shareMessage
        })
        .catch(() => {
          window.open(
            `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`,
            '_blank'
          );
        });
    } else {
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`,
        '_blank'
      );
    }
  };

  const openUpiApp = () => {
    const link = buildUpiPayLink({
      amount,
      note: `${serviceName} - ${formData.name}`
    });
    window.location.href = link;
    setPaymentStatus('upi-opened');
  };

  const handleRazorpayPay = async () => {
    setPaying(true);
    try {
      if (!razorpayKey) {
        setPaymentStatus('razorpay-missing');
        setPaying(false);
        return;
      }
      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setPaymentStatus('razorpay-failed');
        setPaying(false);
        return;
      }

      const options = {
        key: razorpayKey,
        amount: amount * 100,
        currency: 'INR',
        name: KAMYAMU_PAYMENT.merchantName,
        description: serviceName,
        prefill: {
          name: formData.name,
          contact: formData.phone
        },
        notes: {
          ceremony: serviceName,
          samagri: formData.samagriMode
        },
        theme: { color: '#073B2A' },
        handler: async (resp) => {
          await recordPaymentSubmission({
            category,
            pricingType,
            havanamId,
            serviceName,
            devoteeName: formData.name,
            phone: formData.phone,
            serviceDate: formData.date,
            samagriMode: isKamyamu ? samagriLabel : '',
            notes: formData.notes,
            amount,
            paymentMethod: 'card',
            transactionRef: resp?.razorpay_payment_id || ''
          });
          setPaymentStatus('paid');
          await finishBooking(
            isEn
              ? `Razorpay Paid ${amountLabel}`
              : `Razorpay చెల్లింపు ${amountLabel}`
          );
        },
        modal: {
          ondismiss: () => setPaying(false)
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } finally {
      setPaying(false);
    }
  };

  const confirmAfterManualPay = async () => {
    if (!screenshotFile) return;
    setUploadingProof(true);
    try {
      await recordPaymentSubmission({
        category,
        pricingType,
        havanamId,
        serviceName,
        devoteeName: formData.name,
        phone: formData.phone,
        serviceDate: formData.date,
        samagriMode: isKamyamu ? samagriLabel : '',
        notes: formData.notes,
        amount,
        paymentMethod: formData.paymentMethod,
        transactionRef: paymentRef,
        screenshotFile
      });
    } finally {
      setUploadingProof(false);
    }

    const refSuffix = paymentRef.trim() ? ` | Ref: ${paymentRef.trim()}` : '';
    const methodLabel =
      formData.paymentMethod === 'upi'
        ? isEn
          ? `UPI ${amountLabel} (Screenshot Uploaded${refSuffix})`
          : `UPI ${amountLabel} (స్క్రీన్‌షాట్ అప్‌లోడ్ చేయబడింది${refSuffix})`
        : formData.paymentMethod === 'bank'
          ? isEn
            ? `Bank Transfer ${amountLabel} (Screenshot Uploaded${refSuffix})`
            : `బ్యాంక్ బదిలీ ${amountLabel} (స్క్రీన్‌షాట్ అప్‌లోడ్ చేయబడింది${refSuffix})`
          : isEn
            ? `Card/Netbanking ${amountLabel}${refSuffix}`
            : `కార్డు/నెట్‌బ్యాంకింగ్ ${amountLabel}${refSuffix}`;
    setPaymentStatus('paid');
    await finishBooking(methodLabel);
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
    >
      <div className={`modal-dialog ${hasPayment ? 'booking-modal-wide' : ''}`}>
        <div className="dhead">
          <h3 id="modalTitle">
            {step === 'payment' ? t('booking.paymentTitle') : t('booking.title')}
          </h3>
          <button type="button" className="ib" aria-label={t('booking.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        {hasPayment && !submitted && (
          <div className="booking-steps" aria-hidden="true">
            <span className={step === 'details' ? 'is-active' : 'is-done'}>1. {t('booking.stepDetails')}</span>
            <span className="booking-steps-sep">→</span>
            <span className={step === 'payment' ? 'is-active' : ''}>2. {t('booking.stepPayment')}</span>
          </div>
        )}

        {submitted ? (
          <div className="dbody done">
            <div className="tick">✓</div>
            <h3 className="booking-success-title">{t('booking.ready')}</h3>
            <p className="booking-success-text">{summary}</p>
            {isOnRequest && (
              <div className="booking-paid-badge">
                {isEn
                  ? '✓ Request sent to Admin automatically — no upfront payment needed'
                  : '✓ అభ్యర్థన అడ్మిన్‌కు స్వయంచాలకంగా పంపబడింది — ముందస్తు చెల్లింపు అవసరం లేదు'}
              </div>
            )}
            {hasPayment && (
              <div className="booking-paid-badge">
                {paymentStatus === 'paid'
                  ? isSamuhika
                    ? isEn
                      ? '✓ Payment recorded & Havanam seat booked'
                      : '✓ చెల్లింపు నమోదైంది & హవనం సీటు బుక్ అయింది'
                    : t('booking.paymentSuccess')
                  : t('booking.paymentPendingVerify')}
              </div>
            )}
            <div className="booking-success-actions">
              <a
                className="btn primary btn-full booking-wa-btn"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('booking.openWa')}
              </a>
              <button
                type="button"
                className="btn ghost btn-full booking-copy-btn"
                onClick={() => handleCopy('summary', summary)}
              >
                {copied === 'summary' ? t('contact.copied') : t('booking.copy')}
              </button>
            </div>
          </div>
        ) : step === 'payment' ? (
          <div className="dbody booking-payment-body">
            <div className="booking-order-card">
              <div className="booking-order-row">
                <span>{t('booking.msgCeremony')}</span>
                <strong>{serviceName}</strong>
              </div>
              {isSamuhika && formData.date && (
                <div className="booking-order-row">
                  <span>{t('booking.msgDate')}</span>
                  <strong>{formatHavanamDate(formData.date, isEn ? 'en-IN' : 'te-IN')}</strong>
                </div>
              )}
              {isKamyamu && (
                <div className="booking-order-row">
                  <span>{t('booking.msgSamagri')}</span>
                  <strong>{samagriLabel}</strong>
                </div>
              )}
              <div className="booking-order-row booking-order-total">
                <span>{t('booking.selectedAmount')}</span>
                <strong>{amountLabel}</strong>
              </div>
            </div>

            <div className="booking-pay-methods" role="tablist">
              {[
                { id: 'upi', label: t('booking.payUpi') },
                { id: 'card', label: t('booking.payCard') },
                { id: 'bank', label: t('booking.payBank') }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={formData.paymentMethod === m.id}
                  className={`booking-pay-chip ${formData.paymentMethod === m.id ? 'is-active' : ''}`}
                  onClick={() => setFormData((p) => ({ ...p, paymentMethod: m.id }))}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {formData.paymentMethod === 'upi' && (
              <div className="booking-pay-panel">
                <p className="booking-pay-lead">{t('booking.upiLead')}</p>
                <PhonePeQrCard
                  isEn={isEn}
                  amountLabel={amountLabel}
                  upiId={KAMYAMU_PAYMENT.upiId}
                  onCopyUpi={() => handleCopy('upi', KAMYAMU_PAYMENT.upiId)}
                  copiedUpi={copied === 'upi'}
                  onOpenUpiApp={openUpiApp}
                />
                <p className="booking-pay-hint">{t('booking.upiHint')}</p>
              </div>
            )}

            {formData.paymentMethod === 'card' && (
              <div className="booking-pay-panel">
                <p className="booking-pay-lead">{t('booking.cardLead')}</p>
                <div className="booking-secure-row">
                  <span>🔒</span>
                  <span>{t('booking.secureCheckout')}</span>
                </div>
                <div className="booking-amount-hero">{amountLabel}</div>
                <button
                  type="button"
                  className="btn primary btn-full"
                  disabled={paying}
                  onClick={handleRazorpayPay}
                >
                  {paying ? t('common.loading') : t('booking.payRazorpay')}
                </button>
                {!razorpayKey && (
                  <p className="booking-pay-hint">{t('booking.razorpaySetup')}</p>
                )}
                {paymentStatus === 'razorpay-missing' && (
                  <p className="booking-pay-warn">{t('booking.razorpaySetup')}</p>
                )}
              </div>
            )}

            {formData.paymentMethod === 'bank' && (
              <div className="booking-pay-panel">
                <p className="booking-pay-lead">{t('booking.bankLead')}</p>
                <div className="booking-bank-list">
                  {[
                    { k: 'name', label: t('booking.bankAccountName'), v: KAMYAMU_PAYMENT.bank.accountName },
                    { k: 'bank', label: t('booking.bankName'), v: KAMYAMU_PAYMENT.bank.bankName },
                    { k: 'ac', label: t('booking.bankAccountNo'), v: KAMYAMU_PAYMENT.bank.accountNumber },
                    { k: 'ifsc', label: 'IFSC', v: KAMYAMU_PAYMENT.bank.ifsc }
                  ].map((row) => (
                    <div className="booking-upi-box" key={row.k}>
                      <div>
                        <span className="detail-title">{row.label}</span>
                        <div className="detail-value">{row.v}</div>
                      </div>
                      <button
                        type="button"
                        className="contact-copy-btn"
                        onClick={() => handleCopy(row.k, row.v)}
                      >
                        {copied === row.k ? t('contact.copied') : t('contact.copy')}
                      </button>
                    </div>
                  ))}
                </div>
                <div className="booking-amount-hero">{amountLabel}</div>
              </div>
            )}

            {formData.paymentMethod !== 'card' && (
              <PaymentScreenshotProofBox
                isEn={isEn}
                amountLabel={amountLabel}
                screenshotFile={screenshotFile}
                onScreenshotChange={setScreenshotFile}
                transactionRef={paymentRef}
                onTransactionRefChange={setPaymentRef}
                confirmed={paymentDoneChecked}
                onConfirmedChange={setPaymentDoneChecked}
                requireScreenshot={true}
              />
            )}

            <div className="booking-pay-actions">
              <button type="button" className="btn ghost" onClick={() => setStep('details')}>
                {t('booking.backDetails')}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={
                  uploadingProof ||
                  (formData.paymentMethod !== 'card' && (!paymentDoneChecked || !screenshotFile))
                }
                onClick={confirmAfterManualPay}
              >
                {uploadingProof
                  ? isEn ? 'Submitting Proof...' : 'స్క్రీన్‌షాట్ అప్‌లోడ్ అవుతోంది...'
                  : t('booking.iHavePaid')}
              </button>
            </div>
          </div>
        ) : (
          <form className="dbody" onSubmit={handleDetailsContinue}>
            <div className="sel">
              <span>🪔</span>
              <span>{serviceName}</span>
            </div>

            <label>
              {t('booking.name')}
              <input
                name="name"
                required
                placeholder={t('booking.namePh')}
                autoComplete="name"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              />
            </label>

            <label>
              {t('booking.phone')}
              <input
                name="phone"
                type="tel"
                required
                placeholder="+91 90141 59790"
                autoComplete="tel"
                value={formData.phone}
                onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
              />
            </label>

            {!isSamuhika ? (
              <label>
                {t('booking.date')}
                <input
                  name="date"
                  type="date"
                  required
                  min={todayStr}
                  value={formData.date}
                  onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                />
              </label>
            ) : (
              <label>
                {isEn ? 'Select Upcoming Havanam Date' : 'రాబోయే హవన తేదీని ఎంచుకోండి'}
                {upcomingMonthGroups.length > 0 ? (
                  <select
                    name="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px solid #DCCB9B',
                      background: '#FFFDF8',
                      color: '#073B2A',
                      fontWeight: 600,
                      fontSize: '0.95rem',
                      marginTop: 4
                    }}
                  >
                    <option value="">
                      {isEn ? '-- Choose an upcoming date --' : '-- రాబోయే తేదీని ఎంచుకోండి --'}
                    </option>
                    {upcomingHavanamDates.map((iso) => (
                      <option key={iso} value={iso}>
                        {formatHavanamDate(iso, isEn ? 'en-IN' : 'te-IN')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div style={{ padding: '10px 12px', marginTop: 4, background: '#FFF8E9', border: '1px dashed #C9972D', borderRadius: 8, fontSize: '0.86rem', color: '#7A540E', fontWeight: 600 }}>
                    {isEn
                      ? 'Dates are not open yet for this Havanam. Booking and payment will open once the priest schedules upcoming dates.'
                      : 'ఈ హవనానికి తేదీలు ఇంకా తెరవబడలేదు. ఆచార్యులు రాబోయే తేదీలు ప్రకటించిన తర్వాత బుకింగ్ మరియు చెల్లింపు ప్రారంభమవుతుంది.'}
                  </div>
                )}
              </label>
            )}

            {isSamuhika && samuhikaSlots && samuhikaSlots.remaining > 0 && (
              <div
                className={`booking-slot-status ${samuhikaSlots.booked > 0 ? 'is-filling' : ''}`}
                role="status"
              >
                <span className="slot-dot" aria-hidden="true" />
                {samuhikaSlots.booked > 0
                  ? isEn
                    ? `Slots are filling fast · ${samuhikaSlots.remaining} left`
                    : `స్లాట్లు వేగంగా భర్తీ అవుతున్నాయి · ${samuhikaSlots.remaining} మిగిలాయి`
                  : isEn
                    ? `${samuhikaSlots.remaining} slots left`
                    : `${samuhikaSlots.remaining} స్లాట్లు మిగిలాయి`}
              </div>
            )}

            {isSamuhika && (
              <div className="booking-samuhika-note">
                <span className="samuhika-note-label">{isEn ? 'Note: ' : 'గమనిక: '}</span>
                <span className="samuhika-note-text">
                  {isEn
                    ? 'Devotees are kindly requested to visit Adhyatmika Kuteer and attend the session in person. Only two persons are permitted.'
                    : 'భక్తులు ఆధ్యాత్మిక కుటీరాన్ని సందర్శించి ప్రత్యక్షంగా పాల్గొనవలసిందిగా మనవి. ఇద్దరు వ్యక్తులకు మాత్రమే అనుమతి కలదు.'}
                </span>
              </div>
            )}

            {isKamyamu && (
              <>
                <fieldset className="booking-fieldset">
                  <legend>{t('booking.samagriLegend')}</legend>
                  <div className="muh-checkbox-grid booking-option-grid">
                    {samagriModes.map((option) => {
                      const checked = formData.samagriMode === option.id;
                      const inputId = `booking-samagri-${option.id}`;
                      return (
                        <label
                          key={option.id}
                          htmlFor={inputId}
                          className={`muh-checkbox-card ${checked ? 'is-selected' : ''}`}
                        >
                          <div className="muh-checkbox-card-top">
                            <span className="muh-option-label">
                              {isEn ? option.kickerEn : option.kickerTe}
                            </span>
                            <input
                              id={inputId}
                              type="checkbox"
                              className="sr-only-checkbox"
                              checked={checked}
                              onChange={() =>
                                setFormData((prev) => ({ ...prev, samagriMode: option.id }))
                              }
                            />
                            <div
                              className={`muh-checkbox-box ${checked ? 'is-checked' : ''}`}
                              aria-hidden="true"
                            >
                              {checked && <span>✓</span>}
                            </div>
                          </div>

                          <div className="muh-checkbox-body">
                            <strong className="muh-checkbox-title">
                              {isEn ? option.titleEn : option.titleTe}
                            </strong>
                            <p className="muh-checkbox-desc">
                              {isEn ? option.descEn : option.descTe}
                            </p>

                            {option.id === 'without' && (
                              <button
                                type="button"
                                className="btn-get-samagri"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setShowSamagriModal(true);
                                }}
                              >
                                <span className="samagri-btn-icon" aria-hidden="true">📋</span>
                                <span>
                                  {isEn
                                    ? 'Click here to get required pooja samagri'
                                    : 'కావలసిన పూజా సామగ్రి వివరాలు ఇక్కడ చూడండి'}
                                </span>
                              </button>
                            )}

                            <div className="booking-card-price-row">
                              <div className="booking-card-price">
                                {isKamyamuOnRequest
                                  ? isEn
                                    ? 'On Request'
                                    : 'అభ్యర్థన మేరకు'
                                  : formatInr(option.amount)}
                              </div>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  <div className="muh-priest-note" role="status">
                    {isEn ? activeSamagri.noteEn : activeSamagri.noteTe}
                  </div>
                </fieldset>

                <div className="booking-amount-strip" role="status">
                  <div>
                    <span className="booking-amount-label">{t('booking.selectedAmount')}</span>
                    <strong className="booking-amount-value">
                      {isKamyamuOnRequest
                        ? isEn
                          ? 'On Request'
                          : 'అభ్యర్థన మేరకు'
                        : amountLabel}
                    </strong>
                  </div>
                  <span className="booking-amount-note">
                    {isKamyamuOnRequest
                      ? isEn
                        ? 'No payment required — Request goes directly to Admin'
                        : 'చెల్లింపు అవసరం లేదు — అభ్యర్థన నేరుగా అడ్మిన్‌కు వెళ్తుంది'
                      : formData.samagriMode === 'with'
                        ? t('booking.priceWithSamagri')
                        : t('booking.priceWithoutSamagri')}
                  </span>
                </div>
              </>
            )}

            <label>
              {t('booking.notes')}
              <textarea
                name="notes"
                rows="3"
                placeholder={t('booking.notesPh')}
                value={formData.notes}
                onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
              />
            </label>

            {isOnRequest && !isKamyamu && (
              <div className="booking-order-card" style={{ marginBottom: 12 }}>
                <div className="booking-order-row booking-order-total">
                  <span>{isEn ? 'Dakshina / Fee' : 'సేవా రుసుము'}</span>
                  <strong>{isEn ? 'On Request' : 'అభ్యర్థన మేరకు'}</strong>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#4F6354', marginTop: 4 }}>
                  {isEn
                    ? 'No upfront payment needed — your request will be sent directly to Admin.'
                    : 'ముందస్తు చెల్లింపు అవసరం లేదు — మీ అభ్యర్థన నేరుగా అడ్మిన్‌కు వెళ్తుంది.'}
                </div>
              </div>
            )}

            {isFixedPrice && (
              <div className="booking-order-card" style={{ marginBottom: 12 }}>
                <div className="booking-order-row booking-order-total">
                  <span>{isEn ? 'Service Fee' : 'సేవా రుసుము'}</span>
                  <strong>{amountLabel}</strong>
                </div>
              </div>
            )}

            <button
              className="btn primary btn-full booking-submit-btn"
              type="submit"
              disabled={Boolean(isSamuhika && (samuhikaSlots?.isFull || !hasSamuhikaDates)) || submittingRequest}
            >
              {isSamuhika && !hasSamuhikaDates
                ? isEn
                  ? 'Dates Not Open Yet'
                  : 'తేదీలు ఇంకా తెరవబడలేదు'
                : isOnRequest
                ? submittingRequest
                  ? isEn
                    ? 'Sending Request...'
                    : 'అభ్యర్థన పంపబడుతోంది...'
                  : isEn
                    ? 'Send Request to Admin'
                    : 'అడ్మిన్‌కు అభ్యర్థన పంపండి'
                : hasPayment
                  ? isFixedPrice
                    ? isEn
                      ? `Proceed to Payment (${amountLabel})`
                      : `చెల్లింపుకు వెళ్లండి (${amountLabel})`
                    : t('booking.continuePayment')
                  : isSamuhika
                    ? isEn
                      ? 'Confirm Seat Booking'
                      : 'సీటు బుకింగ్ నిర్ధారించండి'
                    : t('booking.confirm')}
            </button>
          </form>
        )}
      </div>

      {/* Required Pooja Samagri Checklist Popup */}
      {showSamagriModal && (
        <div
          className="samagri-popup-backdrop"
          onClick={() => setShowSamagriModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="samagri-popup-heading"
        >
          <div className="samagri-popup-card" onClick={(e) => e.stopPropagation()}>
            <div className="samagri-popup-header">
              <div className="samagri-popup-title">
                <span aria-hidden="true">📋</span>
                <h4 id="samagri-popup-heading">
                  {isEn ? 'Required Pooja Samagri List' : 'కావలసిన పూజా సామగ్రి వివరాలు'}
                </h4>
              </div>
              <button
                type="button"
                className="samagri-popup-close"
                onClick={() => setShowSamagriModal(false)}
                aria-label="Close list"
              >
                ✕
              </button>
            </div>

            <div className="samagri-popup-body">
              <p className="samagri-popup-intro">
                {isEn
                  ? `Standard authentic items required for ${serviceName || 'Sacred Homam'}. Please arrange these sacred items before the ceremony:`
                  : `${serviceName || 'పవిత్ర హోమం'} కొరకు కావలసిన సంప్రదాయ పూజా సామగ్రి. దయచేసి పూజా ప్రారంభానికి ముందే వీటిని సిద్ధం చేసుకోగలరు:`}
              </p>

              {isKamyamu && kamyamuSamagri ? (
                <div className="samagri-pdf-sections">
                  <div className="samagri-pdf-group">
                    <h5 style={{ margin: '8px 0', color: '#073B2A', fontSize: '0.95rem' }}>
                      {isEn ? '1. Main Pooja & Homa Items' : '1. ప్రధాన పూజా & హోమ సామగ్రి'}
                    </h5>
                    <ul className="samagri-items-checklist">
                      {kamyamuSamagri.main.map((item, idx) => (
                        <li key={`m-${idx}`} className="samagri-item-row">
                          <span className="samagri-item-bullet" aria-hidden="true">✦</span>
                          <span className="samagri-item-name">
                            {isEn ? `${item.nameEn} (${item.nameTe})` : item.nameTe}
                          </span>
                          <span className="samagri-item-qty">{item.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="samagri-pdf-group">
                    <h5 style={{ margin: '14px 0 8px', color: '#073B2A', fontSize: '0.95rem' }}>
                      {isEn ? '2. Fresh Items (తాజా వస్తువులు)' : '2. తాజా వస్తువులు'}
                    </h5>
                    <ul className="samagri-items-checklist">
                      {kamyamuSamagri.fresh.map((item, idx) => (
                        <li key={`f-${idx}`} className="samagri-item-row">
                          <span className="samagri-item-bullet" aria-hidden="true">✦</span>
                          <span className="samagri-item-name">
                            {isEn ? `${item.nameEn} (${item.nameTe})` : item.nameTe}
                          </span>
                          <span className="samagri-item-qty">{item.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="samagri-pdf-group">
                    <h5 style={{ margin: '14px 0 8px', color: '#073B2A', fontSize: '0.95rem' }}>
                      {isEn ? '3. Items to Arrange at Home (ఇంట్లో సమకూర్చేవి)' : '3. ఇంట్లో సమకూర్చేవి'}
                    </h5>
                    <ul className="samagri-items-checklist">
                      {kamyamuSamagri.home.map((item, idx) => (
                        <li key={`h-${idx}`} className="samagri-item-row">
                          <span className="samagri-item-bullet" aria-hidden="true">✦</span>
                          <span className="samagri-item-name">
                            {isEn ? `${item.nameEn} (${item.nameTe})` : item.nameTe}
                          </span>
                          <span className="samagri-item-qty">{item.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <ul className="samagri-items-checklist">
                  {REQUIRED_SAMAGRI_ITEMS.map((item, idx) => (
                    <li key={idx} className="samagri-item-row">
                      <span className="samagri-item-bullet" aria-hidden="true">✦</span>
                      <span className="samagri-item-name">{item.itemEn}</span>
                      <span className="samagri-item-qty">{item.qty}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="samagri-popup-note">
                <span aria-hidden="true">ℹ️</span>
                <span>
                  {isEn
                    ? 'Note: Acharyulu Garu will provide copper homa kundam, kalasam, and primary puja vessels at the venue.'
                    : 'గమనిక: హోమ కుండం, కలశం మరియు ప్రధాన పూజా పాత్రలను ఆచార్యుల వారే తీసుకొస్తారు.'}
                </span>
              </div>
            </div>

            <div className="samagri-popup-footer">
              <div className="samagri-footer-left">
                <button
                  type="button"
                  className="btn ghost samagri-copy-btn"
                  onClick={() => {
                    const listText = buildSamagriListText();
                    navigator.clipboard?.writeText(listText);
                    setCopied('samagri');
                    setTimeout(() => setCopied(''), 2500);
                  }}
                >
                  {copied === 'samagri'
                    ? (isEn ? '✓ Copied' : '✓ కాపీ చేయబడింది')
                    : (isEn ? '📄 Copy List' : '📄 జాబితా కాపీ చేయండి')}
                </button>

                <button
                  type="button"
                  className="btn ghost samagri-share-wa-btn"
                  onClick={handleShareSamagri}
                  title={isEn ? 'Share list via WhatsApp or device apps' : 'వాట్సాప్‌లో జాబితాను షేర్ చేయండి'}
                >
                  <span aria-hidden="true">💬</span>
                  <span>{isEn ? 'Share List' : 'షేర్ చేయండి'}</span>
                </button>
              </div>

              <button
                type="button"
                className="btn primary samagri-done-btn"
                onClick={() => setShowSamagriModal(false)}
              >
                {isEn ? 'Done & Return' : 'పూర్తయింది'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
