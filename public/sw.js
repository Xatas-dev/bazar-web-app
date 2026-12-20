/* Bazar service worker: Web Push from bazar-notification (RFC «Сервис уведомлений», 5.5) and app updates. */

const FALLBACK_URL = '/spaces';
const DEFAULT_API_BASE = '/api/bazar-notification';
const ICON = '/icons/icon-192.png';
/** How long to wait for an open tab to answer before deciding by its URL */
const CLIENT_REPLY_TIMEOUT_MS = 500;

// ── IndexedDB: the last sync with the server (same names as src/lib/push-db.ts) ──

const DB_NAME = 'bazar-push';
const STORE = 'kv';
const SYNC_KEY = 'sync';

const openDb = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const idb = async (mode, action) => {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

const readSync = () => idb('readonly', (store) => store.get(SYNC_KEY)).catch(() => null);
const writeSync = (record) => idb('readwrite', (store) => store.put(record, SYNC_KEY)).catch(() => undefined);

// ── Helpers ──

/**
 * WebKit (Safari on macOS, every browser on iOS) revokes the subscription after three pushes
 * without a shown notification, so there a notification is always shown.
 */
const isWebKit = (() => {
  const ua = self.navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/AppleWebKit/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android|FxiOS/.test(ua));
})();

/** Same-origin URL from the payload, or the space list */
const safeUrl = (value) => {
  try {
    const url = new URL(typeof value === 'string' ? value : FALLBACK_URL, self.location.origin);
    if (url.origin === self.location.origin) return url;
  } catch {
    // fall through
  }
  return new URL(FALLBACK_URL, self.location.origin);
};

/** The space avatar from the payload (an absolute http(s) URL), or the app icon */
const safeIcon = (value) => {
  try {
    if (typeof value === 'string' && value) {
      const url = new URL(value, self.location.origin);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    }
  } catch {
    // fall through
  }
  return ICON;
};

const parsePayload = (event) => {
  try {
    const data = event.data ? event.data.json() : null;
    if (data && typeof data.title === 'string' && typeof data.body === 'string') {
      return {
        title: data.title,
        body: data.body,
        tag: typeof data.tag === 'string' && data.tag ? data.tag : undefined,
        url: safeUrl(data.url).href,
        icon: safeIcon(data.icon),
      };
    }
  } catch (error) {
    console.error('[WebPush][SW] Unreadable push payload', error);
  }
  return null;
};

/** Post a message to a tab and wait for its reply; null if it doesn't answer in time */
const ask = (client, message) =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), CLIENT_REPLY_TIMEOUT_MS);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(event.data ?? null);
    };
    try {
      client.postMessage(message, [channel.port2]);
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });

const windowClients = async () => {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return clients.filter((client) => new URL(client.url).origin === self.location.origin);
};

/**
 * Is the chat of this space on screen in a visible tab? The tab knows which module is open
 * (Чат or Файлы), the URL doesn't, so ask it; a tab that doesn't answer is judged by its URL.
 */
const isChatOnScreen = async (spaceId) => {
  const spacePath = `/spaces/${spaceId}`;
  const candidates = (await windowClients()).filter(
    (client) => client.visibilityState === 'visible' && new URL(client.url).pathname === spacePath,
  );
  if (candidates.length === 0) return false;

  const answers = await Promise.all(
    candidates.map((client) => ask(client, { type: 'IS_CHAT_OPEN', spaceId: Number(spaceId) })),
  );
  return answers.some((answer) => answer === null || answer.open === true);
};

const chatSpaceId = (tag) => {
  const match = /^chat-(\d+)$/.exec(tag || '');
  return match ? match[1] : null;
};

// ── Push ──

self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      const payload = parsePayload(event);

      if (!payload) {
        // Nothing sensible to show, but WebKit still needs a notification
        if (isWebKit) {
          await self.registration.showNotification('Bazar', {
            body: 'Новое уведомление',
            icon: ICON,
            data: { url: safeUrl(FALLBACK_URL).href },
          });
        }
        return;
      }

      const spaceId = chatSpaceId(payload.tag);
      if (!isWebKit && spaceId !== null && (await isChatOnScreen(spaceId))) return;

      await self.registration.showNotification(payload.title, {
        body: payload.body,
        tag: payload.tag,
        icon: payload.icon,
        lang: 'ru',
        data: { url: payload.url },
      });
    })(),
  );
});

// ── Click: focus an open window and route there, or open one ──

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safeUrl(event.notification.data && event.notification.data.url);
  const path = target.pathname + target.search + target.hash;

  event.waitUntil(
    (async () => {
      const clients = await windowClients();
      const client =
        clients.find((c) => c.focused) || clients.find((c) => c.visibilityState === 'visible') || clients[0];

      if (client) {
        try {
          await client.focus();
        } catch {
          // Focus may be refused; still route the tab
        }
        // The app navigates with its router (no reload); an old or busy tab is navigated directly
        const answer = await ask(client, { type: 'NAVIGATE', url: path });
        if (answer && answer.ok) return;
        try {
          if (await client.navigate(target.href)) return;
        } catch {
          // Uncontrolled tab: open a new window instead
        }
      }

      await self.clients.openWindow(target.href);
    })(),
  );
});

// ── The push service replaced the subscription: subscribe again and tell the server ──

const readXsrfToken = async () => {
  try {
    if (self.cookieStore) {
      const cookie = await self.cookieStore.get('XSRF-TOKEN');
      return cookie ? cookie.value : null;
    }
  } catch {
    // ignore
  }
  return null;
};

const base64UrlToBytes = (value) => {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob(padded);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
};

const notifyClients = async (message) => {
  (await windowClients()).forEach((client) => client.postMessage(message));
};

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const record = await readSync();
      // Never enabled through bazar-notification on this device: nothing to renew
      if (!record) return;

      let subscription = event.newSubscription || null;
      if (!subscription) {
        const key =
          (event.oldSubscription && event.oldSubscription.options.applicationServerKey) ||
          (record.vapidKey ? base64UrlToBytes(record.vapidKey) : null);
        if (key) {
          subscription = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
        }
      }

      let synced = false;
      if (subscription) {
        try {
          const headers = { 'Content-Type': 'application/json' };
          const xsrf = await readXsrfToken();
          if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;
          const response = await fetch(`${record.apiBase || DEFAULT_API_BASE}/v1/push-targets`, {
            method: 'PUT',
            credentials: 'include',
            headers,
            body: JSON.stringify(subscription.toJSON()),
          });
          synced = response.ok;
        } catch (error) {
          console.warn('[WebPush][SW] Could not send the renewed subscription', error);
        }
      }

      // If the server didn't get it, the next app launch sends it (syncedAt 0 forces a sync)
      await writeSync({
        ...record,
        endpoint: synced && subscription ? subscription.endpoint : null,
        syncedAt: synced ? Date.now() : 0,
      });
      await notifyClients({ type: 'PUSH_SUBSCRIPTION_CHANGED' });
    })().catch((error) => console.error('[WebPush][SW] pushsubscriptionchange failed', error)),
  );
});

// ── App updates: the page asks the waiting worker to take over ──

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
