/**
 * Spice palette: identity colours for spaces and people, never UI colour.
 * The spice is chosen by hashing a stable id, so a space or person keeps its colour everywhere.
 */
export const SPICES = ["indigo", "saffron", "paprika", "cardamom", "sumac", "clay"] as const;
export type Spice = (typeof SPICES)[number];

export function spiceFor(seed: string | number | null | undefined): Spice {
  const s = String(seed ?? "");
  let x = 0;
  for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0;
  return SPICES[x % SPICES.length];
}

/** Space avatar fill: a flat spice with white initials (saffron takes spice-ink, white fails there) */
export const spaceFillClass: Record<Spice, string> = {
  indigo: "bg-spice-indigo text-self-block-foreground",
  saffron: "bg-spice-saffron text-spice-ink",
  paprika: "bg-spice-paprika text-self-block-foreground",
  cardamom: "bg-spice-cardamom text-self-block-foreground",
  sumac: "bg-spice-sumac text-self-block-foreground",
  clay: "bg-spice-clay text-self-block-foreground",
};

/** Person avatar without a picture: a spice tint with spice initials */
export const personTintClass: Record<Spice, string> = {
  indigo: "bg-spice-indigo/[0.16] text-spice-indigo",
  saffron: "bg-spice-saffron/20 text-spice-saffron-text",
  paprika: "bg-spice-paprika/[0.16] text-spice-paprika",
  cardamom: "bg-spice-cardamom/[0.18] text-spice-cardamom",
  sumac: "bg-spice-sumac/[0.16] text-spice-sumac",
  clay: "bg-spice-clay/[0.18] text-spice-clay",
};

/** Author name above a message */
export const authorTextClass: Record<Spice, string> = {
  indigo: "text-spice-indigo",
  saffron: "text-spice-saffron-text",
  paprika: "text-spice-paprika",
  cardamom: "text-spice-cardamom",
  sumac: "text-spice-sumac",
  clay: "text-spice-clay",
};

/** Up to two initials: «Анна Смирнова» → «АС», «Дизайн-продукт» → «ДП» */
export function getInitials(name: string | null | undefined): string {
  const parts = String(name ?? "")
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0].charAt(0) + (parts[1]?.charAt(0) ?? "")).toUpperCase();
}

/** Identity dot, e.g. before a role name */
export const spiceDotClass: Record<Spice, string> = {
  indigo: "bg-spice-indigo",
  saffron: "bg-spice-saffron",
  paprika: "bg-spice-paprika",
  cardamom: "bg-spice-cardamom",
  sumac: "bg-spice-sumac",
  clay: "bg-spice-clay",
};
