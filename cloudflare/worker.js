/**
 * Cloudflare Worker API for Srivari Dasudu Admin Panel & Website
 *
 * Bindings (configured in wrangler.toml / Cloudflare Dashboard):
 * - DB           : Cloudflare D1 Database (Text Database)
 * - MEDIA_BUCKET : Cloudflare R2 Bucket (Images, Payment Screenshots & Videos)
 *
 * Secrets (configured via `wrangler secret put <NAME>` or Dashboard Variables):
 * - TEXT_DB_API_KEY      : API key protecting Admin write endpoints (D1 / R2)
 * - ADMIN_EMAIL          : (Optional) Admin login email
 * - ADMIN_PASSWORD       : (Optional) Admin login password
 * - ADMIN_SESSION_SECRET : (Optional) Secret used to sign admin session JWT/tokens
 */

const DEFAULT_ADMIN_EMAIL = 'admin@srivaridasudu.org';

function buildCorsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '*';
  const allowed = env.ALLOWED_ORIGIN || '*';
  const allowOrigin = allowed === '*' ? origin : allowed;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
    'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges, ETag',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonResponse(payload, status = 200, cors = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...cors
    }
  });
}

function sanitizeKey(segment) {
  return String(segment || '').replace(/[^a-zA-Z0-9._/-]/g, '');
}

