// Admin Data Service - Cloudflare D1 (Text DB), Cloudflare Stream (Video DB), & R2 (Media)
// Provides read/write operations for all manageable sections with localStorage fallback.
import { isCloudflareConfigured } from '../cloudflare/config';
import {
  cfGetCollection,
  cfGetDoc,
  cfSaveDoc,
  cfCreateDoc,
  cfDeleteDoc,
  cfSeedCollection,
  cfUploadMedia,
  cfDeleteMedia,
  cfUploadVideo,
  cfListVideos,
  cfDeleteVideo
} from '../cloudflare/client';
import { KYNKARA_CATEGORIES } from '../data/kynkaraData';
import { KAMYAMU_HOMAMS } from '../data/kamyamuData';
import { SMARTAM_FUNCTIONS } from '../data/smartamData';
import { PITRU_SERVICES } from '../data/pitruSevaData';
import { SMARTA_SEVA_HAVANALU } from '../data/smartaSevaData';
import { REMEDIES_DATA } from '../data/remediesData';
import { GO_PRODUCTS, GOSEVA_ACTIVITIES, GOSEVA_GALLERY } from '../data/gosevaData';
import { VEDIC_DATA } from '../data/vedicData';
import { MUHURTHAM_CEREMONIES } from '../data/muhurthamData';
import { sortRemediesInFixedOrder, sortSevasAlphabetically } from './sortSevas';

// ─── Collection Names ────────────────────────────────────────────────────────
const COLLECTIONS = {
  recentActivities: 'recentActivities',
  spiritualActivities: 'spiritualActivities',
  kynkaraCategories: 'kynkaraCategories',
  kamyamuHomams: 'kamyamuHomams',
  smartamFunctions: 'smartamFunctions',
  pitruSeva: 'pitruSeva',
  smartaSevaHavanalu: 'smartaSevaHavanalu',
  remedyCategories: 'remedyCategories',
  remedies: 'remedies',
  gosevaHighlights: 'gosevaHighlights',
  gosevaProducts: 'gosevaProducts',
  gosevaActivities: 'gosevaActivities',
  gosevaGallery: 'gosevaGallery',
  gosevaContact: 'gosevaContact',
  monthlyGoPooja: 'monthlyGoPooja',
  vedicData: 'vedicData',
  vedicCurriculum: 'vedicCurriculum',
  gurukulPillars: 'gurukulPillars',
  dailyRoutine: 'dailyRoutine',
  contactInfo: 'contactInfo',
  eventsData: 'eventsData',
  muhurthams: 'muhurthams',
  payments: 'payments',
  settings: 'settings'
};

const ALPHABETICAL_SEVA_COLLECTIONS = new Set([
  COLLECTIONS.kamyamuHomams,
  COLLECTIONS.smartamFunctions,
  COLLECTIONS.pitruSeva,
  COLLECTIONS.smartaSevaHavanalu,
  COLLECTIONS.muhurthams,
  COLLECTIONS.kynkaraCategories
]);

export { isCloudflareConfigured };

// Backward-compatible alias so existing callers continue working without edits
export function isFirebaseConfigured() {
  return isCloudflareConfigured();
}

export function isCloudConfigured() {
  return isCloudflareConfigured();
}

// ─── Generic CRUD (Cloudflare D1 Text Database) ──────────────────────────────

export async function getAllDocs(collectionName) {
  if (!isCloudflareConfigured()) {
    return [];
  }
  try {
    const docs = await cfGetCollection(collectionName);
    if (collectionName === COLLECTIONS.remedies) {
      return sortRemediesInFixedOrder(docs);
    }
    return ALPHABETICAL_SEVA_COLLECTIONS.has(collectionName)
      ? sortSevasAlphabetically(docs)
      : docs;
  } catch (err) {
    console.warn(`[adminDataService] Skipped ${collectionName}:`, err?.message || err);
    return [];
  }
}

export async function getDocById(collectionName, docId) {
  if (!isCloudflareConfigured()) {
    return null;
  }
  try {
    return await cfGetDoc(collectionName, docId);
  } catch (err) {
    console.warn(`[adminDataService] Skipped ${collectionName}/${docId}:`, err?.message || err);
    return null;
  }
}

