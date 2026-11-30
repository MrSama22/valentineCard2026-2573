import { TEMPLATES, type TemplateId, type TemplatePalette } from "../../shared/templates";
import type { BlockId } from "../../shared/blocks";
import type { Coupon, FontId, LayoutId, OrnamentId } from "../../shared/card-options";

/** Everything the editor and the reader need. The card is built from `blocks`, in that order. */
export type CardDraft = {
  blocks: BlockId[];
  senderName: string;
  recipientName: string;
  specialDate: string;
  message: string;
  template: TemplateId;
  musicUrl: string;
  sealed: boolean;
  countdown: boolean;
  hearts: boolean;
  /** Room sound (rain and fire) that starts only when the reader taps it. */
  ambientSound: boolean;
  /** Off turns off the envelope flap, word reveal and falling hearts. */
  smoothMotion: boolean;
  /** On shows the whole message at once. Off reveals words one by one. */
  readAll: boolean;
  photos: string[];
  photoLayout: LayoutId;
  fontStyle: FontId;
  /** Empty string means "use the template's accent". */
  accent: string;
  ornament: OrnamentId;
  togetherSince: string;
  coupons: Coupon[];
};

export const EMPTY_DRAFT: CardDraft = {
  blocks: [],
  senderName: "",
  recipientName: "",
  specialDate: "",
  message: "",
  template: "noche",
  musicUrl: "",
  sealed: true,
  countdown: true,
  hearts: true,
  ambientSound: false,
  smoothMotion: true,
  readAll: false,
  photos: [],
  photoLayout: "cuadricula",
  fontStyle: "serif",
  accent: "",
  ornament: "ninguno",
  togetherSince: "",
  coupons: [],
};

/** Ideas a sender can tap to fill a coupon fast. */
export const COUPON_IDEAS: Coupon[] = [
  { title: "Un abrazo largo", detail: "Cuando tú quieras, sin prisa" },
  { title: "Masaje de 20 minutos", detail: "Yo pongo las manos, tú eliges la música" },
  { title: "Cena sorpresa", detail: "Yo cocino, tú solo llegas" },
  { title: "Día sin celular", detail: "Solo nosotros dos" },
  { title: "Plan que tú elijas", detail: "Dime dónde y ahí vamos" },
];

/** Template colors with the sender's accent override applied. */
export function paletteFor(d: { template: TemplateId; accent: string }): TemplatePalette {
  const base = TEMPLATES[d.template];
  return { ...base, accent: d.accent || base.accent };
}
