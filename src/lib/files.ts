import type { V1GetNodesResponse } from "@/types/storage";

/** File-type tag kinds: each has its own spice tint; `other` is a quiet well */
export type FileKind = "dir" | "fig" | "pdf" | "img" | "vid" | "zip" | "other";
export type MediaKind = "image" | "video";

const EXTENSIONS: Record<Exclude<FileKind, "dir" | "other">, string[]> = {
  fig: ["fig", "sketch", "xd", "psd", "ai"],
  pdf: ["pdf"],
  img: ["png", "jpg", "jpeg", "gif", "webp", "svg", "heic", "bmp", "avif"],
  vid: ["mp4", "mov", "webm", "mkv", "avi", "m4v"],
  zip: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"],
};

/** Formats the browser can show in the viewer */
const VIEWABLE_IMAGE = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif"];
const VIEWABLE_VIDEO = ["mp4", "webm", "mov", "m4v"];

export const getNodeName = (node: V1GetNodesResponse) =>
  (node.nodeName ?? node.fileName ?? "Безымянный").trim() || "Безымянный";

export const getExtension = (name: string) => (name.includes(".") ? name.split(".").pop()?.toLowerCase() ?? "" : "");

export function getFileKind(node: V1GetNodesResponse): FileKind {
  if (node.type === "FOLDER") return "dir";
  const ext = getExtension(getNodeName(node));
  for (const [kind, list] of Object.entries(EXTENSIONS)) {
    if (list.includes(ext)) return kind as FileKind;
  }
  return "other";
}

/** «FIG», «PDF»; at most four letters so the 40px tag stays legible */
export function getExtLabel(node: V1GetNodesResponse): string {
  const ext = getExtension(getNodeName(node));
  return ext ? ext.slice(0, 4).toUpperCase() : "ФАЙЛ";
}

/** Pictures and videos open in the viewer instead of downloading */
export function getMediaKind(node: V1GetNodesResponse): MediaKind | null {
  if (node.type === "FOLDER") return null;
  const ext = getExtension(getNodeName(node));
  if (VIEWABLE_IMAGE.includes(ext)) return "image";
  if (VIEWABLE_VIDEO.includes(ext)) return "video";
  return null;
}

const SIZE_UNITS = ["Б", "КБ", "МБ", "ГБ", "ТБ"];

/** «24,6 МБ», «812 КБ», «0 Б» */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Б";
  const i = Math.min(SIZE_UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  const digits = i === 0 || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits).replace(".", ",").replace(/,0$/, "")} ${SIZE_UNITS[i]}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** «сегодня, 10:42», «вчера, 18:20», «25.11», «25.11.24» */
export function formatFileDate(value: string | null, now: Date = new Date()): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (diffDays <= 0) return `сегодня, ${time}`;
  if (diffDays === 1) return `вчера, ${time}`;
  const dayMonth = `${pad(date.getDate())}.${pad(date.getMonth() + 1)}`;
  return date.getFullYear() === now.getFullYear() ? dayMonth : `${dayMonth}.${String(date.getFullYear()).slice(-2)}`;
}

/** «1 элемент», «3 элемента», «14 элементов» */
export function pluralizeItems(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} элемент`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} элемента`;
  return `${count} элементов`;
}
