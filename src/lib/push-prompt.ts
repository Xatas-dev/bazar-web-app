import { create } from "zustand";

/**
 * Asking for notifications outside «Мой аккаунт»: the popup after sign-in and the phone home
 * card. One «Не сейчас» quiets both for two weeks; the account page always has the button.
 */
const SNOOZE_KEY = "push-prompt-dismissed-at";
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000;

function readSnoozed() {
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    return raw !== null && Date.now() - Number(raw) < SNOOZE_MS;
  } catch {
    return false;
  }
}

interface PushPromptState {
  snoozed: boolean;
  /** A sign-in just finished on this page load (the login round trip, not a live session) */
  signedInNow: boolean;
  markSignedIn: () => void;
  /** The popup has decided (shown or not): once per sign-in */
  consumeSignedIn: () => void;
  /** The sign-in popup is on screen: other asks (home card, install sheet) wait */
  loginOpen: boolean;
  setLoginOpen: (open: boolean) => void;
  snooze: () => void;
}

export const usePushPromptStore = create<PushPromptState>((set) => ({
  snoozed: readSnoozed(),
  signedInNow: false,
  markSignedIn: () => set({ signedInNow: true }),
  consumeSignedIn: () => set({ signedInNow: false }),
  loginOpen: false,
  setLoginOpen: (loginOpen) => set({ loginOpen }),
  snooze: () => {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now()));
    } catch {
      // Storage unavailable: the ask may come back next visit
    }
    set({ snoozed: true });
  },
}));
