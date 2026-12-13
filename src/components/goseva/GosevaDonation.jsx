import React, { useState } from 'react';
import LotusDivider from '../LotusDivider';
import { DONATION_AMOUNTS, GOSEVA_CONTACT_INFO } from '../../data/gosevaData';
import { validateDevoteeFields, buildGosevaWhatsAppUrl } from './gosevaHelpers';
import { PhonePeQrCard, PaymentScreenshotProofBox } from '../PaymentQrProofBox';
import { recordPaymentSubmission } from '../../utils/paymentService';

export default function GosevaDonation({ isEn }) {
  const [selectedOption, setSelectedOption] = useState('501');
  const [customAmount, setCustomAmount] = useState('');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    gotram: ''
  });
  const [errors, setErrors] = useState({});
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveAmount =
    selectedOption === 'custom' ? Number(customAmount) || 0 : Number(selectedOption);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleAmountChip = (optId) => {
    setSelectedOption(optId);
    if (optId !== 'custom') {
      setCustomAmount('');
    }
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: '' }));
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(GOSEVA_CONTACT_INFO.upiIdPlaceholder);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleDonateSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateDevoteeFields(form, { isEn, requireEmail: false });
    if (!effectiveAmount || effectiveAmount < 11) {
      nextErrors.amount = isEn
        ? 'Please select an amount or enter a valid custom amount (minimum ₹11).'
        : 'దయచేసి విరాళ మొత్తాన్ని ఎంచుకోండి లేదా కనీసం ₹11 నమోదు చేయండి.';
    }
    if (!screenshotFile) {
      nextErrors.screenshot = isEn
        ? 'Please scan the PhonePe QR and upload your payment screenshot.'
        : 'దయచేసి PhonePe QR స్కాన్ చేసి చెల్లింపు స్క్రీన్‌షాట్ అప్‌లోడ్ చేయండి.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await recordPaymentSubmission({
        category: 'goseva',
        serviceName: 'Go Seva Donation',
        devoteeName: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        notes: form.gotram.trim(),
        amount: effectiveAmount,
        paymentMethod: 'upi',
        transactionRef,
        screenshotFile
      });
    } finally {
      setSubmitting(false);
    }

    setSubmittedRecord({
      amount: effectiveAmount,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      gotram: form.gotram.trim(),
      transactionRef: transactionRef.trim()
    });
  };

  const waUrl = submittedRecord
    ? buildGosevaWhatsAppUrl([
        '*Go Seva Donation Inquiry — Srivari Dasudu*',
        `Amount: ₹${submittedRecord.amount.toLocaleString('en-IN')}`,
        `Donor Name: ${submittedRecord.name}`,
        `Mobile: ${submittedRecord.phone}`,
        submittedRecord.email ? `Email: ${submittedRecord.email}` : '',
        submittedRecord.gotram ? `Gotra / Purpose: ${submittedRecord.gotram}` : ''
      ])
    : '#';

  return (
    <section
      id="goseva-donate"
      className="goseva-section goseva-donate-section"
      aria-labelledby="donation-heading"
    >
      <div className="goseva-container">
        <div className="goseva-section-header">
          <div className="goseva-sec-eyebrow">
            <span aria-hidden="true">✦</span>
            <span>{isEn ? 'SACRED GO SEVA CONTRIBUTION' : 'పవిత్ర గోసేవ విరాళం'}</span>
            <span aria-hidden="true">✦</span>
          </div>
          <h2 id="donation-heading" className="goseva-sec-heading">
            {isEn ? 'Support Go Seva Through Donations' : 'విరాళాల ద్వారా గోసేవకు సహకరించండి'}
          </h2>
          <LotusDivider />
          <p className="goseva-sec-sub">
            {isEn
              ? 'Your generous contribution helps provide nutritious food, medical treatment and safe shelter for cows.'
              : 'మీ ఉదార విరాళం గోవులకు పోషకాహారం, వైద్య చికిత్స మరియు సురక్షిత ఆశ్రయాన్ని అందించడంలో సహాయపడుతుంది.'}
          </p>
        </div>

        <div className="goseva-donate-layout">
          <div className="goseva-donate-form-card">
            <span className="card-corner corner-tl" aria-hidden="true" />
            <span className="card-corner corner-tr" aria-hidden="true" />
            <span className="card-corner corner-bl" aria-hidden="true" />
            <span className="card-corner corner-br" aria-hidden="true" />

            {!submittedRecord ? (
              <form onSubmit={handleDonateSubmit} noValidate className="goseva-form-stack">
                <div>
                  <span className="form-field-label">
                    {isEn ? 'Select Donation Amount *' : 'విరాళ మొత్తాన్ని ఎంచుకోండి *'}
                  </span>
                  <div className="goseva-amount-grid">
                    {DONATION_AMOUNTS.map((opt) => {
                      const active = selectedOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`goseva-amt-btn ${active ? 'active' : ''}`}
                          onClick={() => handleAmountChip(opt.id)}
                          aria-pressed={active}
                        >
                          <strong>{opt.label}</strong>
                          <span>{isEn ? opt.noteEn : opt.noteTe}</span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption === 'custom' && (
                    <div className="custom-amt-input-wrap goseva-custom-wrap">
                      <span className="currency-prefix">₹</span>
                      <input
                        type="number"
                        min="11"
                        name="customAmount"
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          if (errors.amount) setErrors((prev) => ({ ...prev, amount: '' }));
                        }}
                        placeholder={isEn ? 'Enter custom amount (e.g. 2500)' : 'విరాళ మొత్తం నమోదు చేయండి'}
                        className="form-input custom-amt-input"
                        aria-label="Custom Donation Amount"
                      />
                    </div>
                  )}
                  {errors.amount && <p className="goseva-field-error">{errors.amount}</p>}
                </div>

                <div className="form-grid-two">
                  <div>
                    <label htmlFor="donate-name" className="form-field-label">
                      {isEn ? 'Full Name *' : 'పూర్తి పేరు *'}
                    </label>
                    <input
                      id="donate-name"
                      type="text"
                      name="name"
                      value={form.name}
                      onChange={handleFieldChange}
                      placeholder={isEn ? 'Enter your name' : 'మీ పేరు'}
                      className="form-input"
                      required
                    />
                    {errors.name && <p className="goseva-field-error">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="donate-phone" className="form-field-label">
                      {isEn ? 'Mobile Number *' : 'మొబైల్ నంబర్ *'}
                    </label>
                    <input
                      id="donate-phone"
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleFieldChange}
                      placeholder="+91 90141 59790"
                      className="form-input"
                      required
                    />
                    {errors.phone && <p className="goseva-field-error">{errors.phone}</p>}
                  </div>
                </div>

                <div className="form-grid-two">
                  <div>
                    <label htmlFor="donate-email" className="form-field-label">
                      {isEn ? 'Email Address (Optional)' : 'ఈమెయిల్ (ఐచ్ఛికం)'}
                    </label>
                    <input
                      id="donate-email"
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleFieldChange}
                      placeholder="devotee@example.com"
                      className="form-input"
                    />
                    {errors.email && <p className="goseva-field-error">{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="donate-gotram" className="form-field-label">
                      {isEn ? 'Gotra / Sankalpam (Optional)' : 'గోత్రం / సంకల్పం (ఐచ్ఛికం)'}
                    </label>
                    <input
                      id="donate-gotram"
                      type="text"
                      name="gotram"
                      value={form.gotram}
                      onChange={handleFieldChange}
                      placeholder={isEn ? 'e.g. Kashyapa Gotram' : 'ఉదా. కశ్యప గోత్రం'}
                      className="form-input"
                    />
                  </div>
                </div>

                <PaymentScreenshotProofBox
                  isEn={isEn}
                  amountLabel={effectiveAmount ? `₹${effectiveAmount.toLocaleString('en-IN')}` : ''}
                  screenshotFile={screenshotFile}
                  onScreenshotChange={(file) => {
                    setScreenshotFile(file);
                    if (errors.screenshot) setErrors((prev) => ({ ...prev, screenshot: '' }));
                  }}
                  transactionRef={transactionRef}
                  onTransactionRefChange={setTransactionRef}
                  requireScreenshot={true}
                  showCheckbox={false}
                />
                {errors.screenshot && <p className="goseva-field-error">{errors.screenshot}</p>}

                <button type="submit" className="btn primary form-submit-btn" disabled={submitting}>
                  {submitting
                    ? isEn ? 'Submitting Proof...' : 'అప్‌లోడ్ అవుతోంది...'
                    : isEn
                      ? `Submit Donation Proof${effectiveAmount ? ` (₹${effectiveAmount.toLocaleString('en-IN')})` : ''}`
                      : `విరాళం స్క్రీన్‌షాట్ సమర్పించండి${effectiveAmount ? ` (₹${effectiveAmount.toLocaleString('en-IN')})` : ''}`}
                </button>
              </form>
            ) : (
              <div className="form-success-box">
                <div className="success-icon" aria-hidden="true">✓</div>
                <h3 className="success-heading">
                  {isEn ? 'Donation Pledge Prepared' : 'విరాళ వివరాలు సిద్ధంగా ఉన్నాయి'}
                </h3>
                <p className="success-para">
                  {isEn
                    ? `Thank you, ${submittedRecord.name}. Your Go Seva offering of ₹${submittedRecord.amount.toLocaleString('en-IN')} is ready. You can complete transfer via the UPI QR placeholder or coordinate directly via WhatsApp.`
                    : `ధన్యవాదాలు ${submittedRecord.name}. మీ ₹${submittedRecord.amount.toLocaleString('en-IN')} గోసేవ విరాళ వివరాలు సిద్ధంగా ఉన్నాయి.`}
                </p>
                <div className="success-actions">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn primary"
                  >
                    {isEn ? 'Confirm via WhatsApp' : 'వాట్సాప్‌లో నిర్ధారించండి'}
                  </a>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setSubmittedRecord(null)}
                  >
                    {isEn ? 'Modify Donation' : 'వివరాలు మార్చండి'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="goseva-upi-panel" aria-label="UPI QR Code and Payment Details">
            <div className="goseva-upi-badge">
              {isEn ? 'OFFICIAL PHONEPE QR' : 'అధికారిక PhonePe QR కోడ్'}
            </div>
            <h3 className="goseva-upi-title">
              {isEn ? 'Scan & Offer via PhonePe / UPI' : 'PhonePe / UPI ద్వారా స్కాన్ చేసి సహకరించండి'}
            </h3>
            <PhonePeQrCard
              compact
              isEn={isEn}
              amountLabel={effectiveAmount ? `₹${effectiveAmount.toLocaleString('en-IN')}` : ''}
              upiId={GOSEVA_CONTACT_INFO.upiIdPlaceholder}
              onCopyUpi={handleCopyUpi}
              copiedUpi={copiedUpi}
            />
            <ul className="goseva-upi-notes">
              <li>
                {isEn
                  ? 'Scan the QR with PhonePe, GPay, or Paytm, then upload the payment screenshot in the form.'
                  : 'PhonePe, GPay లేదా Paytm ద్వారా స్కాన్ చేసి, ఫారంలో చెల్లింపు స్క్రీన్‌షాట్ అప్‌లోడ్ చేయండి.'}
              </li>
              <li>
                {isEn
                  ? 'All uploaded payment screenshots are reviewed in the Admin Panel.'
                  : 'అప్‌లోడ్ చేసిన చెల్లింపు స్క్రీన్‌షాట్లు అడ్మిన్ ప్యానెల్‌లో పరిశీలించబడతాయి.'}
              </li>
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

