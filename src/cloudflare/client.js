// Cloudflare Worker + D1 (Text DB) + R2 (Images, Screenshots & Videos) Client
import {
  getCloudflareConfig,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  isCloudflareConfigured
} from './config';

async function cfRequest(path, options = {}, timeoutMs = 4500) {
  const cfg = getCloudflareConfig();
  if (!cfg.workerUrl) {
    throw new Error('Cloudflare Worker URL is not configured.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(options.headers || {});
  const authToken = getAuthToken();

  if (cfg.textApiKey) {
    headers.set('X-API-Key', cfg.textApiKey);
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  } else if (cfg.textApiKey) {
    headers.set('Authorization', `Bearer ${cfg.textApiKey}`);
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(`${cfg.workerUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal
    });
    const text = await res.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { raw: text };
    }
    if (!res.ok) {
      const msg = payload?.error || `Cloudflare API error (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.payload = payload;
      throw err;
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkCloudflareHealth() {
  if (!isCloudflareConfigured()) {
    return { ok: false, configured: false, textDbConfigured: false, r2Configured: false };
  }
  const data = await cfRequest('/api/health', { method: 'GET' }, 4500);
  return { configured: true, ...data };
}

export async function loginWithCloudflare(email, password) {
  const data = await cfRequest(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password })
    },
    6000
  );
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function verifyCloudflareSession() {
  if (!isCloudflareConfigured() || !getAuthToken()) return null;
  try {
    const data = await cfRequest('/api/auth/verify', { method: 'GET' }, 3500);
    return data?.valid ? data.user : null;
  } catch {
    return null;
  }
}

export function logoutCloudflare() {
  clearAuthToken();
}

// ─── Text Database (Cloudflare D1) ────────────────────────────────────────────

export async function cfGetCollection(collectionName) {
  const data = await cfRequest(`/api/db/${encodeURIComponent(collectionName)}`, { method: 'GET' }, 4500);
  return Array.isArray(data?.items) ? data.items : [];
}

export async function cfGetDoc(collectionName, docId) {
  try {
    const data = await cfRequest(
      `/api/db/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
      { method: 'GET' },
      4500
    );
    return data?.item || null;
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function cfSaveDoc(collectionName, docId, payload, merge = true) {
  return cfRequest(
    `/api/db/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}?merge=${merge ? 'true' : 'false'}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload)
    },
    6000
  );
}

export async function cfCreateDoc(collectionName, payload) {
  const res = await cfRequest(
    `/api/db/${encodeURIComponent(collectionName)}`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    },
    6000
  );
  return res?.id || null;
}

export async function cfDeleteDoc(collectionName, docId) {
  await cfRequest(
    `/api/db/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
    { method: 'DELETE' },
    5000
  );
  return true;
}

export async function cfSeedCollection(collectionName, items) {
  return cfRequest(
    `/api/db/${encodeURIComponent(collectionName)}/seed`,
    {
      method: 'POST',
      body: JSON.stringify({ items })
    },
    15000
  );
}

// ─── Media, Images & Videos (Cloudflare R2) ──────────────────────────────────

export async function cfUploadMedia(file, folder = 'uploads', customPath = '') {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  if (customPath) form.append('path', customPath);

  return cfRequest(
    '/api/media/upload',
    {
      method: 'POST',
      body: form
    },
    60000
  );
}

export async function cfDeleteMedia(keyOrUrl) {
  const cfg = getCloudflareConfig();
  let key = String(keyOrUrl || '');
  const marker = '/api/media/';
  const idx = key.indexOf(marker);
  if (idx !== -1) {
    key = key.slice(idx + marker.length);
  } else if (cfg.r2PublicUrl && key.startsWith(cfg.r2PublicUrl)) {
    key = key.slice(cfg.r2PublicUrl.length).replace(/^\/+/, '');
  }
  if (!key) return false;
  await cfRequest(`/api/media/${key}`, { method: 'DELETE' }, 6000);
  return true;
}

export async function cfUploadVideo(file, metadata = {}, onProgress) {
  const cfg = getCloudflareConfig();
  if (!cfg.workerUrl) {
    throw new Error('Cloudflare Worker URL is not configured.');
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${cfg.workerUrl}/api/media/upload`);

    const authToken = getAuthToken();
    if (cfg.textApiKey) xhr.setRequestHeader('X-API-Key', cfg.textApiKey);
    if (authToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
    } else if (cfg.textApiKey) {
      xhr.setRequestHeader('Authorization', `Bearer ${cfg.textApiKey}`);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && res.url) {
          resolve({
            provider: 'cloudflare-r2',
            uid: res.key,
            url: res.url
          });
        } else {
          reject(new Error(res.error || `Video upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Video upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error uploading video to Cloudflare R2'));

    const form = new FormData();
    form.append('file', file);
    form.append('folder', metadata.folder || 'videos');
    xhr.send(form);
  });
}

export async function cfListVideos() {
  return cfRequest('/api/video/list', { method: 'GET' }, 8000);
}

export async function cfDeleteVideo(keyOrUrl) {
  return cfDeleteMedia(keyOrUrl);
}