export async function saveDoc(collectionName, docId, data) {
  if (!isCloudflareConfigured()) {
    return true; // saved to local storage
  }
  try {
    await cfSaveDoc(collectionName, docId, data, true);
    return true;
  } catch (err) {
    console.warn(`[adminDataService] Error saving ${collectionName}/${docId}:`, err?.message || err);
    return false;
  }
}

export async function addNewDoc(collectionName, data) {
  if (!isCloudflareConfigured()) {
    return null;
  }
  try {
    return await cfCreateDoc(collectionName, data);
  } catch (err) {
    console.error(`Error adding to ${collectionName}:`, err);
    return null;
  }
}

export async function removeDoc(collectionName, docId) {
  if (!isCloudflareConfigured()) {
    return true;
  }
  try {
    await cfDeleteDoc(collectionName, docId);
    return true;
  } catch (err) {
    console.error(`Error deleting ${collectionName}/${docId}:`, err);
    return false;
  }
}

// ─── Image & Media Upload (Cloudflare R2) ────────────────────────────────────

export async function uploadImage(file, path) {
  if (!isCloudflareConfigured()) {
    return null;
  }
  try {
    const folder = path && path.includes('/') ? path.split('/')[0] : 'admin-uploads';
    const result = await cfUploadMedia(file, folder, path);
    return result?.url || null;
  } catch (err) {
    console.error('Error uploading media to Cloudflare:', err);
    return null;
  }
}

export async function deleteImage(pathOrUrl) {
  if (!isCloudflareConfigured()) {
    return false;
  }
  try {
    return await cfDeleteMedia(pathOrUrl);
  } catch (err) {
    console.error('Error deleting media from Cloudflare:', err);
    return false;
  }
}

// ─── Video Database (Cloudflare Stream / R2 Fallback) ────────────────────────

export async function uploadVideo(file, metadata = {}, onProgress) {
  if (!isCloudflareConfigured()) {
    return null;
  }
  return cfUploadVideo(file, metadata, onProgress);
}

export async function listVideos() {
  if (!isCloudflareConfigured()) {
    return { items: [], streamConfigured: false };
  }
  return cfListVideos();
}

export async function deleteVideo(uid) {
  if (!isCloudflareConfigured()) {
    return false;
  }
  return cfDeleteVideo(uid);
}

// ─── Section-Specific Helpers ────────────────────────────────────────────────

// Recent Activities
export const getRecentActivities = () => getAllDocs(COLLECTIONS.recentActivities);
export const saveRecentActivity = (id, data) => saveDoc(COLLECTIONS.recentActivities, id, data);
export const deleteRecentActivity = (id) => removeDoc(COLLECTIONS.recentActivities, id);

// Spiritual Activities
export const getSpiritualActivities = () => getAllDocs(COLLECTIONS.spiritualActivities);
export const saveSpiritualActivity = (id, data) => saveDoc(COLLECTIONS.spiritualActivities, id, data);
export const deleteSpiritualActivity = (id) => removeDoc(COLLECTIONS.spiritualActivities, id);

// Kynkara Videos & Categories
export const getKynkaraCategories = () => getAllDocs(COLLECTIONS.kynkaraCategories);
export const saveKynkaraCategory = (id, data) => saveDoc(COLLECTIONS.kynkaraCategories, id, data);
export const deleteKynkaraCategory = (id) => removeDoc(COLLECTIONS.kynkaraCategories, id);

// Kamyamu Homams
export const getKamyamuHomams = () => getAllDocs(COLLECTIONS.kamyamuHomams);
export const saveKamyamuHomam = (id, data) => saveDoc(COLLECTIONS.kamyamuHomams, id, data);
export const deleteKamyamuHomam = (id) => removeDoc(COLLECTIONS.kamyamuHomams, id);

// Smartam Functions
export const getSmartamFunctions = () => getAllDocs(COLLECTIONS.smartamFunctions);
export const saveSmartamFunction = (id, data) => saveDoc(COLLECTIONS.smartamFunctions, id, data);
export const deleteSmartamFunction = (id) => removeDoc(COLLECTIONS.smartamFunctions, id);

// Pitru Seva
export const getPitruSevaServices = () => getAllDocs(COLLECTIONS.pitruSeva);
export const savePitruSevaService = (id, data) => saveDoc(COLLECTIONS.pitruSeva, id, data);
export const deletePitruSevaService = (id) => removeDoc(COLLECTIONS.pitruSeva, id);

