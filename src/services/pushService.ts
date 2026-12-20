import { create } from 'zustand';
import { isAxiosError } from 'axios';
import { notificationAxiosInstance } from '@/lib/axios';
import { clearPushSync, readPushSync, writePushSync } from '@/lib/push-db';
import { getIosVersion, usePwaInstallStore } from '@/lib/pwaInstall';
import type { PushStatus, PushSyncRecord, PushTargetRequest, VapidPublicKeyResponse } from '@/types/push';

/**
 * Web Push through bazar-notification (RFC «Сервис уведомлений», 5.5).
 *
 * - Permission is asked only from a click (the account switch, the home card, the sign-in popup).
 * - Every launch with a session re-sends the subscription when it changed, belongs to another
 *   account or wasn't sent for a day (IndexedDB remembers the last sync).
 * - A launch without a session, sign-out and «Выключить» drop the subscription.
 * - The service worker (`public/sw.js`) asks open tabs whether a space chat is on screen and
 *   hands notification clicks to the router; both go through the message listener below.
 */

const SERVICE_WORKER_URL = '/sw.js';
const SYNC_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const API_BASE = notificationAxiosInstance.defaults.baseURL ?? '/api/bazar-notification';

export const chatNotificationTag = (spaceId: number) => `chat-${spaceId}`;

// ── Encoding ──

const base64UrlToBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
};

const bytesToBase64Url = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const subscriptionKey = (subscription: PushSubscription): string | null => {
  const key = subscription.options?.applicationServerKey;
  return key ? bytesToBase64Url(key) : null;
};

const toTargetRequest = (subscription: PushSubscription): PushTargetRequest => {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('Push subscription has no keys');
  }
  return { endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } };
};

// ── Environment ──

export const isPushSupported = (): boolean =>
  typeof window !== 'undefined'
  && window.isSecureContext
  && 'serviceWorker' in navigator
  && 'PushManager' in window
  && 'Notification' in window;

let registrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

/** Registers `sw.js` once per page load; null where service workers aren't available */
export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return Promise.resolve(null);
  registrationPromise ??= navigator.serviceWorker
    .register(SERVICE_WORKER_URL, { scope: '/' })
    .catch((error) => {
      console.error('[WebPush] Service worker registration failed', error);
      registrationPromise = null;
      return null;
    });
  return registrationPromise;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await registerServiceWorker();
  if (!registration) return null;
  try {
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

// ── Server ──

let vapidKeyPromise: Promise<string> | null = null;

/** The server's VAPID public key, fetched once per page load */
function getVapidKey(): Promise<string> {
  vapidKeyPromise ??= notificationAxiosInstance
    .get<VapidPublicKeyResponse>('/v1/vapid-public-key', { skipErrorToast: true })
    .then((response) => response.data.publicKey)
    .catch((error) => {
      vapidKeyPromise = null;
      throw error;
    });
  return vapidKeyPromise;
}

async function sendTarget(subscription: PushSubscription, userId: string, vapidKey: string, showErrors: boolean) {
  await notificationAxiosInstance.put('/v1/push-targets', toTargetRequest(subscription), { skipErrorToast: !showErrors });
  const record: PushSyncRecord = {
    endpoint: subscription.endpoint,
    userId,
    syncedAt: Date.now(),
    vapidKey,
    apiBase: API_BASE,
  };
  await writePushSync(record);
}

async function deleteTarget(endpoint: string) {
  await notificationAxiosInstance.delete('/v1/push-targets', {
    params: { endpoint },
    skipErrorToast: true,
  });
}

// ── Status for the UI ──

interface PushState {
  status: PushStatus;
  /** Enabling or disabling right now */
  busy: boolean;
}

export const usePushStore = create<PushState>(() => ({ status: 'loading', busy: false }));

async function computeStatus(): Promise<PushStatus> {
  const { isIos, isStandalone } = usePwaInstallStore.getState();
  const iosVersion = isIos ? getIosVersion() : null;
  const iosTooOld = !!iosVersion && (iosVersion[0] < 16 || (iosVersion[0] === 16 && iosVersion[1] < 4));

  if (isIos && !isStandalone) return iosTooOld ? 'ios-outdated' : 'ios-install';
  if (!isPushSupported()) return isIos ? 'ios-outdated' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'off';
  return (await currentSubscription()) ? 'on' : 'off';
}

export async function refreshPushStatus() {
  const status = await computeStatus();
  usePushStore.setState({ status });
}

// ── Lifecycle ──

let currentUserId: string | null = null;

/**
 * Launch with a session: re-send the subscription if the server may not have it
 * (new endpoint, another account on this device, or a day since the last sync).
 * Subscriptions made with another key (the old bazar-chat one) are made again.
 */
export async function syncPushOnLaunch(userId: string, force = false): Promise<void> {
  currentUserId = userId;
  try {
    let subscription = await currentSubscription();
    if (!subscription || Notification.permission !== 'granted') {
      if (!subscription) await clearPushSync();
      return;
    }

    const record = await readPushSync();
    const ownKey = subscriptionKey(subscription);
    let vapidKey = record?.vapidKey ?? null;
    if (!vapidKey || (ownKey && ownKey !== vapidKey)) vapidKey = await getVapidKey();

    // Some browsers don't expose the key: then trust our own record of this endpoint
    const keyMatches = ownKey ? ownKey === vapidKey : record?.endpoint === subscription.endpoint;
    if (!keyMatches) {
      await subscription.unsubscribe();
      const registration = await registerServiceWorker();
      if (!registration) return;
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(vapidKey),
      });
      force = true;
    }

    const stale =
      force
      || !record
      || record.endpoint !== subscription.endpoint
      || record.userId !== userId
      || Date.now() - record.syncedAt > SYNC_MAX_AGE_MS;
    if (stale) await sendTarget(subscription, userId, vapidKey, false);
  } catch (error) {
    console.warn('[WebPush] Sync on launch failed', error);
  } finally {
    await refreshPushStatus();
  }
}

