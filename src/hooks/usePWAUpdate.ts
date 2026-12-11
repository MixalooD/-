import { useCallback, useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import type { PWAUpdateStatus } from '../utils/pwaHelpers';

interface PWAUpdateSnapshot {
  needRefresh: boolean;
  offlineReady: boolean;
  status: PWAUpdateStatus;
  isApplying: boolean;
  lastCheckedAt: string | null;
}

type Listener = () => void;

const listeners = new Set<Listener>();

let initialized = false;
let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

let snapshot: PWAUpdateSnapshot = {
  needRefresh: false,
  offlineReady: false,
  status: 'idle',
  isApplying: false,
  lastCheckedAt: null,
};

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function setSnapshot(patch: Partial<PWAUpdateSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  emitChange();
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function waitForInstallingWorker(
  worker: ServiceWorker,
  timeoutMs = 4000
): Promise<'installed' | 'other'> {
  if (worker.state === 'installed') {
    return Promise.resolve('installed');
  }
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      worker.removeEventListener('statechange', handleStateChange);
      resolve('other');
    }, timeoutMs);

    const handleStateChange = () => {
      if (worker.state === 'installed') {
        window.clearTimeout(timer);
        worker.removeEventListener('statechange', handleStateChange);
        resolve('installed');
      } else if (worker.state === 'redundant' || worker.state === 'activated') {
        window.clearTimeout(timer);
        worker.removeEventListener('statechange', handleStateChange);
        resolve('other');
      }
    };

    worker.addEventListener('statechange', handleStateChange);
  });
}

export function initPWAUpdateManager() {
  if (initialized || typeof window === 'undefined') {
    return;
  }
  initialized = true;

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      setSnapshot({
        needRefresh: true,
        status: 'available',
        lastCheckedAt: formatNowTime(),
      });
    },
    onOfflineReady() {
      setSnapshot({
        offlineReady: true,
      });
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        swRegistration = registration;
        if (registration.waiting) {
          setSnapshot({
            needRefresh: true,
            status: 'available',
          });
        }
      }
    },
    onRegisterError() {
      // Keep app running normally if SW registration is unavailable in preview
    },
  });
}

async function resolveActiveRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (swRegistration) {
    return swRegistration;
  }
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        swRegistration = reg;
        return reg;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function checkForPWAUpdates(): Promise<PWAUpdateStatus> {
  if (typeof window === 'undefined') {
    return 'idle';
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setSnapshot({
      status: 'offline',
      lastCheckedAt: formatNowTime(),
    });
    return 'offline';
  }

  if (snapshot.needRefresh) {
    setSnapshot({
      status: 'available',
      lastCheckedAt: formatNowTime(),
    });
    return 'available';
  }

  setSnapshot({ status: 'checking' });

  try {
    const registration = await resolveActiveRegistration();

    if (registration) {
      await registration.update();

      if (registration.waiting) {
        setSnapshot({
          needRefresh: true,
          status: 'available',
          lastCheckedAt: formatNowTime(),
        });
        return 'available';
      }

      if (registration.installing) {
        const result = await waitForInstallingWorker(registration.installing);
        if (
          result === 'installed' &&
          (registration.waiting || navigator.serviceWorker?.controller)
        ) {
          setSnapshot({
            needRefresh: true,
            status: 'available',
            lastCheckedAt: formatNowTime(),
          });
          return 'available';
        }
      }

      setSnapshot({
        status: 'up-to-date',
        lastCheckedAt: formatNowTime(),
      });
      return 'up-to-date';
    }

    // Fallback check when SW is not active yet (e.g., fresh tab / sandbox preview)
    const baseUrl =
      typeof import.meta !== 'undefined' &&
      typeof import.meta.env?.BASE_URL === 'string'
        ? import.meta.env.BASE_URL
        : './';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const response = await fetch(`${normalizedBase}index.html`, {
      method: 'HEAD',
      cache: 'no-store',
    });

    if (response.ok) {
      setSnapshot({
        status: 'up-to-date',
        lastCheckedAt: formatNowTime(),
      });
      return 'up-to-date';
    }

    setSnapshot({
      status: 'error',
      lastCheckedAt: formatNowTime(),
    });
    return 'error';
  } catch {
    const nextStatus: PWAUpdateStatus =
      typeof navigator !== 'undefined' && !navigator.onLine
        ? 'offline'
        : 'error';
    setSnapshot({
      status: nextStatus,
      lastCheckedAt: formatNowTime(),
    });
    return nextStatus;
  }
}

export async function applyPWAUpdate(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }
  setSnapshot({ isApplying: true });

  try {
    if (updateSWFn) {
      await updateSWFn(true);
      return;
    }

    const registration = await resolveActiveRegistration();
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  } catch {
    window.location.reload();
  }
}

export async function forceReloadFromServer(): Promise<void> {
  if (typeof window === 'undefined') {
    return;
  }
  setSnapshot({ isApplying: true });

  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
    const registration = await resolveActiveRegistration();
    if (registration) {
      await registration.update();
    }
  } catch {
    // Proceed to hard reload even if cache cleanup fails
  }

  window.location.reload();
}

export function usePWAUpdate() {
  const [state, setState] = useState<PWAUpdateSnapshot>(snapshot);

  useEffect(() => {
    initPWAUpdateManager();
    const handleChange = () => setState(snapshot);
    listeners.add(handleChange);
    handleChange();
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  const checkForUpdates = useCallback(() => checkForPWAUpdates(), []);
  const applyUpdate = useCallback(() => applyPWAUpdate(), []);
  const forceReload = useCallback(() => forceReloadFromServer(), []);

  return {
    ...state,
    checkForUpdates,
    applyUpdate,
    forceReload,
  };
}