// Smarta Seva Havanalu
export const getSmartaSevaHavanalu = () => getAllDocs(COLLECTIONS.smartaSevaHavanalu);
export const saveSmartaSevaHavanam = (id, data) => saveDoc(COLLECTIONS.smartaSevaHavanalu, id, data);
export const deleteSmartaSevaHavanam = (id) => removeDoc(COLLECTIONS.smartaSevaHavanalu, id);

// Remedies
export const getRemedies = () => getAllDocs(COLLECTIONS.remedies);
export const saveRemedy = (id, data) => saveDoc(COLLECTIONS.remedies, id, data);
export const deleteRemedy = (id) => removeDoc(COLLECTIONS.remedies, id);

// Remedy Categories
export const getRemedyCategories = () => getAllDocs(COLLECTIONS.remedyCategories);
export const saveRemedyCategory = (id, data) => saveDoc(COLLECTIONS.remedyCategories, id, data);

// Goseva
export const getGosevaProducts = () => getAllDocs(COLLECTIONS.gosevaProducts);
export const saveGosevaProduct = (id, data) => saveDoc(COLLECTIONS.gosevaProducts, id, data);
export const deleteGosevaProduct = (id) => removeDoc(COLLECTIONS.gosevaProducts, id);

export const getGosevaActivities = () => getAllDocs(COLLECTIONS.gosevaActivities);
export const saveGosevaActivity = (id, data) => saveDoc(COLLECTIONS.gosevaActivities, id, data);
export const deleteGosevaActivity = (id) => removeDoc(COLLECTIONS.gosevaActivities, id);

export const getGosevaGallery = () => getAllDocs(COLLECTIONS.gosevaGallery);
export const saveGosevaGalleryItem = (id, data) => saveDoc(COLLECTIONS.gosevaGallery, id, data);
export const deleteGosevaGalleryItem = (id) => removeDoc(COLLECTIONS.gosevaGallery, id);

// Vedic School
export const getVedicData = () => getAllDocs(COLLECTIONS.vedicData);
export const saveVedicItem = (id, data) => saveDoc(COLLECTIONS.vedicData, id, data);

export const getGurukulPillars = () => getAllDocs(COLLECTIONS.gurukulPillars);
export const saveGurukulPillar = (id, data) => saveDoc(COLLECTIONS.gurukulPillars, id, data);

export const getDailyRoutine = () => getAllDocs(COLLECTIONS.dailyRoutine);
export const saveDailyRoutineItem = (id, data) => saveDoc(COLLECTIONS.dailyRoutine, id, data);

// Contact Info
export const getContactInfo = () => getDocById(COLLECTIONS.contactInfo, 'main');
export const saveContactInfo = (data) => saveDoc(COLLECTIONS.contactInfo, 'main', data);

// Events
export const getEventsData = () => getAllDocs(COLLECTIONS.eventsData);
export const saveEvent = (id, data) => saveDoc(COLLECTIONS.eventsData, id, data);
export const deleteEvent = (id) => removeDoc(COLLECTIONS.eventsData, id);

// Muhurthams
export const getMuhurthams = () => getAllDocs(COLLECTIONS.muhurthams);
export const saveMuhurtham = (id, data) => saveDoc(COLLECTIONS.muhurthams, id, data);
export const deleteMuhurtham = (id) => removeDoc(COLLECTIONS.muhurthams, id);

// Payments (Devotee Payment Proofs & Category Tracking)
export const getPayments = () => getAllDocs(COLLECTIONS.payments);
export const savePayment = (id, data) => saveDoc(COLLECTIONS.payments, id, data);
export const deletePayment = (id) => removeDoc(COLLECTIONS.payments, id);

// Settings (admin settings, site settings, etc.)
export const getSettings = () => getDocById(COLLECTIONS.settings, 'admin');
export const saveSettings = (data) => saveDoc(COLLECTIONS.settings, 'admin', data);

// ─── Seed & Bulk Sync Helpers ────────────────────────────────────────────────

