const translationCache = new Map();

async function fetchGoogleTranslate(text, from, to) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Google translate HTTP error');
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Unexpected Google translate response');
  }
  return data[0].map((chunk) => (Array.isArray(chunk) ? chunk[0] : '')).join('');
}

async function fetchMyMemory(text, from, to) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('MyMemory HTTP error');
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (!translated) throw new Error('Empty MyMemory translation');
  return translated;
}

/**
 * Translates text between English ('en') and Telugu ('te').
 * Uses in-memory cache + Google Translate gtx endpoint with MyMemory fallback.
 */
export async function translateText(text, from = 'en', to = 'te') {
  const trimmed = String(text || '').trim();
  if (!trimmed || from === to) return trimmed;

  const cacheKey = `${from}:${to}:${trimmed}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  let result = '';
  try {
    result = await fetchGoogleTranslate(trimmed, from, to);
  } catch {
    try {
      result = await fetchMyMemory(trimmed, from, to);
    } catch {
      return '';
    }
  }

  const cleaned = String(result || '').trim();
  if (cleaned) {
    translationCache.set(cacheKey, cleaned);
  }
  return cleaned;
}

export const hasTeluguChars = (text) => /[\u0C00-\u0C7F]/.test(String(text || ''));
