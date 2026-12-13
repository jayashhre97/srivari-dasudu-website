import { SMARTAM_FUNCTIONS } from '../data/smartamData';
import { getServicePricesFromCloud, saveServicePricesToCloud } from './adminDataService';

export const SERVICE_PRICES_STORAGE_KEY = 'srivari_service_prices';
export const DEFAULT_SERVICE_PRICE = 500;

export const PITRU_PRICE_ITEMS = [
  { id: 'taddinam', nameEn: 'Taddinam (Annual Shraddha Ceremony)', nameTe: 'తద్దినం (వార్షిక శ్రాద్ధ కార్యక్రమం)' },
  { id: 'maasikam', nameEn: 'Maasikam (Monthly Shraddha Ritual)', nameTe: 'మాసికం (మాస శ్రాద్ధ విధి)' },
  { id: 'samvatsarikam', nameEn: 'Samvatsarikam (First Anniversary Shraddha)', nameTe: 'సంవత్సరీకం (మొదటి వార్షికోత్సవ శ్రాద్ధం)' },
  { id: 'samasrikalu', nameEn: 'Samasrikalu (Annual Ancestral Ceremonies)', nameTe: 'సమస్రికాలు (వార్షిక పితృ కర్మలు)' },
  { id: 'mahalaya', nameEn: 'Mahalaya Pitru Paksham (Fortnight of Ancestors)', nameTe: 'మహాలయ పితృ పక్షం' },
  { id: 'narayana-bali', nameEn: 'Narayana Bali & Tila Homam', nameTe: 'నారాయణ బలి & తిల హోమం' }
];

export const MUHURTHAM_PRICE_ITEMS = [
  { id: 'vivaha', nameEn: 'Vivaha Muhurtham', nameTe: 'వివాహ ముహూర్తం' },
  { id: 'gruha', nameEn: 'Gruha Pravesam & House Opening', nameTe: 'గృహప్రవేశం & నూతన గృహారంభం' },
  { id: 'upanayanam', nameEn: 'Upanayanam Ceremony', nameTe: 'ఉపనయన సంస్కారం' },
  { id: 'barasala', nameEn: 'Barasala & Namakaranam (Cradle Ceremony)', nameTe: 'బారసాల & నామకరణం' },
  { id: 'annaprasana', nameEn: 'Annaprasana Ceremony (First Food)', nameTe: 'అన్నప్రాశన సంస్కారం' },
  { id: 'aksharabhyasam', nameEn: 'Aksharabhyasam & Vidhyarambham', nameTe: 'అక్షరాభ్యాసం & విద్యారంభం' },
  { id: 'vyaparam', nameEn: 'New Business & Vehicle Pooja', nameTe: 'నూతన వ్యాపారం & వాహన పూజ' }
];

export function buildDefaultServicePrices() {
  const pitruSeva = {};
  PITRU_PRICE_ITEMS.forEach((item) => {
    pitruSeva[item.id] = DEFAULT_SERVICE_PRICE;
  });

  const smartam = {};
  SMARTAM_FUNCTIONS.forEach((item) => {
    smartam[item.id] = Number(item.price) > 0 ? Number(item.price) : DEFAULT_SERVICE_PRICE;
  });

  const muhurtham = {};
  MUHURTHAM_PRICE_ITEMS.forEach((item) => {
    muhurtham[item.id] = DEFAULT_SERVICE_PRICE;
  });

  return {
    pitruSeva,
    smartam,
    muhurtham,
    defaults: {
      pitruSeva: DEFAULT_SERVICE_PRICE,
      smartam: DEFAULT_SERVICE_PRICE,
      muhurtham: DEFAULT_SERVICE_PRICE
    }
  };
}

export function getAllServicePrices() {
  const base = buildDefaultServicePrices();
  try {
    const raw = localStorage.getItem(SERVICE_PRICES_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return {
      pitruSeva: { ...base.pitruSeva, ...(parsed.pitruSeva || {}) },
      smartam: { ...base.smartam, ...(parsed.smartam || {}) },
      muhurtham: { ...base.muhurtham, ...(parsed.muhurtham || {}) },
      defaults: { ...base.defaults, ...(parsed.defaults || {}) }
    };
  } catch {
    return base;
  }
}

export function isServiceOnRequest(category, serviceId, item = null) {
  if (item?.priceMode === 'on_request') return true;
  if (typeof item?.price === 'string' && item.price.trim().toLowerCase() === 'on request') {
    return true;
  }
  const all = getAllServicePrices();
  const val = serviceId ? all[category]?.[serviceId] : undefined;
  return val === 'on_request' || (typeof val === 'string' && val.trim().toLowerCase() === 'on request');
}

export function getServicePrice(category, serviceId, fallback) {
  const all = getAllServicePrices();
  const catMap = all[category] || {};
  const val = serviceId ? catMap[serviceId] : undefined;
  if (val === 'on_request') return 0;
  if (val !== undefined && val !== '' && Number.isFinite(Number(val)) && Number(val) >= 0) {
    return Number(val);
  }
  if (fallback !== undefined && fallback !== '' && Number.isFinite(Number(fallback)) && Number(fallback) >= 0) {
    return Number(fallback);
  }
  return Number(all.defaults?.[category] ?? DEFAULT_SERVICE_PRICE);
}

export async function saveAllServicePrices(prices) {
  localStorage.setItem(SERVICE_PRICES_STORAGE_KEY, JSON.stringify(prices));
  window.dispatchEvent(new Event('srivari-prices-updated'));
  try {
    await saveServicePricesToCloud(prices);
  } catch {
    // Saved locally even if Firebase is not configured
  }
  return prices;
}

export async function syncServicePricesFromCloud() {
  try {
    const cloud = await getServicePricesFromCloud();
    if (cloud && typeof cloud === 'object') {
      const merged = {
        ...buildDefaultServicePrices(),
        ...cloud
      };
      localStorage.setItem(SERVICE_PRICES_STORAGE_KEY, JSON.stringify(merged));
      window.dispatchEvent(new Event('srivari-prices-updated'));
      return merged;
    }
  } catch {
    // Ignore cloud fetch failure
  }
  return getAllServicePrices();
}
