// Cloudflare Configuration for Srivari Dasudu Admin Panel & Website
// Values come from Vite .env variables (VITE_CF_*) or runtime Admin Settings (localStorage).

const RUNTIME_CONFIG_KEY = 'srivari_cf_config';
const AUTH_TOKEN_KEY = 'srivari_cf_auth_token';

function cleanUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

function isRealValue(val) {
  const s = String(val || '').trim();
  return Boolean(s && !s.startsWith('YOUR_') && !s.startsWith('rzp_test_'));
}

export function readRuntimeConfig() {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCloudflareRuntimeConfig(partial) {
  const next = {
    ...readRuntimeConfig(),
    ...(partial || {})
  };
  localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('srivari-cf-config-updated'));
  return next;
}

export function clearCloudflareRuntimeConfig() {
  localStorage.removeItem(RUNTIME_CONFIG_KEY);
  window.dispatchEvent(new Event('srivari-cf-config-updated'));
}

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

export function clearAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function getCloudflareConfig() {
  const runtime = readRuntimeConfig();
  const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

  return {
    workerUrl: cleanUrl(runtime.workerUrl || env.VITE_CF_WORKER_URL || ''),
    d1DatabaseId: String(runtime.d1DatabaseId || env.VITE_CF_D1_DATABASE_ID || '').trim(),
    textApiKey: String(runtime.textApiKey || env.VITE_CF_TEXT_API_KEY || '').trim(),
    r2PublicUrl: cleanUrl(runtime.r2PublicUrl || env.VITE_CF_R2_PUBLIC_URL || '')
  };
}

export function isCloudflareConfigured() {
  const cfg = getCloudflareConfig();
  return isRealValue(cfg.workerUrl);
}

export function isTextDbConfigured() {
  return isCloudflareConfigured();
}
