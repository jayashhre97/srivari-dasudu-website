import { getHavanamDatesFromCloud, saveHavanamDatesToCloud } from './adminDataService';

export const HAVANAM_DATES_STORAGE_KEY = 'srivari_havanam_dates';

export function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAllHavanamDates() {
  try {
    const raw = localStorage.getItem(HAVANAM_DATES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getHavanamDates(havanamId) {
  if (!havanamId) return [];
  const all = getAllHavanamDates();
  const list = Array.isArray(all[havanamId]) ? all[havanamId] : [];
  return [...new Set(list)].sort();
}

export function getUpcomingHavanamDates(havanamId, fromDate = getTodayIsoDate()) {
  return getHavanamDates(havanamId).filter((iso) => iso >= fromDate);
}

export async function saveHavanamDates(havanamId, dates) {
  if (!havanamId) return [];
  const cleaned = [...new Set((dates || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  const all = getAllHavanamDates();
  all[havanamId] = cleaned;
  localStorage.setItem(HAVANAM_DATES_STORAGE_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event('srivari-havanam-dates-updated'));
  try {
    await saveHavanamDatesToCloud(all);
  } catch {
    // Saved locally even if Firebase is not configured
  }
  return cleaned;
}

export async function syncHavanamDatesFromCloud() {
  try {
    const cloud = await getHavanamDatesFromCloud();
    if (cloud && typeof cloud === 'object') {
      const merged = { ...getAllHavanamDates(), ...cloud };
      localStorage.setItem(HAVANAM_DATES_STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event('srivari-havanam-dates-updated'));
      return merged;
    }
  } catch {
    // Ignore cloud fetch failure
  }
  return getAllHavanamDates();
}

export function formatHavanamDate(isoDate, locale = 'en-IN') {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function groupDatesByMonth(isoDates, locale = 'en-IN') {
  const groups = [];
  const map = new Map();
  isoDates.forEach((iso) => {
    const [y, m] = iso.split('-').map(Number);
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!map.has(key)) {
      const monthTitle = new Date(y, m - 1, 1).toLocaleDateString(locale, {
        month: 'long',
        year: 'numeric'
      });
      const entry = { key, monthTitle, dates: [] };
      map.set(key, entry);
      groups.push(entry);
    }
    map.get(key).dates.push(iso);
  });
  return groups;
}
