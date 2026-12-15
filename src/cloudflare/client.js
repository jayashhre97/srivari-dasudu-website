// Cloudflare Worker + D1 (Text DB) + R2 (Images, Screenshots & Videos) Client
import {
  getCloudflareConfig,
  getAuthToken,
  setAuthToken,
  clearAuthToken,
  isCloudflareConfigured
} from './config';

async function cfRequest(path, options = {}, timeoutMs = 8000) {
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

  const method = (options.method || 'GET').toUpperCase();

  try {
    const res = await fetch(`${cfg.workerUrl}${path}`, {
      ...options,
      method,
      cache: method === 'GET' ? 'no-store' : options.cache,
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

function rewriteMediaUrl(url, cfg = getCloudflareConfig()) {
  if (typeof url !== 'string' || !cfg?.r2PublicUrl) return url;
  const marker = '/api/media/';
  const idx = url.indexOf(marker);
  if (idx !== -1 && (!cfg.workerUrl || url.startsWith(cfg.workerUrl))) {
    const key = url.slice(idx + marker.length).replace(/^\/+/, '');
    return `${cfg.r2PublicUrl}/${key}`;
  }
  return url;
}

function rewriteMediaUrlsDeep(val, cfg = getCloudflareConfig()) {
  if (!cfg?.r2PublicUrl || val == null) return val;
  if (typeof val === 'string') return rewriteMediaUrl(val, cfg);
  if (Array.isArray(val)) return val.map((item) => rewriteMediaUrlsDeep(item, cfg));
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = rewriteMediaUrlsDeep(v, cfg);
    }
    return out;
  }
  return val;
}

export async function cfGetCollection(collectionName) {
  const data = await cfRequest(`/api/db/${encodeURIComponent(collectionName)}`, { method: 'GET' }, 8000);
  const items = Array.isArray(data?.items) ? data.items : [];
  return rewriteMediaUrlsDeep(items);
}

export async function cfGetDoc(collectionName, docId) {
  try {
    const data = await cfRequest(
      `/api/db/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
      { method: 'GET' },
      8000
    );
    return data?.item ? rewriteMediaUrlsDeep(data.item) : null;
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

  const res = await cfRequest(
    '/api/media/upload',
    {
      method: 'POST',
      body: form
    },
    60000
  );
  const cfg = getCloudflareConfig();
  if (res && cfg.r2PublicUrl && res.key) {
    return { ...res, url: `${cfg.r2PublicUrl}/${res.key}` };
  }
  return res ? rewriteMediaUrlsDeep(res, cfg) : res;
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

function uploadChunkWithXhr(url, chunkBlob, headersObj, onChunkProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    Object.entries(headersObj || {}).forEach(([k, v]) => {
      if (v) xhr.setRequestHeader(k, v);
    });
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && typeof onChunkProgress === 'function') {
        onChunkProgress(evt.loaded);
      }
    };
    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && res.etag) {
          resolve(res);
        } else {
          reject(new Error(res.error || `Chunk upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Chunk upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error uploading video chunk to Cloudflare R2'));
    xhr.send(chunkBlob);
  });
}

function uploadVideoSingleXhr(file, metadata, cfg, onProgress) {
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
          const fastUrl = cfg.r2PublicUrl && res.key
            ? `${cfg.r2PublicUrl}/${res.key}`
            : rewriteMediaUrl(res.url, cfg);
          resolve({
            provider: 'cloudflare-r2',
            uid: res.key,
            url: fastUrl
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

export async function cfUploadVideo(file, metadata = {}, onProgress) {
  const cfg = getCloudflareConfig();
  if (!cfg.workerUrl) {
    throw new Error('Cloudflare Worker URL is not configured.');
  }

  const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB chunks stay well under Cloudflare's 128 MB RAM limit
  const folder = metadata.folder || 'videos';

  if (file.size <= CHUNK_SIZE) {
    return uploadVideoSingleXhr(file, metadata, cfg, onProgress);
  }

  // Try R2 native multipart upload for > 8 MB videos
  let startRes;
  try {
    startRes = await cfRequest(
      '/api/media/multipart/start',
      {
        method: 'POST',
        body: JSON.stringify({
          folder,
          filename: file.name || 'video.mp4',
          contentType: file.type || 'video/mp4'
        })
      },
      10000
    );
  } catch (err) {
    if (err?.status === 404 || err?.status === 400 || err?.status === 405) {
      if (file.size <= 45 * 1024 * 1024) {
        return uploadVideoSingleXhr(file, metadata, cfg, onProgress);
      }
      const sizeMb = Math.round(file.size / (1024 * 1024));
      throw new Error(
        `Video is ${sizeMb} MB. Redeploy cloudflare/worker.js in Cloudflare Workers to enable large chunked uploads, or paste a YouTube URL.`
      );
    }
    throw err;
  }

  const { key, uploadId } = startRes;
  const authToken = getAuthToken();
  const reqHeaders = {};
  if (cfg.textApiKey) reqHeaders['X-API-Key'] = cfg.textApiKey;
  if (authToken) reqHeaders.Authorization = `Bearer ${authToken}`;
  else if (cfg.textApiKey) reqHeaders.Authorization = `Bearer ${cfg.textApiKey}`;

  const totalParts = Math.ceil(file.size / CHUNK_SIZE);
  const parts = [];
  let uploadedBytes = 0;

  for (let partNumber = 1; partNumber <= totalParts; partNumber += 1) {
    const start = (partNumber - 1) * CHUNK_SIZE;
    const end = Math.min(file.size, start + CHUNK_SIZE);
    const chunk = file.slice(start, end);
    const partUrl = `${cfg.workerUrl}/api/media/multipart/part?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&partNumber=${partNumber}`;

    const partRes = await uploadChunkWithXhr(partUrl, chunk, reqHeaders, (loadedInChunk) => {
      if (typeof onProgress === 'function') {
        const pct = Math.min(99, Math.round(((uploadedBytes + loadedInChunk) / file.size) * 100));
        onProgress(pct);
      }
    });
    uploadedBytes += chunk.size;
    parts.push({ partNumber, etag: partRes.etag });
  }

  const completeRes = await cfRequest(
    '/api/media/multipart/complete',
    {
      method: 'POST',
      body: JSON.stringify({
        key,
        uploadId,
        parts,
        folder,
        filename: file.name || 'video.mp4',
        contentType: file.type || 'video/mp4',
        sizeBytes: file.size
      })
    },
    15000
  );

  if (typeof onProgress === 'function') onProgress(100);
  const fastUrl = cfg.r2PublicUrl && key
    ? `${cfg.r2PublicUrl}/${key}`
    : rewriteMediaUrl(completeRes.url, cfg);

  return {
    provider: 'cloudflare-r2',
    uid: key,
    url: fastUrl
  };
}

export async function cfListVideos() {
  return cfRequest('/api/video/list', { method: 'GET' }, 8000);
}

export async function cfDeleteVideo(keyOrUrl) {
  return cfDeleteMedia(keyOrUrl);
}
