import { getCloudflareConfig, isCloudflareConfigured } from '../cloudflare/config';
import { cfGetCollection } from '../cloudflare/client';

const VISITOR_ID_KEY = 'srivari_visitor_id';
const LOCAL_ANALYTICS_KEY = 'srivari_analytics_daily';

function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
}

function detectDevice() {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth || 1024;
  if (w <= 767) return 'mobile';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

function detectTrafficSource() {
  if (typeof document === 'undefined' || !document.referrer) return 'direct';
  try {
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (!host || host.includes('srivaridasudu.com') || host.includes('localhost')) return 'direct';
    if (host.includes('google.')) return 'google';
    if (host.includes('youtube.') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('whatsapp.') || host.includes('wa.me')) return 'whatsapp';
    if (host.includes('instagram.')) return 'instagram';
    if (host.includes('facebook.') || host.includes('fb.')) return 'facebook';
    return 'referral';
  } catch {
    return 'direct';
  }
}

function recordLocalView(page, visitorId, device, source) {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const doc = map[today] || {
      id: today,
      date: today,
      views: 0,
      uniqueVisitors: 0,
      visitors: {},
      pages: {},
      devices: { mobile: 0, tablet: 0, desktop: 0 },
      sources: {}
    };
    doc.views = Number(doc.views || 0) + 1;
    doc.pages[page] = Number(doc.pages[page] || 0) + 1;
    doc.devices[device] = Number(doc.devices[device] || 0) + 1;
    doc.sources[source] = Number(doc.sources[source] || 0) + 1;
    if (visitorId) doc.visitors[visitorId] = 1;
    doc.uniqueVisitors = Object.keys(doc.visitors).length || doc.views;
    map[today] = doc;
    localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(map));
  } catch {}
}

export function trackPageView(pageSlug = 'home') {
  if (typeof window === 'undefined') return;
  const page = String(pageSlug || 'home').replace(/^\/+/, '') || 'home';
  if (page === 'admin') return;

  const visitorId = getOrCreateVisitorId();
  const device = detectDevice();
  const source = detectTrafficSource();

  recordLocalView(page, visitorId, device, source);

  if (!isCloudflareConfigured()) return;
  const cfg = getCloudflareConfig();
  if (!cfg.workerUrl) return;

  try {
    fetch(`${cfg.workerUrl}/api/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page, visitorId, device, source }),
      keepalive: true
    }).catch(() => {});
  } catch {}
}

export async function getAnalyticsDays() {
  let localList = [];
  try {
    const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    localList = Object.values(map);
  } catch {}

  if (!isCloudflareConfigured()) {
    return localList.sort((a, b) => String(a.date || a.id).localeCompare(String(b.date || b.id)));
  }

  try {
    const cloud = await cfGetCollection('analytics_daily');
    if (Array.isArray(cloud) && cloud.length > 0) {
      return cloud.sort((a, b) => String(a.date || a.id).localeCompare(String(b.date || b.id)));
    }
  } catch {}

  return localList.sort((a, b) => String(a.date || a.id).localeCompare(String(b.date || b.id)));
}
