// Shared Payment Proof & Category Persistence Service (Cloudflare D1/R2 + localStorage fallback)
import {
  getPayments,
  savePayment,
  deletePayment,
  uploadImage,
  isCloudflareConfigured
} from './adminDataService';
import { sendWeb3FormsEmail } from './emailService';

export const PAYMENTS_STORAGE_KEY = 'srivari_payments';
export const PHONEPE_QR_IMAGE = '/images/phonepe-qr.jpg';
export const PHONEPE_MERCHANT_LABEL = 'MS SRIVARI DASUDU';

export const PAYMENT_CATEGORIES = [
  { id: 'kamyamu', labelEn: 'Kamyamu Homams', labelTe: 'కామ్య హోమాలు', icon: '🔥' },
  { id: 'smartam', labelEn: 'Smartam Functions', labelTe: 'స్మార్త కార్యాలు', icon: '📿' },
  { id: 'muhurtham', labelEn: 'Muhurtham', labelTe: 'శుభ ముహూర్తాలు', icon: '🗓️' },
  { id: 'pitru-seva', labelEn: 'Pitru Seva', labelTe: 'పితృ సేవ', icon: '🕯️' },
  { id: 'samuhika', labelEn: 'Samuhika Havanalu', labelTe: 'సామూహిక హవనాలు', icon: '🪔' },
  { id: 'goseva', labelEn: 'Gouseva', labelTe: 'గోసేవ', icon: '🐄' },
  { id: 'remedies', labelEn: 'Remedies', labelTe: 'పరిహారాలు', icon: '💊' },
  { id: 'general', labelEn: 'General Seva', labelTe: 'సాధారణ సేవ', icon: '🙏' }
];

const VALID_CATEGORY_IDS = new Set(PAYMENT_CATEGORIES.map((c) => c.id));

export function inferPaymentCategory({ category, pricingType, serviceName = '', havanamId = null } = {}) {
  if (category && VALID_CATEGORY_IDS.has(category)) return category;
  if (pricingType === 'kamyamu') return 'kamyamu';
  if (pricingType === 'samuhika' || havanamId) return 'samuhika';

  const s = String(serviceName || '').toLowerCase();
  if (s.includes('muhurtham') || s.includes('ముహూర్తం')) return 'muhurtham';
  if (s.includes('pitru') || s.includes('taddinam') || s.includes('shraddha') || s.includes('పితృ') || s.includes('తద్దినం')) return 'pitru-seva';
  if (s.includes('smartam') || s.includes('స్మార్తం') || s.includes('gruha') || s.includes('upanayanam')) return 'smartam';
  if (s.includes('goseva') || s.includes('gouseva') || s.includes('go pooja') || s.includes('goshala') || s.includes('గోసేవ') || s.includes('గోపూజ')) return 'goseva';
  if (s.includes('remedy') || s.includes('pariharam') || s.includes('పరిహార')) return 'remedies';
  if (s.includes('homam') || s.includes('havanam') || s.includes('హోమం')) return 'kamyamu';
  return 'general';
}

export function getCategoryMeta(categoryId) {
  return PAYMENT_CATEGORIES.find((c) => c.id === categoryId) || PAYMENT_CATEGORIES[PAYMENT_CATEGORIES.length - 1];
}

