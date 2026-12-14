import { getHavanamSlotsFromCloud, saveHavanamSlotsToCloud } from './adminDataService';

export const HAVANAM_MAX_SLOTS = 25;
export const DEFAULT_HAVANAM_MAX_SLOTS = {
  'punarvasu-sankshepa-ramayana-havanam': 10,
  'sravana-narayana-havanam': 30
};
const STORAGE_KEY = 'srivari_havanam_slots_v1';

function currentMonthKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function normalizeStore(parsed) {
  const monthNow = currentMonthKey();
  if (!parsed || typeof parsed !== 'object') {
    return { month: monthNow, bookings: {}, maxSlots: {} };
  }
  const maxSlots = parsed.maxSlots && typeof parsed.maxSlots === 'object' ? parsed.maxSlots : {};
  // Reset booked counts when the calendar month changes, while preserving admin maxSlots config
  if (parsed.month !== monthNow) {
    return { month: monthNow, bookings: {}, maxSlots };
  }
  return {
    month: parsed.month,
    bookings: parsed.bookings && typeof parsed.bookings === 'object' ? parsed.bookings : {},
    maxSlots
  };
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { month: currentMonthKey(), bookings: {}, maxSlots: {} };
    return normalizeStore(JSON.parse(raw));
  } catch {
    return { month: currentMonthKey(), bookings: {}, maxSlots: {} };
  }
}

function writeStoreLocal(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('havanam-slots-updated'));
    }
  } catch {
    // Ignore quota / private-mode failures
  }
}

async function persistStore(store) {
  writeStoreLocal(store);
  try {
    await saveHavanamSlotsToCloud(store);
  } catch {
    // Local update already succeeded
  }
}

export async function syncHavanamSlotsFromCloud() {
  try {
    const cloud = await getHavanamSlotsFromCloud();
    if (cloud && typeof cloud === 'object') {
      const normalized = normalizeStore(cloud);
      writeStoreLocal(normalized);
      return normalized;
    }
  } catch {
    // Ignore cloud fetch failure
  }
  return readStore();
}

export function getHavanamMaxSlots(havanamId, itemDefaultMax = null) {
  const defaultCap =
    Number(itemDefaultMax) > 0
      ? Number(itemDefaultMax)
      : DEFAULT_HAVANAM_MAX_SLOTS[havanamId] ?? HAVANAM_MAX_SLOTS;
  if (!havanamId) return defaultCap;
  const store = readStore();
  if (store.maxSlots && Object.prototype.hasOwnProperty.call(store.maxSlots, havanamId)) {
    const custom = Number(store.maxSlots[havanamId]);
    if (Number.isFinite(custom) && custom >= 0) return custom;
  }
  return defaultCap;
}

export function getHavanamBookedCount(havanamId, itemDefaultMax = null) {
  if (!havanamId) return 0;
  const store = readStore();
  const max = getHavanamMaxSlots(havanamId, itemDefaultMax);
  const count = Number(store.bookings[havanamId] || 0);
  return Number.isFinite(count) ? Math.max(0, Math.min(max, count)) : 0;
}

export function getHavanamSlotInfo(havanamId, itemDefaultMax = null) {
  const max = getHavanamMaxSlots(havanamId, itemDefaultMax);
  const booked = getHavanamBookedCount(havanamId, itemDefaultMax);
  const remaining = Math.max(0, max - booked);
  return {
    max,
    booked,
    remaining,
    isFull: remaining <= 0
  };
}

export async function bookHavanamSlot(havanamId) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  const max = getHavanamMaxSlots(havanamId);
  const current = Number(store.bookings[havanamId] || 0);
  if (current >= max) {
    return getHavanamSlotInfo(havanamId);
  }
  store.bookings[havanamId] = current + 1;
  await persistStore(store);
  return getHavanamSlotInfo(havanamId);
}

export async function setHavanamSlots(havanamId, { maxSlots, booked }) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  if (maxSlots !== undefined && maxSlots !== null && maxSlots !== '') {
    const numMax = Number(maxSlots);
    const parsedMax = Number.isFinite(numMax) ? Math.max(0, Math.floor(numMax)) : 0;
    store.maxSlots[havanamId] = parsedMax;
  }
  if (booked !== undefined && booked !== null && booked !== '') {
    const cap = store.maxSlots[havanamId] ?? DEFAULT_HAVANAM_MAX_SLOTS[havanamId] ?? HAVANAM_MAX_SLOTS;
    const numBooked = Number(booked);
    const parsedBooked = Number.isFinite(numBooked) ? Math.max(0, Math.min(cap, Math.floor(numBooked))) : 0;
    store.bookings[havanamId] = parsedBooked;
  }
  await persistStore(store);
  return getHavanamSlotInfo(havanamId);
}

export async function addHavanamSlots(havanamId, delta = 1, itemDefaultMax = null) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const current = getHavanamSlotInfo(havanamId, itemDefaultMax);
  const nextMax = Math.max(0, current.max + Math.max(1, Number(delta) || 1));
  return setHavanamSlots(havanamId, { maxSlots: nextMax, booked: current.booked });
}

export async function resetHavanamSlots(havanamId) {
  if (!havanamId) return getHavanamSlotInfo(havanamId);
  const store = readStore();
  store.bookings[havanamId] = 0;
  await persistStore(store);
  return getHavanamSlotInfo(havanamId);
}
