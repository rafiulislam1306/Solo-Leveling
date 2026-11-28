import { PersistedSystemState } from '../types/system';
import { BackgroundAlert } from './backgroundEngine';
import { savePersistedState } from './storage';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface BackgroundCapabilities {
  notifications: NotificationPermissionState;
  serviceWorkerSupported: boolean;
  wakeLockSupported: boolean;
  appBadgeSupported: boolean;
  persistentStorageSupported: boolean;
  isStandalonePwa: boolean;
}

interface NavigatorExtensions {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
  standalone?: boolean;
}

export interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
}

const SENT_ALERTS_SESSION_KEY = 'hunters_system_sent_alerts_v1';
const SYNC_CHANNEL_NAME = 'hunters-system-state-sync-v1';

export function getBackgroundCapabilities(): BackgroundCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      notifications: 'unsupported',
      serviceWorkerSupported: false,
      wakeLockSupported: false,
      appBadgeSupported: false,
      persistentStorageSupported: false,
      isStandalonePwa: false,
    };
  }

  const nav = navigator as unknown as NavigatorExtensions;
  const notifPerm: NotificationPermissionState =
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  const isStandalonePwa =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true;

  return {
    notifications: notifPerm,
    serviceWorkerSupported: 'serviceWorker' in navigator,
    wakeLockSupported: Boolean(nav.wakeLock && typeof nav.wakeLock.request === 'function'),
    appBadgeSupported: typeof nav.setAppBadge === 'function',
    persistentStorageSupported: Boolean(navigator.storage && typeof navigator.storage.persist === 'function'),
    isStandalonePwa,
  };
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted') return 'granted';
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission ?? 'denied';
  }
}

function getAppIconUrl(): string {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
  return `${base}pwa-192x192.png`;
}

/**
 * Dispatches an OS-level notification. Prefers ServiceWorkerRegistration.showNotification
 * (required on Android Chrome PWAs) and falls back to the Notification constructor.
 */
export async function dispatchOsNotification(alert: BackgroundAlert): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const icon = getAppIconUrl();
  const options: NotificationOptions = {
    body: alert.body,
    icon,
    badge: icon,
    tag: alert.tag,
    requireInteraction: alert.requireInteraction ?? false,
    data: {
      category: alert.category,
      timestamp: Date.now(),
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race<ServiceWorkerRegistration | null>([
        navigator.serviceWorker.ready,
        new Promise((resolve) => window.setTimeout(() => resolve(null), 1500)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(alert.title, options);
        return true;
      }
    }
  } catch {
    // Fall through to standard Notification constructor
  }

  try {
    new Notification(alert.title, options);
    return true;
  } catch {
    return false;
  }
}

export async function acquireScreenWakeLock(): Promise<WakeLockSentinelLike | null> {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as NavigatorExtensions;
  if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') return null;
  try {
    return await nav.wakeLock.request('screen');
  } catch {
    return null;
  }
}

export async function releaseScreenWakeLock(sentinel: WakeLockSentinelLike | null): Promise<void> {
  if (!sentinel || sentinel.released) return;
  try {
    await sentinel.release();
  } catch {
    // Ignore already-released wake locks
  }
}

export async function syncAppBadge(count: number, enabled: boolean): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as unknown as NavigatorExtensions;
  try {
    if (enabled && count > 0 && typeof nav.setAppBadge === 'function') {
      await nav.setAppBadge(count);
    } else if (typeof nav.clearAppBadge === 'function') {
      await nav.clearAppBadge();
    }
  } catch {
    // Ignore unsupported platform badge errors
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  try {
    const already = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    if (already) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export function loadSentAlertKeys(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(SENT_ALERTS_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSentAlertKeys(keys: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SENT_ALERTS_SESSION_KEY, JSON.stringify(keys));
  } catch {
    // Ignore private-mode storage errors
  }
}

/**
 * Synchronously flushes lastActiveAtMs to localStorage right as the browser tab
 * hides or the mobile OS suspends the PWA, improving overnight sleep accuracy.
 */
export function flushLastActiveTimestamp(state: PersistedSystemState, nowMs: number = Date.now()): void {
  savePersistedState({
    ...state,
    sleepWake: {
      ...state.sleepWake,
      lastActiveAtMs: nowMs,
    },
  });
}

export interface CrossTabSyncHandle {
  broadcast: (updatedAtMs: number) => void;
  close: () => void;
}

/**
 * Keeps multiple open tabs/windows synchronized so completing a quest or timer
 * in one tab immediately reflects in another without clobbering localStorage.
 */
export function createCrossTabSync(onExternalUpdate: () => void): CrossTabSyncHandle {
  if (typeof window === 'undefined') {
    return { broadcast: () => {}, close: () => {} };
  }

  const instanceId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let channel: BroadcastChannel | null = null;

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<{ sender?: string }>) => {
        if (event.data?.sender && event.data.sender !== instanceId) {
          onExternalUpdate();
        }
      };
    } catch {
      channel = null;
    }
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === 'solo_leveling_productivity_state_v1' && event.newValue) {
      onExternalUpdate();
    }
  };
  window.addEventListener('storage', handleStorage);

  return {
    broadcast: (updatedAtMs: number) => {
      try {
        channel?.postMessage({ sender: instanceId, updatedAtMs });
      } catch {
        // Ignore closed channel errors
      }
    },
    close: () => {
      window.removeEventListener('storage', handleStorage);
      try {
        channel?.close();
      } catch {
        // Ignore
      }
    },
  };
}
