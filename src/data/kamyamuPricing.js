/** Shared Kamyamu homam pricing (INR) */
export const KAMYAMU_PRICE_WITHOUT_SAMAGRI = 15000;
export const KAMYAMU_PRICE_WITH_SAMAGRI = 20000;

export const KAMYAMU_PAYMENT = {
  upiId: '6301250901@ybl',
  merchantName: 'Sri Vari Dasudu Adyatmika Kuteer',
  bank: {
    accountName: 'SRIVARI.DASUDU',
    bankName: 'Indian Bank',
    accountNumber: '8005809745',
    ifsc: 'IDIB000M783',
    branch: 'MVP Colony, Visakhapatnam'
  },
  /** Set VITE_RAZORPAY_KEY_ID in .env to enable live Razorpay Checkout */
  razorpayKeyEnv: 'VITE_RAZORPAY_KEY_ID'
};

export function getKamyamuAmount(samagriMode) {
  return samagriMode === 'with'
    ? KAMYAMU_PRICE_WITH_SAMAGRI
    : KAMYAMU_PRICE_WITHOUT_SAMAGRI;
}

export function isHomamOnRequest(item) {
  if (!item) return false;
  if (item.priceMode === 'on_request') return true;
  if (item.priceMode === 'fixed') return false;
  return String(item.price || '').trim().toLowerCase() === 'on request';
}

export function resolveHomamPrices(item) {
  if (isHomamOnRequest(item)) {
    return {
      isOnRequest: true,
      withoutPrice: 0,
      withPrice: 0
    };
  }
  const parsed = Number(String(item?.price || '').replace(/,/g, '').trim());
  const withoutPrice =
    Number(item?.withoutSamagriPrice) > 0
      ? Number(item.withoutSamagriPrice)
      : Number.isFinite(parsed) && parsed > 0
        ? parsed
        : KAMYAMU_PRICE_WITHOUT_SAMAGRI;
  const withPrice =
    Number(item?.withSamagriPrice) > 0
      ? Number(item.withSamagriPrice)
      : withoutPrice + (KAMYAMU_PRICE_WITH_SAMAGRI - KAMYAMU_PRICE_WITHOUT_SAMAGRI);
  return { isOnRequest: false, withoutPrice, withPrice };
}

export function formatInr(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function buildUpiPayLink({ amount, note }) {
  const params = new URLSearchParams({
    pa: KAMYAMU_PAYMENT.upiId,
    pn: KAMYAMU_PAYMENT.merchantName,
    am: String(amount),
    cu: 'INR',
    tn: note || 'Kamyamu Homam Booking'
  });
  return `upi://pay?${params.toString()}`;
}