export async function seedCollection(collectionName, items) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSeedCollection(collectionName, items);
    return true;
  } catch (err) {
    console.error(`Error seeding ${collectionName}:`, err);
    return false;
  }
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export async function syncAllLocalDataToCloudflare() {
  if (!isCloudflareConfigured()) {
    throw new Error('Cloudflare Worker URL is not configured.');
  }

  const datasets = [
    [COLLECTIONS.recentActivities, readLocalJson('srivari_recent_activities', [])],
    [COLLECTIONS.spiritualActivities, readLocalJson('srivari_spiritual_activities', [])],
    [COLLECTIONS.kynkaraCategories, readLocalJson('srivari_kynkara_categories', KYNKARA_CATEGORIES)],
    [COLLECTIONS.kamyamuHomams, readLocalJson('srivari_kamyamu', KAMYAMU_HOMAMS)],
    [COLLECTIONS.smartamFunctions, readLocalJson('srivari_smartam', SMARTAM_FUNCTIONS)],
    [COLLECTIONS.pitruSeva, readLocalJson('srivari_pitru_seva', PITRU_SERVICES)],
    [COLLECTIONS.smartaSevaHavanalu, readLocalJson('srivari_smarta_seva', SMARTA_SEVA_HAVANALU)],
    [COLLECTIONS.remedies, readLocalJson('srivari_remedies', REMEDIES_DATA)],
    [COLLECTIONS.gosevaProducts, readLocalJson('srivari_goseva_products', GO_PRODUCTS)],
    [COLLECTIONS.gosevaActivities, readLocalJson('srivari_goseva_activities', GOSEVA_ACTIVITIES)],
    [COLLECTIONS.gosevaGallery, readLocalJson('srivari_goseva_gallery', GOSEVA_GALLERY)],
    [COLLECTIONS.vedicData, readLocalJson('srivari_vedic_data', VEDIC_DATA)],
    [COLLECTIONS.muhurthams, readLocalJson('srivari_muhurthams', MUHURTHAM_CEREMONIES)],
    [COLLECTIONS.payments, readLocalJson('srivari_payments', [])]
  ];

  let totalDocs = 0;
  for (const [col, items] of datasets) {
    if (Array.isArray(items) && items.length > 0) {
      await cfSeedCollection(col, items);
      totalDocs += items.length;
    }
  }

  const contact = readLocalJson('srivari_contact_info', null);
  if (contact) {
    await saveContactInfo(contact);
    totalDocs += 1;
  }

  const prices = readLocalJson('srivari_service_prices', null);
  if (prices) {
    await saveServicePricesToCloud(prices);
    totalDocs += 1;
  }

  const dates = readLocalJson('srivari_havanam_dates', null);
  if (dates) {
    await saveHavanamDatesToCloud(dates);
    totalDocs += 1;
  }

  const slots = readLocalJson('srivari_havanam_slots_v1', null);
  if (slots) {
    await saveHavanamSlotsToCloud(slots);
    totalDocs += 1;
  }

  const samagri = readLocalJson('srivari_kamyamu_samagri', null);
  if (samagri) {
    await saveKamyamuSamagriToCloud(samagri);
    totalDocs += 1;
  }

  return { ok: true, syncedCount: totalDocs };
}

export async function pullAllDataFromCloudflare() {
  if (!isCloudflareConfigured()) {
    throw new Error('Cloudflare Worker URL is not configured.');
  }

  const mappings = [
    [COLLECTIONS.recentActivities, 'srivari_recent_activities'],
    [COLLECTIONS.spiritualActivities, 'srivari_spiritual_activities', 'spiritual-activities-updated'],
    [COLLECTIONS.kynkaraCategories, 'srivari_kynkara_categories', 'kynkara-updated'],
    [COLLECTIONS.kamyamuHomams, 'srivari_kamyamu'],
    [COLLECTIONS.smartamFunctions, 'srivari_smartam'],
    [COLLECTIONS.pitruSeva, 'srivari_pitru_seva', 'srivari-pitru-updated'],
    [COLLECTIONS.smartaSevaHavanalu, 'srivari_smarta_seva', 'samuhika-updated'],
    [COLLECTIONS.remedies, 'srivari_remedies'],
    [COLLECTIONS.gosevaProducts, 'srivari_goseva_products', 'goseva-products-updated'],
    [COLLECTIONS.gosevaActivities, 'srivari_goseva_activities'],
    [COLLECTIONS.gosevaGallery, 'srivari_goseva_gallery', 'goseva-gallery-updated'],
    [COLLECTIONS.vedicData, 'srivari_vedic_data'],
    [COLLECTIONS.muhurthams, 'srivari_muhurthams', 'srivari-muhurtham-updated'],
    [COLLECTIONS.payments, 'srivari_payments', 'srivari-payments-updated']
  ];

  let pulled = 0;
  for (const [col, storageKey, eventName] of mappings) {
    const items = await getAllDocs(col);
    if (items && items.length > 0) {
      const normalized =
        col === COLLECTIONS.remedies
          ? sortRemediesInFixedOrder(items)
          : ALPHABETICAL_SEVA_COLLECTIONS.has(col)
            ? sortSevasAlphabetically(items)
            : items;
      localStorage.setItem(storageKey, JSON.stringify(normalized));
      if (eventName) window.dispatchEvent(new Event(eventName));
      pulled += normalized.length;
    }
  }

  const contact = await getContactInfo();
  if (contact) {
    localStorage.setItem('srivari_contact_info', JSON.stringify(contact));
    pulled += 1;
  }

  const slots = await getHavanamSlotsFromCloud();
  if (slots && typeof slots === 'object') {
    localStorage.setItem('srivari_havanam_slots_v1', JSON.stringify(slots));
    window.dispatchEvent(new Event('havanam-slots-updated'));
    pulled += 1;
  }

  return { ok: true, pulledCount: pulled };
}

