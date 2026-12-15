import { getAllDocs, saveDoc, removeDoc } from './adminDataService';

const ADMIN_USERS_COLLECTION = 'adminUsers';
const ADMIN_USERS_STORAGE_KEY = 'srivari_admin_users';
const ADMIN_SESSION_USER_KEY = 'srivari_admin_user';

export const MASTER_ADMIN_EMAIL = 'srivaridasuduofficial@gmail.com';
// SHA-256 of 'Srivaridasudu@2026'
const MASTER_ADMIN_HASH = 'b94b5ba89ae655fd5c468fc1411780dd8e7c6616701b168efe849db7405a7562';

export async function hashPassword(plainText) {
  const text = String(plainText || '');
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return text;
}

export function getStoredAdminUsers() {
  try {
    const raw = localStorage.getItem(ADMIN_USERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredAdminUsers(list) {
  try {
    localStorage.setItem(ADMIN_USERS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export async function syncAdminUsersFromCloud() {
  const local = getStoredAdminUsers();
  try {
    const cloud = await getAllDocs(ADMIN_USERS_COLLECTION);
    if (Array.isArray(cloud) && cloud.length > 0) {
      const byId = new Map();
      local.forEach((u) => {
        if (u?.id) byId.set(u.id, u);
      });
      cloud.forEach((u) => {
        const id = u.id || u._id;
        if (id) byId.set(id, { ...u, id });
      });
      const merged = Array.from(byId.values());
      writeStoredAdminUsers(merged);
      return merged;
    }
  } catch {
    // keep local
  }
  return local;
}

export async function addOrUpdateAdminUser({ id, name, email, role = 'Admin', password = '', active = true }) {
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail) throw new Error('Email is required.');
  if (normEmail === MASTER_ADMIN_EMAIL) {
    throw new Error('This email is reserved for the Primary Master Admin.');
  }

  const current = await syncAdminUsersFromCloud();
  const existing = current.find((u) => (id && u.id === id) || u.email?.toLowerCase() === normEmail);
  const passwordHash = password ? await hashPassword(password) : existing?.passwordHash || '';
  if (!passwordHash) {
    throw new Error('Password is required for a new admin.');
  }

  const record = {
    id: existing?.id || id || `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || '').trim() || normEmail.split('@')[0],
    email: normEmail,
    role: String(role || 'Admin').trim(),
    passwordHash,
    active: active !== false,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const next = existing
    ? current.map((u) => (u.id === existing.id ? record : u))
    : [record, ...current];
  writeStoredAdminUsers(next);

  try {
    await saveDoc(ADMIN_USERS_COLLECTION, record.id, record);
  } catch {}

  return next;
}

export async function deleteAdminUser(id) {
  const current = getStoredAdminUsers();
  const next = current.filter((u) => u.id !== id);
  writeStoredAdminUsers(next);
  try {
    await removeDoc(ADMIN_USERS_COLLECTION, id);
  } catch {}
  return next;
}

export async function authenticateAdmin(emailInput, passwordInput) {
  const normEmail = String(emailInput || '').trim().toLowerCase();
  const pass = String(passwordInput || '');
  if (!normEmail || !pass) {
    return { ok: false, error: 'Please enter email and password.' };
  }

  const passHash = await hashPassword(pass);

  // 1. Primary Master Admin check
  if (normEmail === MASTER_ADMIN_EMAIL && passHash === MASTER_ADMIN_HASH) {
    return {
      ok: true,
      user: {
        email: MASTER_ADMIN_EMAIL,
        name: 'Primary Admin',
        role: 'Master Admin',
        uid: 'master-admin'
      }
    };
  }

  // 2. Added Admins check (Cloudflare D1 + localStorage)
  const admins = await syncAdminUsersFromCloud();
  const matched = admins.find(
    (u) =>
      u?.email?.toLowerCase() === normEmail &&
      u?.active !== false &&
      u?.passwordHash === passHash
  );
  if (matched) {
    return {
      ok: true,
      user: {
        email: matched.email,
        name: matched.name || matched.email,
        role: matched.role || 'Admin',
        uid: matched.id
      }
    };
  }

  return { ok: false, error: 'Invalid email or password.' };
}

export function getStoredSessionUser() {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSessionUser(user) {
  try {
    if (user) {
      localStorage.setItem(ADMIN_SESSION_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(ADMIN_SESSION_USER_KEY);
    }
  } catch {}
}