async function signToken(payloadObj, secret) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/=+$/, '');
  const payload = btoa(JSON.stringify(payloadObj)).replace(/=+$/, '');
  const data = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  const sig = btoa(String.fromCharCode(...new Uint8Array(sigBuf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${data}.${sig}`;
}

async function verifyToken(token, secret) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const sigBytes = Uint8Array.from(
      atob(sig.replace(/-/g, '+').replace(/_/g, '/')),
      (c) => c.charCodeAt(0)
    );
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(`${header}.${payload}`)
    );
    if (!ok) return null;
    const parsed = JSON.parse(atob(payload));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function authorizeRequest(request, env) {
  const apiKeyHeader = request.headers.get('X-API-Key') || '';
  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const configuredKey = env.TEXT_DB_API_KEY || '';

  if (configuredKey && (apiKeyHeader === configuredKey || bearer === configuredKey)) {
    return { ok: true, mode: 'api-key' };
  }

  const secret = env.ADMIN_SESSION_SECRET || configuredKey;
  if (secret && bearer) {
    const claims = await verifyToken(bearer, secret);
    if (claims) return { ok: true, mode: 'jwt', user: claims };
  }

  if (!configuredKey && env.ALLOW_UNAUTHENTICATED_DEV === 'true') {
    return { ok: true, mode: 'dev' };
  }

  return { ok: false };
}

async function handleHealth(env, cors) {
  let d1Ok = false;
  if (env.DB) {
    try {
      await env.DB.prepare('SELECT 1 AS ok').first();
      d1Ok = true;
    } catch {
      d1Ok = false;
    }
  }
  return jsonResponse(
    {
      ok: true,
      service: 'srivari-dasudu-cloudflare-api',
      textDbConfigured: d1Ok,
      r2Configured: Boolean(env.MEDIA_BUCKET)
    },
    200,
    cors
  );
}

async function handleAuthLogin(request, env, cors) {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  const expectedEmail = (env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase();
  const expectedPassword = env.ADMIN_PASSWORD || '';

  if (!expectedPassword) {
    return jsonResponse(
      { error: 'ADMIN_PASSWORD secret is not configured on the Cloudflare Worker.' },
      503,
      cors
    );
  }

  if (email !== expectedEmail || password !== expectedPassword) {
    return jsonResponse({ error: 'Invalid email or password.' }, 401, cors);
  }

  const secret = env.ADMIN_SESSION_SECRET || env.TEXT_DB_API_KEY || expectedPassword;
  const token = await signToken(
    {
      email: expectedEmail,
      uid: 'cf-admin',
      exp: Date.now() + 24 * 60 * 60 * 1000
    },
    secret
  );

  return jsonResponse(
    {
      token,
      user: { email: expectedEmail, uid: 'cf-admin' }
    },
    200,
    cors
  );
}

async function handleAuthVerify(request, env, cors) {
  const auth = await authorizeRequest(request, env);
  if (!auth.ok) return jsonResponse({ valid: false }, 401, cors);
  return jsonResponse({ valid: true, user: auth.user || { email: env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL } }, 200, cors);
}

async function handleDbRequest(request, env, segments, cors) {
  if (!env.DB) {
    return jsonResponse({ error: 'Cloudflare D1 binding (DB) is not configured.' }, 503, cors);
  }

  const collection = decodeURIComponent(segments[2] || '');
  const second = segments[3] ? decodeURIComponent(segments[3]) : '';
  if (!collection) {
    return jsonResponse({ error: 'Collection name is required.' }, 400, cors);
  }

  // Public reads
  if (request.method === 'GET') {
    if (!second) {
      const { results } = await env.DB.prepare(
        'SELECT id, data, updated_at FROM documents WHERE collection = ? ORDER BY updated_at ASC'
      )
        .bind(collection)
        .all();

      const docs = (results || []).map((row) => {
        try {
          return { _id: row.id, ...JSON.parse(row.data) };
        } catch {
          return { _id: row.id };
        }
      });
      return jsonResponse({ items: docs }, 200, cors);
    }

    const row = await env.DB.prepare(
      'SELECT id, data, updated_at FROM documents WHERE collection = ? AND id = ?'
    )
      .bind(collection, second)
      .first();

    if (!row) {
      return jsonResponse({ item: null }, 404, cors);
    }
    return jsonResponse({ item: { _id: row.id, ...JSON.parse(row.data) } }, 200, cors);
  }

  // Protected writes
  const auth = await authorizeRequest(request, env);
  if (!auth.ok) {
    return jsonResponse({ error: 'Unauthorized. Provide valid X-API-Key or Bearer token.' }, 401, cors);
  }

  if (request.method === 'POST' && second === 'seed') {
    const body = await request.json().catch(() => ({}));
    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return jsonResponse({ ok: true, count: 0 }, 200, cors);
    }

    const stmt = env.DB.prepare(
      `INSERT INTO documents (collection, id, data, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(collection, id) DO UPDATE SET
         data = excluded.data,
         updated_at = datetime('now')`
    );

    const batch = items.map((item) => {
      const { _id, ...rest } = item || {};
      const id = String(item?.id || _id || `item-${crypto.randomUUID().slice(0, 8)}`);
      return stmt.bind(collection, id, JSON.stringify(rest));
    });

    await env.DB.batch(batch);
    return jsonResponse({ ok: true, count: batch.length }, 200, cors);
  }

  if (request.method === 'POST' && !second) {
    const body = await request.json().catch(() => ({}));
    const { _id, ...rest } = body || {};
    const id = String(body?.id || _id || `doc-${crypto.randomUUID().slice(0, 12)}`);
    await env.DB.prepare(
      `INSERT INTO documents (collection, id, data, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(collection, id) DO UPDATE SET
         data = excluded.data,
         updated_at = datetime('now')`
    )
      .bind(collection, id, JSON.stringify(rest))
      .run();

    return jsonResponse({ ok: true, id }, 201, cors);
  }

  if (request.method === 'PUT' && second) {
    const url = new URL(request.url);
    const merge = url.searchParams.get('merge') !== 'false';
    const body = await request.json().catch(() => ({}));
    const { _id, ...incoming } = body || {};

    let finalData = incoming;
    if (merge) {
      const existing = await env.DB.prepare(
        'SELECT data FROM documents WHERE collection = ? AND id = ?'
      )
        .bind(collection, second)
        .first();
      if (existing?.data) {
        try {
          finalData = { ...JSON.parse(existing.data), ...incoming };
        } catch {
          finalData = incoming;
        }
      }
    }

    await env.DB.prepare(
      `INSERT INTO documents (collection, id, data, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(collection, id) DO UPDATE SET
         data = excluded.data,
         updated_at = datetime('now')`
    )
      .bind(collection, second, JSON.stringify(finalData))
      .run();

    return jsonResponse({ ok: true, id: second }, 200, cors);
  }

  if (request.method === 'DELETE' && second) {
    await env.DB.prepare('DELETE FROM documents WHERE collection = ? AND id = ?')
      .bind(collection, second)
      .run();
    return jsonResponse({ ok: true, id: second }, 200, cors);
  }

  return jsonResponse({ error: 'Method not allowed' }, 405, cors);
}

async function handleVideoRequest(request, env, segments, cors) {
  const action = segments[2] || '';

  if (request.method === 'GET' && action === 'list') {
    let dbVideos = [];
    if (env.DB) {
      const { results } = await env.DB.prepare(
        "SELECT * FROM media_assets WHERE kind = 'video' ORDER BY created_at DESC LIMIT 100"
      ).all();
      dbVideos = results || [];
    }
    return jsonResponse({ items: dbVideos }, 200, cors);
  }

  return jsonResponse({ error: 'Use /api/media/upload for R2 video uploads.' }, 400, cors);
}

async function handleMediaRequest(request, env, segments, cors) {
  if (!env.MEDIA_BUCKET) {
    return jsonResponse({ error: 'Cloudflare R2 binding (MEDIA_BUCKET) is not configured.' }, 503, cors);
  }

  const action = segments[2] || '';

  if ((request.method === 'GET' || request.method === 'HEAD') && action) {
    const key = sanitizeKey(decodeURIComponent(segments.slice(2).join('/')));
    const rangeHeader = request.headers.get('Range');
    const obj = await env.MEDIA_BUCKET.get(
      key,
      rangeHeader ? { range: request.headers } : undefined
    );
    if (!obj) {
      return jsonResponse({ error: 'Media object not found' }, 404, cors);
    }

    const headers = new Headers(cors);
    obj.writeHttpMetadata(headers);
    if (!headers.get('Content-Type') && key.toLowerCase().endsWith('.mp4')) {
      headers.set('Content-Type', 'video/mp4');
    }
    headers.set('etag', obj.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    headers.set('Accept-Ranges', 'bytes');

    const isHead = request.method === 'HEAD';
    const hasRange = Boolean(rangeHeader && obj.range && typeof obj.range.offset === 'number');

    if (hasRange) {
      const start = obj.range.offset;
      const length = obj.range.length ?? Math.max(0, obj.size - start);
      const end = start + length - 1;
      headers.set('Content-Range', `bytes ${start}-${end}/${obj.size}`);
      headers.set('Content-Length', String(length));
      return new Response(isHead ? null : obj.body, {
        status: 206,
        headers
      });
    }

    headers.set('Content-Length', String(obj.size));
    return new Response(isHead ? null : obj.body, {
      status: 200,
      headers
    });
  }

  const auth = await authorizeRequest(request, env);
  if (!auth.ok) {
    return jsonResponse({ error: 'Unauthorized' }, 401, cors);
  }

  if (action === 'multipart') {
    const subAction = segments[3] || '';
    const urlObj = new URL(request.url);

    if (request.method === 'POST' && subAction === 'start') {
      const body = await request.json().catch(() => ({}));
      const folder = sanitizeKey(body.folder || 'videos');
      const safeName = sanitizeKey(body.filename || 'video.mp4').replace(/\//g, '_');
      const key = `${folder}/${Date.now()}-${safeName}`;
      const contentType = String(body.contentType || 'video/mp4');
      const mpu = await env.MEDIA_BUCKET.createMultipartUpload(key, {
        httpMetadata: { contentType }
      });
      return jsonResponse({ ok: true, key, uploadId: mpu.uploadId }, 200, cors);
    }

    if (request.method === 'PUT' && subAction === 'part') {
      const key = sanitizeKey(urlObj.searchParams.get('key') || '');
      const uploadId = String(urlObj.searchParams.get('uploadId') || '');
      const partNumber = Number(urlObj.searchParams.get('partNumber'));
      if (!key || !uploadId || !Number.isInteger(partNumber) || partNumber < 1) {
        return jsonResponse({ error: 'key, uploadId, and partNumber are required.' }, 400, cors);
      }
      const mpu = env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
      const uploadedPart = await mpu.uploadPart(partNumber, request.body);
      return jsonResponse({ ok: true, partNumber, etag: uploadedPart.etag }, 200, cors);
    }

    if (request.method === 'POST' && subAction === 'complete') {
      const body = await request.json().catch(() => ({}));
      const key = sanitizeKey(body.key || '');
      const uploadId = String(body.uploadId || '');
      const parts = Array.isArray(body.parts) ? body.parts : [];
      if (!key || !uploadId || parts.length === 0) {
        return jsonResponse({ error: 'key, uploadId, and parts are required.' }, 400, cors);
      }
      const mpu = env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId);
      await mpu.complete(parts);

      const requestOrigin = urlObj.origin;
      const publicBase = env.R2_PUBLIC_URL
        ? env.R2_PUBLIC_URL.replace(/\/+$/, '')
        : `${requestOrigin}/api/media`;
      const url = `${publicBase}/${key}`;
      const contentType = String(body.contentType || 'video/mp4');
      const kind = contentType.startsWith('video/') ? 'video' : 'image';

      if (env.DB) {
        await env.DB.prepare(
          `INSERT INTO media_assets (id, kind, provider, url, r2_key, folder, filename, mime_type, size_bytes)
           VALUES (?, ?, 'cloudflare-r2', ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            key,
            kind,
            url,
            key,
            sanitizeKey(body.folder || 'videos'),
            String(body.filename || key),
            contentType,
            Number(body.sizeBytes || 0)
          )
          .run();
      }

      return jsonResponse({ ok: true, key, url, kind, provider: 'cloudflare-r2' }, 201, cors);
    }

    return jsonResponse({ error: 'Unknown multipart action' }, 400, cors);
  }

  if (request.method === 'POST' && action === 'upload') {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return jsonResponse({ error: 'Multipart field "file" is required.' }, 400, cors);
    }

    const customPath = sanitizeKey(formData.get('path'));
    const folder = sanitizeKey(formData.get('folder') || 'uploads');
    const safeName = sanitizeKey(file.name || 'file').replace(/\//g, '_');
    const key = customPath || `${folder}/${Date.now()}-${safeName}`;
    const contentType = file.type || 'application/octet-stream';
    const kind = contentType.startsWith('video/') ? 'video' : 'image';

    await env.MEDIA_BUCKET.put(key, file.stream(), {
      httpMetadata: { contentType }
    });

    const requestOrigin = new URL(request.url).origin;
    const publicBase = env.R2_PUBLIC_URL
      ? env.R2_PUBLIC_URL.replace(/\/+$/, '')
      : `${requestOrigin}/api/media`;
    const url = `${publicBase}/${key}`;

    if (env.DB) {
      await env.DB.prepare(
        `INSERT INTO media_assets (id, kind, provider, url, r2_key, folder, filename, mime_type, size_bytes)
         VALUES (?, ?, 'cloudflare-r2', ?, ?, ?, ?, ?, ?)`
      )
        .bind(key, kind, url, key, folder, file.name || safeName, contentType, file.size || 0)
        .run();
    }

    return jsonResponse({ ok: true, key, url, kind, provider: 'cloudflare-r2' }, 201, cors);
  }

  if (request.method === 'DELETE' && action) {
    const key = sanitizeKey(decodeURIComponent(segments.slice(2).join('/')));
    await env.MEDIA_BUCKET.delete(key);
    if (env.DB) {
      await env.DB.prepare('DELETE FROM media_assets WHERE r2_key = ? OR id = ?')
        .bind(key, key)
        .run();
    }
    return jsonResponse({ ok: true, key }, 200, cors);
  }

  return jsonResponse({ error: 'Method not allowed' }, 405, cors);
}

async function handleAnalyticsTrack(request, env, cors) {
  if (!env.DB) {
    return jsonResponse({ ok: false, skipped: true }, 200, cors);
  }
  const body = await request.json().catch(() => ({}));
  const today = new Date().toISOString().slice(0, 10);
  const page = String(body.page || 'home').slice(0, 80);
  const device = ['mobile', 'tablet', 'desktop'].includes(body.device) ? body.device : 'desktop';
  const source = String(body.source || 'direct').slice(0, 40);
  const visitorId = String(body.visitorId || '').slice(0, 64);

  const row = await env.DB.prepare(
    'SELECT data FROM kv_docs WHERE collection = ? AND doc_id = ?'
  )
    .bind('analytics_daily', today)
    .first();

  let doc = {
    id: today,
    date: today,
    views: 0,
    uniqueVisitors: 0,
    visitors: {},
    pages: {},
    devices: { mobile: 0, tablet: 0, desktop: 0 },
    sources: {}
  };

  if (row && row.data) {
    try {
      const parsed = JSON.parse(row.data);
      if (parsed && typeof parsed === 'object') {
        doc = {
          ...doc,
          ...parsed,
          visitors: parsed.visitors && typeof parsed.visitors === 'object' ? parsed.visitors : {},
          pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
          devices: { mobile: 0, tablet: 0, desktop: 0, ...(parsed.devices || {}) },
          sources: parsed.sources && typeof parsed.sources === 'object' ? parsed.sources : {}
        };
      }
    } catch {}
  }

  doc.views = Number(doc.views || 0) + 1;
  doc.pages[page] = Number(doc.pages[page] || 0) + 1;
  doc.devices[device] = Number(doc.devices[device] || 0) + 1;
  doc.sources[source] = Number(doc.sources[source] || 0) + 1;

  if (visitorId && Object.keys(doc.visitors).length < 5000) {
    doc.visitors[visitorId] = 1;
  }
  doc.uniqueVisitors = Object.keys(doc.visitors).length || doc.views;

  await env.DB.prepare(
    `INSERT INTO kv_docs (collection, doc_id, data, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(collection, doc_id) DO UPDATE SET data = excluded.data, updated_at = datetime('now')`
  )
    .bind('analytics_daily', today, JSON.stringify(doc))
    .run();

  return jsonResponse({ ok: true, date: today, views: doc.views }, 200, cors);
}

export default {
  async fetch(request, env) {
    const cors = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      const url = new URL(request.url);
      const segments = url.pathname.split('/').filter(Boolean);

      if (segments[0] !== 'api') {
        return jsonResponse({ ok: true, message: 'Srivari Dasudu Cloudflare API' }, 200, cors);
      }

      if (segments[1] === 'health' && request.method === 'GET') {
        return await handleHealth(env, cors);
      }
      if (segments[1] === 'analytics' && segments[2] === 'track' && request.method === 'POST') {
        return await handleAnalyticsTrack(request, env, cors);
      }
      if (segments[1] === 'auth' && segments[2] === 'login' && request.method === 'POST') {
        return await handleAuthLogin(request, env, cors);
      }
      if (segments[1] === 'auth' && segments[2] === 'verify' && request.method === 'GET') {
        return await handleAuthVerify(request, env, cors);
      }
      if (segments[1] === 'db') {
        return await handleDbRequest(request, env, segments, cors);
      }
      if (segments[1] === 'video') {
        return await handleVideoRequest(request, env, segments, cors);
      }
      if (segments[1] === 'media') {
        return await handleMediaRequest(request, env, segments, cors);
      }

      return jsonResponse({ error: 'Not found' }, 404, cors);
    } catch (err) {
      return jsonResponse({ error: err?.message || 'Internal Worker Error' }, 500, cors);
    }
  }
};

