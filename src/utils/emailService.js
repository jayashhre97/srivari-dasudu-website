// Web3Forms Email Notification Service for Seva Bookings, Enquiries & Enrollments
const DEFAULT_WEB3FORMS_ACCESS_KEY = 'c3a97619-1cd7-439e-aaaa-a0ca12bb3620';

export function getWeb3FormsAccessKey() {
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  return String(env.VITE_WEB3FORMS_ACCESS_KEY || DEFAULT_WEB3FORMS_ACCESS_KEY).trim();
}

export async function sendWeb3FormsEmail({
  subject = 'New Notification from Srivari Dasudu',
  fromName = 'Srivari Dasudu Website',
  replyTo = '',
  fields = {}
} = {}) {
  const accessKey = getWeb3FormsAccessKey();
  if (!accessKey) return { ok: false, skipped: true };

  const cleanFields = {};
  Object.entries(fields || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      cleanFields[k] = typeof v === 'string' ? v.trim() : v;
    }
  });

  const payload = {
    access_key: accessKey,
    subject,
    from_name: 'Srivari Dasudu Adyatmika Kuteer',
    ...(replyTo ? { replyto: replyTo } : {}),
    ...cleanFields
  };

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      console.warn('[emailService] Web3Forms returned non-success:', data?.message || res.status);
      return { ok: false, error: data?.message || `HTTP ${res.status}` };
    }
    return { ok: true, data };
  } catch (err) {
    console.warn('[emailService] Web3Forms request failed:', err?.message || err);
    return { ok: false, error: err?.message || 'Network error' };
  }
}
