import { useState, useEffect, useCallback } from 'react';
import { sortSevasAlphabetically } from '../utils/sortSevas';

function applySort(list, options) {
  if (!Array.isArray(list)) return list;
  if (typeof options?.sortFn === 'function') return options.sortFn(list);
  return options?.sortAlphabetically ? sortSevasAlphabetically(list) : list;
}

function readStorage(storageKey, fallback, options = {}) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return applySort(fallback, options);
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      const result = Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
      return applySort(result, options);
    }
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : fallback;
  } catch {
    return applySort(fallback, options);
  }
}

export function useCloudCollection(storageKey, fallbackData, fetchFn, updateEventName, options = {}) {
  const sortAlphabetically = Boolean(options?.sortAlphabetically);
  const sortFn = options?.sortFn;
  const [data, setData] = useState(() => readStorage(storageKey, fallbackData, { sortAlphabetically, sortFn }));

  const syncLocal = useCallback(() => {
    setData(readStorage(storageKey, fallbackData, { sortAlphabetically, sortFn }));
  }, [storageKey, fallbackData, sortAlphabetically, sortFn]);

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
            const next = applySort(remote, { sortAlphabetically, sortFn });
            setData(next);
            try {
              localStorage.setItem(storageKey, JSON.stringify(next));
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

