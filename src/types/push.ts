/** bazar-notification API: GET /v1/vapid-public-key */
export interface VapidPublicKeyResponse {
  publicKey: string;
}

/** bazar-notification API: PUT /v1/push-targets (the body is `PushSubscription.toJSON()`) */
export interface PushTargetRequest {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushTargetResponse {
  endpoint: string;
  createdAt: string;
  updatedAt: string;
}

/** What the server sends in a push (built by bazar-notification, < 4 KB) */
export interface PushPayload {
  title: string;
  body: string;
  /** `chat-{spaceId}` for chat messages: a newer push replaces the older one */
  tag?: string;
  url: string;
  /** Space avatar, absolute URL; null when the space has none (then the app icon is shown) */
  icon?: string | null;
}

/**
 * The last subscription the server knows about, kept in IndexedDB so the service worker
 * can read it too (`public/sw.js` uses the same database, store and key).
 */
export interface PushSyncRecord {
  endpoint: string | null;
  userId: string | null;
  /** ms since epoch; 0 forces a sync on the next launch */
  syncedAt: number;
  /** base64url VAPID public key the subscription was made with */
  vapidKey: string | null;
  /** API base for the service worker (`/api/bazar-notification` or `/bazar-notification` in dev) */
  apiBase: string;
}

/**
 * Where this device stands with push, as the account page shows it:
 * - `unsupported`: no Push API (old browser, insecure context)
 * - `ios-install`: iPhone/iPad in a browser tab, push only works from the Home Screen app
 * - `ios-outdated`: iOS older than 16.4
 * - `denied`: the user blocked notifications in the browser
 * - `off` / `on`: no subscription / subscribed on this device
 */
export type PushStatus = "loading" | "unsupported" | "ios-install" | "ios-outdated" | "denied" | "off" | "on";

/** Per-space push level (bazar-notification preferences); no stored setting means `all` */
export type PushLevel = "all" | "none";

/** GET /v1/preferences: every space the user is an active member of */
export interface PushPreferencesResponse {
  spaces: { spaceId: number; level: PushLevel }[];
}

/** PUT /v1/preferences/spaces/{spaceId} */
export interface SpacePushLevelRequest {
  level: PushLevel;
}

export interface SpacePushLevelResponse {
  spaceId: number;
  level: PushLevel;
}