export { COLLECTIONS };

// ─── Settings Documents (Prices, Havanam Dates, Samagri) ─────────────────────

export async function getServicePricesFromCloud() {
  if (!isCloudflareConfigured()) return null;
  try {
    return await cfGetDoc(COLLECTIONS.settings, 'service_prices');
  } catch (err) {
    console.warn('Could not load service prices from Cloudflare:', err?.message || err);
    return null;
  }
}

export async function saveServicePricesToCloud(prices) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSaveDoc(COLLECTIONS.settings, 'service_prices', prices, false);
    return true;
  } catch (err) {
    console.warn('Could not save service prices to Cloudflare:', err?.message || err);
    return false;
  }
}

export async function getHavanamDatesFromCloud() {
  if (!isCloudflareConfigured()) return null;
  try {
    return await cfGetDoc(COLLECTIONS.settings, 'havanam_dates');
  } catch (err) {
    console.warn('Could not load havanam dates from Cloudflare:', err?.message || err);
    return null;
  }
}

export async function saveHavanamDatesToCloud(datesMap) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSaveDoc(COLLECTIONS.settings, 'havanam_dates', datesMap, false);
    return true;
  } catch (err) {
    console.warn('Could not save havanam dates to Cloudflare:', err?.message || err);
    return false;
  }
}

export async function getHavanamSlotsFromCloud() {
  if (!isCloudflareConfigured()) return null;
  try {
    return await cfGetDoc(COLLECTIONS.settings, 'havanam_slots');
  } catch (err) {
    console.warn('Could not load havanam slots from Cloudflare:', err?.message || err);
    return null;
  }
}

export async function saveHavanamSlotsToCloud(slotsMap) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSaveDoc(COLLECTIONS.settings, 'havanam_slots', slotsMap, false);
    return true;
  } catch (err) {
    console.warn('Could not save havanam slots to Cloudflare:', err?.message || err);
    return false;
  }
}

export async function getKamyamuSamagriFromCloud() {
  if (!isCloudflareConfigured()) return null;
  try {
    return await cfGetDoc(COLLECTIONS.settings, 'kamyamu_samagri');
  } catch (err) {
    console.warn('Could not load kamyamu samagri from Cloudflare:', err?.message || err);
    return null;
  }
}

export async function saveKamyamuSamagriToCloud(samagriMap) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSaveDoc(COLLECTIONS.settings, 'kamyamu_samagri', samagriMap, false);
    return true;
  } catch (err) {
    console.warn('Could not save kamyamu samagri to Cloudflare:', err?.message || err);
    return false;
  }
}

export async function getGosevaHeroFromCloud() {
  if (!isCloudflareConfigured()) return null;
  try {
    return await cfGetDoc(COLLECTIONS.settings, 'goseva_hero');
  } catch (err) {
    console.warn('Could not load Gouseva hero from Cloudflare:', err?.message || err);
    return null;
  }
}

export async function saveGosevaHeroToCloud(heroDoc) {
  if (!isCloudflareConfigured()) return false;
  try {
    await cfSaveDoc(COLLECTIONS.settings, 'goseva_hero', heroDoc, false);
    return true;
  } catch (err) {
    console.warn('Could not save Gouseva hero to Cloudflare:', err?.message || err);
    return false;
  }
}
