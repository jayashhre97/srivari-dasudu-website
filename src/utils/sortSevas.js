import { REMEDIES_DATA } from '../data/remediesData';

const REMEDY_ORDER_MAP = new Map(
  REMEDIES_DATA.map((cat, idx) => [cat.id, idx])
);

/**
 * Extracts a stable alphabetical sort key for any Seva / Havanam / Muhurtham / Category item.
 * Always prefers the English name/title so card order stays fixed regardless of edits or timestamps.
 */
export function getSevaSortLabel(item) {
  if (!item || typeof item !== 'object') return '';
  return String(
    item.nameEn ||
      item.name ||
      item.titleEn ||
      item.title ||
      item.nameTe ||
      item.teluguName ||
      item.titleTe ||
      item.id ||
      ''
  ).trim();
}

/**
 * Returns a new array sorted in fixed alphabetical order (case-insensitive, natural numeric).
 */
export function sortSevasAlphabetically(list) {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) =>
    getSevaSortLabel(a).localeCompare(getSevaSortLabel(b), 'en', {
      sensitivity: 'base',
      numeric: true
    })
  );
}

/**
 * Keeps Remedy categories in their fixed REMEDIES_DATA order regardless of Cloudflare updated_at timestamps,
 * and ensures newly added videos (with createdAt / isCustom) stay at the top (latest first).
 */
export function sortRemediesInFixedOrder(list) {
  if (!Array.isArray(list)) return [];
  return [...list]
    .sort((a, b) => {
      const idxA = REMEDY_ORDER_MAP.has(a?.id) ? REMEDY_ORDER_MAP.get(a.id) : 999;
      const idxB = REMEDY_ORDER_MAP.has(b?.id) ? REMEDY_ORDER_MAP.get(b.id) : 999;
      if (idxA !== idxB) return idxA - idxB;
      return getSevaSortLabel(a).localeCompare(getSevaSortLabel(b), 'en', {
        sensitivity: 'base',
        numeric: true
      });
    })
    .map((cat) => {
      if (!cat || !Array.isArray(cat.items)) return cat;
      const items = [...cat.items];
      const hasDatedCustom = items.some((it) => it?.createdAt);
      if (!hasDatedCustom) return cat;
      const dated = items
        .filter((it) => it?.createdAt)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const undated = items.filter((it) => !it?.createdAt);
      return { ...cat, items: [...dated, ...undated] };
    });
}
