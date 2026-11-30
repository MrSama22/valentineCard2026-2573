/** Options a sender can customize on a card. Shared by the editor, the API and the public card. */

export const LAYOUT_IDS = ["cuadricula", "polaroid", "destacada", "tira"] as const;
export type LayoutId = (typeof LAYOUT_IDS)[number];

export const LAYOUTS: Record<LayoutId, { label: string; hint: string }> = {
  cuadricula: { label: "Cuadrícula", hint: "Tres columnas ordenadas" },
  polaroid: { label: "Polaroid", hint: "Fotos sueltas, algo torcidas" },
  destacada: { label: "Destacada", hint: "La primera foto grande" },
  tira: { label: "Tira", hint: "Una fila deslizable" },
};

export const FONT_IDS = ["serif", "manuscrita", "moderna"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const FONTS: Record<FontId, { label: string; display: string; body: string }> = {
  serif: { label: "Clásica", display: "'Cormorant Garamond', Georgia, serif", body: "'Lora', Georgia, serif" },
  manuscrita: { label: "Manuscrita", display: "'Dancing Script', cursive", body: "'Lora', Georgia, serif" },
  moderna: { label: "Moderna", display: "'DM Sans', sans-serif", body: "'DM Sans', sans-serif" },
};

export const ORNAMENT_IDS = ["ninguno", "rosa", "margarita", "lavanda"] as const;
export type OrnamentId = (typeof ORNAMENT_IDS)[number];

/** Flower picked above the recipient's name. `src` is null for "ninguno" (the heart icon shows instead). */
export const ORNAMENTS: Record<OrnamentId, { label: string; src: string | null }> = {
  ninguno: { label: "Sin adorno", src: null },
  rosa: { label: "Rosa", src: "/ornaments/rosa.png" },
  margarita: { label: "Margaritas", src: "/ornaments/margarita.png" },
  lavanda: { label: "Lavanda", src: "/ornaments/lavanda.png" },
};

export function isOrnamentId(v: string): v is OrnamentId {
  return (ORNAMENT_IDS as readonly string[]).includes(v);
}

export const MAX_COUPONS = 6;

export type Coupon = { title: string; detail: string };

export const ACCENT_RE = /^#[0-9a-fA-F]{6}$/;

export function isLayoutId(v: string): v is LayoutId {
  return (LAYOUT_IDS as readonly string[]).includes(v);
}

export function isFontId(v: string): v is FontId {
  return (FONT_IDS as readonly string[]).includes(v);
}

/** Parses the JSON coupons column defensively. */
export function parseCoupons(raw: string | null | undefined): Coupon[] {
  try {
    const data = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter((c) => c && typeof c.title === "string" && typeof c.detail === "string")
      .slice(0, MAX_COUPONS)
      .map((c) => ({ title: String(c.title).slice(0, 40), detail: String(c.detail).slice(0, 80) }));
  } catch {
    return [];
  }
}

/** Whole days since a YYYY-MM-DD date. Null when empty or invalid. */
export function daysSince(value?: string | null): number | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  const start = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((today - start) / 86_400_000);
  return diff < 0 ? null : diff;
}

/** Breaks a number of days into years, months and days for the "tiempo juntos" counter. */
export function togetherParts(value?: string | null) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  let years = now.getFullYear() - y;
  let months = now.getMonth() + 1 - m;
  let days = now.getDate() - d;
  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null;
  return { years, months, days };
}
