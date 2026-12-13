import { useState, useEffect, useCallback } from 'react';

function readStorage(storageKey, fallback) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
    }
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : fallback;
  } catch {
    return fallback;
  }
}

export function useCloudCollection(storageKey, fallbackData, fetchFn, updateEventName) {
  const [data, setData] = useState(() => readStorage(storageKey, fallbackData));

  const syncLocal = useCallback(() => {
    setData(readStorage(storageKey, fallbackData));
  }, [storageKey, fallbackData]);

  useEffect(() => {
    if (updateEventName) {
      window.addEventListener(updateEventName, syncLocal);
    }
    const onStorage = (e) => {
      if (!e.key || e.key === storageKey) syncLocal();
    };
    window.addEventListener('storage', onStorage);

    let active = true;
    if (typeof fetchFn === 'function') {
      fetchFn()
        .then((remote) => {
          if (active && Array.isArray(remote) && remote.length > 0) {
            setData(remote);
            try {
              localStorage.setItem(storageKey, JSON.stringify(remote));
            } catch {}
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (updateEventName) {
        window.removeEventListener(updateEventName, syncLocal);
      }
      window.removeEventListener('storage', onStorage);
    };
  }, [storageKey, fetchFn, updateEventName, syncLocal]);

  return data;
}

export function useCloudDocument(storageKey, fallbackDoc, fetchFn, updateEventName) {
  const [data, setData] = useState(() => readStorage(storageKey, fallbackDoc));

  const syncLocal = useCallback(() => {
    setData(readStorage(storageKey, fallbackDoc));
  }, [storageKey, fallbackDoc]);

  useEffect(() => {
    if (updateEventName) {
      window.addEventListener(updateEventName, syncLocal);
    }
    const onStorage = (e) => {
      if (!e.key || e.key === storageKey) syncLocal();
    };
    window.addEventListener('storage', onStorage);

    let active = true;
    if (typeof fetchFn === 'function') {
      fetchFn()
        .then((remote) => {
          if (active && remote && typeof remote === 'object') {
            const merged = { ...fallbackDoc, ...remote };
            setData(merged);
            try {
              localStorage.setItem(storageKey, JSON.stringify(merged));
            } catch {}
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      if (updateEventName) {
        window.removeEventListener(updateEventName, syncLocal);
      }
      window.removeEventListener('storage', onStorage);
    };
  }, [storageKey, fallbackDoc, fetchFn, updateEventName, syncLocal]);

  return data;
}

