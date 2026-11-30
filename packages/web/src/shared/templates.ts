export const TEMPLATE_IDS = ["noche", "crema", "rojo", "rosa", "blanco"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type TemplatePalette = {
  label: string;
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  gold: string;
  glow: string;
  /** Color of the swatch in the editor. */
  swatch: string;
  /** Page background behind the card on the public link. */
  page: string;
  /** Dark themes get the plum paper and light text. */
  dark: boolean;
  /** Plain color, no paper texture behind it. */
  plain?: boolean;
};

export const TEMPLATES: Record<TemplateId, TemplatePalette> = {
  noche: {
    label: "Noche",
    bg: "#1d1119",
    fg: "#F7EEF2",
    muted: "#B9A3AD",
    accent: "#F4678F",
    gold: "#E8C58A",
    glow: "rgba(244,103,143,0.35)",
    swatch: "#120A10",
    page: "#120A10",
    dark: true,
  },
  crema: {
    label: "Crema",
    bg: "#FFF9F0",
    fg: "#3B2A21",
    muted: "#8A6A5E",
    accent: "#8E2433",
    gold: "#B08A3E",
    glow: "rgba(142,36,51,0.16)",
    swatch: "#FFF3E4",
    page: "#F6EADB",
    dark: false,
  },
  rojo: {
    label: "Rojo",
    bg: "#5A0F1E",
    fg: "#FFF1EE",
    muted: "#E9B7BF",
    accent: "#FF8FA8",
    gold: "#F6D58E",
    glow: "rgba(255,143,168,0.35)",
    swatch: "#B3243F",
    page: "#2A070F",
    dark: true,
  },
  rosa: {
    label: "Rosa",
    bg: "#FFE4EE",
    fg: "#4A1433",
    muted: "#9A4C77",
    accent: "#E8336D",
    gold: "#C2306A",
    glow: "rgba(232,51,109,0.28)",
    swatch: "#FF6FA0",
    page: "#F6EADB",
    dark: false,
  },
  blanco: {
    label: "Blanco",
    bg: "#FFFFFF",
    fg: "#2B2B2E",
    muted: "#7A7A80",
    accent: "#E8336D",
    gold: "#B98A4E",
    glow: "rgba(232,51,109,0.18)",
    swatch: "#FFFFFF",
    page: "#F4F4F5",
    dark: false,
    plain: true,
  },
};

export const MAX_PHOTOS = 20;

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(value);
}