/** Warm the VAPID key so pressing the button can subscribe without a network wait (iOS needs the gesture) */
export function prefetchVapidKey() {
  if (isPushSupported()) getVapidKey().catch(() => undefined);
}

export type EnableResult = 'on' | 'denied' | 'dismissed' | 'failed';

/** Turn push on: must run straight from a click */
export async function enablePush(userId: string): Promise<EnableResult> {
  if (!isPushSupported()) return 'failed';
  usePushStore.setState({ busy: true });
  currentUserId = userId;
  let subscription: PushSubscription | null = null;
  try {
    // First thing in the gesture: Safari won't show the prompt after other awaits
    const permission =
      Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission === 'denied') return 'denied';
    if (permission !== 'granted') return 'dismissed';

    const registration = await registerServiceWorker();
    if (!registration) return 'failed';
    const vapidKey = await getVapidKey();
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(vapidKey),
    });
    await sendTarget(subscription, userId, vapidKey, false);
    return 'on';
  } catch (error) {
    console.error('[WebPush] Enabling failed', error);
    // The server doesn't know this subscription: don't pretend it works
    if (subscription) await subscription.unsubscribe().catch(() => undefined);
    await clearPushSync();
    if (isAxiosError(error)) console.warn('[WebPush] Server said', error.response?.data);
    return 'failed';
  } finally {
    usePushStore.setState({ busy: false });
    await refreshPushStatus();
  }
}

/**
 * «Выключить уведомления на этом устройстве» and sign-out: tell the server, then unsubscribe
 * even if that failed (the server drops the target on its next 410).
 */
export async function disablePush(): Promise<void> {
  usePushStore.setState({ busy: true });
  try {
    const subscription = await currentSubscription();
    if (subscription) {
      await deleteTarget(subscription.endpoint).catch((error) =>
        console.warn('[WebPush] Server delete failed, unsubscribing anyway', error),
      );
      await subscription.unsubscribe().catch(() => undefined);
    }
    await clearPushSync();
  } finally {
    usePushStore.setState({ busy: false });
    await refreshPushStatus();
  }
}

/** Launch without a session: nobody to notify on this device any more */
export async function dropPushWithoutSession(): Promise<void> {
  currentUserId = null;
  const subscription = await currentSubscription();
  if (subscription) await subscription.unsubscribe().catch(() => undefined);
  if (subscription) await clearPushSync();
}

// ── Open chat and messages from the service worker ──

let openChatSpaceId: number | null = null;

const isChatOnScreen = (spaceId: number) => openChatSpaceId === spaceId && document.visibilityState === 'visible';

/** Close shown chat notifications for a space: you're looking at it now */
async function closeChatNotifications(spaceId: number) {
  const registration = await registerServiceWorker();
  if (!registration?.getNotifications) return;
  try {
    const shown = await registration.getNotifications({ tag: chatNotificationTag(spaceId) });
    shown.forEach((notification) => notification.close());
  } catch {
    // ignore
  }
}

/** The space page reports which chat is on screen (null: none) */
export function setOpenChat(spaceId: number | null) {
  openChatSpaceId = spaceId;
  if (spaceId !== null && document.visibilityState === 'visible') void closeChatNotifications(spaceId);
}

type Navigate = (url: string) => void;
let navigateInApp: Navigate | null = null;

/** The router's navigate, so notification clicks don't reload an open app */
export function setPushNavigator(navigate: Navigate | null) {
  navigateInApp = navigate;
}

let clientInitialized = false;

/** Listen to the service worker. Call once before React renders. */
export function initPushClient() {
  if (clientInitialized || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  clientInitialized = true;

  navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as { type?: string; spaceId?: unknown; url?: unknown } | null;
    const reply = event.ports[0];

    switch (data?.type) {
      case 'IS_CHAT_OPEN': {
        const spaceId = Number(data.spaceId);
        reply?.postMessage({ open: Number.isFinite(spaceId) && isChatOnScreen(spaceId) });
        break;
      }
      case 'NAVIGATE': {
        if (typeof data.url !== 'string' || !data.url.startsWith('/')) break;
        if (navigateInApp) navigateInApp(data.url);
        else window.location.assign(data.url);
        reply?.postMessage({ ok: true });
        break;
      }
      case 'PUSH_SUBSCRIPTION_CHANGED':
        if (currentUserId) void syncPushOnLaunch(currentUserId, true);
        break;
    }
  });

  // Deliver queued worker messages now rather than after the document finished parsing
  navigator.serviceWorker.startMessages();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && openChatSpaceId !== null) {
      void closeChatNotifications(openChatSpaceId);
    }
  });
}
