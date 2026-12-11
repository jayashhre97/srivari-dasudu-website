export const HAVANAM_MAX_SLOTS = 25;
const STORAGE_KEY = 'srivari_havanam_slots_v1';

function currentMonthKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { month: currentMonthKey(), bookings: {}, maxSlots: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { month: currentMonthKey(), bookings: {}, maxSlots: {} };
    }
    const maxSlots = parsed.maxSlots && typeof parsed.maxSlots === 'object' ? parsed.maxSlots : {};
    // Reset booked counts when the calendar month changes, while preserving admin maxSlots config
    if (parsed.month !== currentMonthKey()) {
      return { month: currentMonthKey(), bookings: {}, maxSlots };
    }
    return {
      month: parsed.month,
      bookings: parsed.bookings && typeof parsed.bookings === 'object' ? parsed.bookings : {},
      maxSlots
    };
  } catch {
    return { month: currentMonthKey(), bookings: {}, maxSlots: {} };
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('havanam-slots-updated'));
    }
  } catch {
    // Ignore quota / private-mode failures
  }
}

export function getHavanamMaxSlots(havanamId) {
  if (!havanamId) return HAVANAM_MAX_SLOTS;
  const store = readStore();
  const custom = Number(store.maxSlots?.[havanamId]);
  return Number.isFinite(custom) && custom >= 0 ? custom : HAVANAM_MAX_SLOTS;
}

export function getHavanamBookedCount(havanamId) {
  if (!havanamId) return 0;
  const store = readStore();
  const max = getHavanamMaxSlots(havanamId);
  const count = Number(store.bookings[havanamId] || 0);
  return Number.isFinite(count) ? Math.max(0, Math.min(max, count)) : 0;
}

export function getHavanamSlotInfo(havanamId) {
  const max = getHavanamMaxSlots(havanamId);
  const booked = getHavanamBookedCount(havanamId);
  const remaining = Math.max(0, max - booked);
  return {
    max,
    booked,
    remaining,
    isFull: remaining <= 0
  };
}

export function bookHavanamSlot(havanamId) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  const max = getHavanamMaxSlots(havanamId);
  const current = Number(store.bookings[havanamId] || 0);
  if (current >= max) {
    return getHavanamSlotInfo(havanamId);
  }
  store.bookings[havanamId] = current + 1;
  writeStore(store);
  return getHavanamSlotInfo(havanamId);
}

export function setHavanamSlots(havanamId, { maxSlots, booked }) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  if (maxSlots !== undefined && maxSlots !== null) {
    const parsedMax = Math.max(0, parseInt(maxSlots, 10) || 0);
    store.maxSlots[havanamId] = parsedMax;
  }
  if (booked !== undefined && booked !== null) {
    const cap = store.maxSlots[havanamId] ?? HAVANAM_MAX_SLOTS;
    const parsedBooked = Math.max(0, Math.min(cap, parseInt(booked, 10) || 0));
    store.bookings[havanamId] = parsedBooked;
  }
  writeStore(store);
  return getHavanamSlotInfo(havanamId);
}

export function resetHavanamSlots(havanamId) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  store.bookings[havanamId] = 0;
  writeStore(store);
  return getHavanamSlotInfo(havanamId);
}