export function getStoredPayments() {
  try {
    const raw = localStorage.getItem(PAYMENTS_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeStoredPayments(list) {
  try {
    localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('Could not persist payments to localStorage:', err?.message || err);
  }
  window.dispatchEvent(new Event('srivari-payments-updated'));
}

export async function syncPaymentsFromCloud() {
  const local = getStoredPayments();
  try {
    const cloud = await getPayments();
    if (Array.isArray(cloud) && cloud.length > 0) {
      const byId = new Map();
      local.forEach((p) => {
        if (p?.id) byId.set(p.id, p);
      });
      cloud.forEach((p) => {
        const id = p.id || p._id;
        if (id) byId.set(id, { ...p, id });
      });
      const merged = Array.from(byId.values()).sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      writeStoredPayments(merged);
      return merged;
    }
  } catch {
    // Fall back to local cache
  }
  return local;
}

export function compressScreenshotFile(file, maxDim = 960, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read screenshot file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadPaymentScreenshot(file) {
  if (!file) return '';
  if (isCloudflareConfigured()) {
    try {
      const safeName = String(file.name || 'payment-proof.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const url = await uploadImage(file, `payment-screenshots/${Date.now()}-${safeName}`);
      if (url) return url;
    } catch {
      // Fall back to compressed local image
    }
  }
  return compressScreenshotFile(file);
}

export async function recordPaymentSubmission({
  category,
  pricingType,
  havanamId = null,
  serviceName = '',
  devoteeName = '',
  phone = '',
  email = '',
  serviceDate = '',
  samagriMode = '',
  notes = '',
  amount = 0,
  paymentMethod = 'upi',
  transactionRef = '',
  screenshotFile = null,
  screenshotUrl = '',
  metadata = {}
}) {
  const resolvedScreenshot = screenshotUrl || (screenshotFile ? await uploadPaymentScreenshot(screenshotFile) : '');
  const resolvedCategory = inferPaymentCategory({ category, pricingType, serviceName, havanamId });
  const id = `pay-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const record = {
    id,
    category: resolvedCategory,
    serviceName: String(serviceName || '').trim(),
    devoteeName: String(devoteeName || '').trim(),
    phone: String(phone || '').trim(),
    email: String(email || '').trim(),
    serviceDate: String(serviceDate || '').trim(),
    samagriMode: String(samagriMode || '').trim(),
    notes: String(notes || '').trim(),
    amount: Math.max(0, Number(amount) || 0),
    paymentMethod: String(paymentMethod || 'upi'),
    transactionRef: String(transactionRef || '').trim(),
    screenshotUrl: resolvedScreenshot,
    status: 'pending',
    adminNote: '',
    metadata,
    createdAt: new Date().toISOString(),
    reviewedAt: ''
  };

  const current = getStoredPayments();
  const next = [record, ...current];
  writeStoredPayments(next);

  try {
    await savePayment(record.id, record);
  } catch (err) {
    console.warn('Cloudflare payment sync skipped, stored locally:', err?.message || err);
  }

  const catMeta = getCategoryMeta(record.category);
  sendWeb3FormsEmail({
    subject: `[Seva Booking] ${record.serviceName || catMeta.labelEn} — ${record.devoteeName || 'Devotee'}`,
    fromName: record.devoteeName || 'Srivari Dasudu Devotee',
    replyTo: record.email || undefined,
    fields: {
      Booking_ID: record.id,
      Category: catMeta.labelEn,
      Seva_Name: record.serviceName,
      Devotee_Name: record.devoteeName,
      Phone: record.phone,
      Email: record.email,
      Seva_Date: record.serviceDate,
      Amount_INR: record.amount > 0 ? `₹${record.amount}` : 'On Request',
      Payment_Method: record.paymentMethod,
      Transaction_Ref_UTR: record.transactionRef,
      Samagri_Option: record.samagriMode,
      Notes_Sankalpam: record.notes,
      Screenshot_URL:
        record.screenshotUrl && !record.screenshotUrl.startsWith('data:')
          ? record.screenshotUrl
          : record.screenshotUrl
            ? 'Uploaded (view in Admin Bookings Dashboard)'
            : ''
    }
  });

  return record;
}

export async function updatePaymentStatus(id, status, adminNote = '') {
  const current = getStoredPayments();
  let updatedRecord = null;
  const next = current.map((item) => {
    if (item.id !== id) return item;
    updatedRecord = {
      ...item,
      status,
      adminNote: adminNote !== undefined ? adminNote : item.adminNote || '',
      reviewedAt: new Date().toISOString()
    };
    return updatedRecord;
  });
  writeStoredPayments(next);

  if (updatedRecord) {
    try {
      await savePayment(id, updatedRecord);
    } catch (err) {
      console.warn('Cloudflare payment status sync skipped:', err?.message || err);
    }
  }
  return updatedRecord;
}

export async function removePaymentRecord(id) {
  const current = getStoredPayments();
  const next = current.filter((item) => item.id !== id);
  writeStoredPayments(next);
  try {
    await deletePayment(id);
  } catch (err) {
    console.warn('Cloudflare payment delete skipped:', err?.message || err);
  }
  return true;
}

