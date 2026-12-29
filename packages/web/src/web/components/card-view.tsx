import { Heart } from "lucide-react";
import { isTemplateId, type TemplateId } from "../../shared/templates";
import { isFontId, isLayoutId, isOrnamentId, type Coupon, type FontId, type LayoutId, type OrnamentId } from "../../shared/card-options";
import { resolveBlocks } from "../../shared/blocks";
import { paletteFor, type CardDraft } from "../lib/draft";
import { Letter, daysUntil } from "./letter";

export { daysUntil };

export type CardViewProps = {
  senderName: string;
  recipientName: string;
  specialDate?: string | null;
  message: string;
  photos: string[];
  template?: string;
  countdown?: boolean;
  showBrand?: boolean;
  togetherSince?: string | null;
  coupons?: Coupon[];
  photoLayout?: string;
  fontStyle?: string;
  accent?: string | null;
  ornament?: string;
  ambientSound?: boolean;
  /** false turns off the falling hearts, the word reveal and the envelope animation. */
  smoothMotion?: boolean;
  /** true shows the whole message at once instead of word by word. */
  readAll?: boolean;
  /** Saved order of the pieces. Missing for cards saved before blocks existed. */
  blocks?: string[] | null;
  musicUrl?: string | null;
  sealed?: boolean;
  hearts?: boolean;
  /** Preview of a locked card: prepaid pieces (ornament, room sound) show a lock. */
  premiumLocked?: boolean;
};

/** Turns the public card fields into the draft the shared card renders from. Fills defaults for anything missing. */
export function propsToDraft(p: CardViewProps): CardDraft {
  const template: TemplateId = p.template && isTemplateId(p.template) ? p.template : "noche";
  const fontStyle: FontId = p.fontStyle && isFontId(p.fontStyle) ? p.fontStyle : "serif";
  const photoLayout: LayoutId = p.photoLayout && isLayoutId(p.photoLayout) ? p.photoLayout : "cuadricula";
  const ornament: OrnamentId = p.ornament && isOrnamentId(p.ornament) ? p.ornament : "ninguno";
  const coupons = p.coupons ?? [];
  const musicUrl = p.musicUrl ?? "";
  const specialDate = p.specialDate ?? "";
  const togetherSince = p.togetherSince ?? "";
  const blocks = resolveBlocks(p.blocks ?? null, {
    specialDate,
    togetherSince,
    musicUrl,
    photos: p.photos.length,
    coupons: coupons.length,
  });

  return {
    blocks,
    senderName: p.senderName,
    recipientName: p.recipientName,
    specialDate,
    message: p.message,
    template,
    musicUrl,
    sealed: p.sealed ?? true,
    countdown: p.countdown ?? true,
    hearts: p.hearts ?? true,
    ambientSound: p.ambientSound ?? false,
    smoothMotion: p.smoothMotion ?? true,
    readAll: p.readAll ?? false,
    photos: p.photos,
    photoLayout,
    fontStyle,
    accent: p.accent ?? "",
    ornament,
    togetherSince,
    coupons,
  };
}

/** The props the reader's card takes, built from the editor draft. */
export function draftToCardViewProps(d: CardDraft, showBrand: boolean, premiumLocked = false): CardViewProps {
  return {
    senderName: d.senderName || "Tu nombre",
    recipientName: d.recipientName || "Para…",
    specialDate: d.specialDate || null,
    message: d.message || "Tu mensaje aparecerá aquí.",
    photos: d.photos,
    template: d.template,
    countdown: d.countdown,
    showBrand,
    premiumLocked,
    togetherSince: d.togetherSince || null,
    coupons: d.coupons,
    photoLayout: d.photoLayout,
    fontStyle: d.fontStyle,
    accent: paletteFor(d).accent,
    ornament: d.ornament,
    ambientSound: d.ambientSound,
    smoothMotion: d.smoothMotion,
    readAll: d.readAll,
    blocks: d.blocks,
    musicUrl: d.musicUrl,
    sealed: d.sealed,
    hearts: d.hearts,
  };
}

/** The reader's view of a card. Same component the editor uses, locked to read mode. */
export function CardView(props: CardViewProps) {
  return (
    <Letter
      value={propsToDraft(props)}
      mode="read"
      showBrand={props.showBrand}
      premiumLocked={props.premiumLocked}
    />
  );
}

/** Deterministic pseudo-random in [0, 1), so the rain looks the same on every render. */
function rand(i: number, salt: number) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Three depth layers: far hearts are small, dim and slow; near ones are bigger and brighter. */
const HEART_LAYERS = [
  { count: 10, size: [10, 16], opacity: [0.25, 0.4], duration: [13, 18], blur: 1.2 },
  { count: 9, size: [16, 24], opacity: [0.4, 0.6], duration: [9, 13], blur: 0 },
  { count: 5, size: [24, 34], opacity: [0.55, 0.8], duration: [7, 10], blur: 0 },
] as const;

const HEARTS = HEART_LAYERS.flatMap((layer, li) =>
  Array.from({ length: layer.count }, (_, i) => {
    const k = li * 100 + i;
    const lerp = (r: readonly number[], t: number) => r[0] + (r[1] - r[0]) * t;
    return {
      left: Math.round(rand(k, 1) * 100),
      delay: -rand(k, 2) * 18,
      duration: lerp(layer.duration, rand(k, 3)),
      size: Math.round(lerp(layer.size, rand(k, 4))),
      opacity: lerp(layer.opacity, rand(k, 5)),
      sway: Math.round(10 + rand(k, 6) * 18),
      swayTime: 2.6 + rand(k, 7) * 2.2,
      blur: layer.blur,
    };
  }),
);

/** Hearts falling behind the card. Purely decorative; CSS turns it off for reduced motion. */
export function HeartRain({ color = "#F4678F", contained = false }: { color?: string; contained?: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none overflow-hidden ${contained ? "absolute inset-0 z-0" : "fixed inset-0 z-0"}`}
    >
      {HEARTS.map((h, i) => (
        <div
          key={i}
          className="heart-drop"
          style={{
            left: `${h.left}%`,
            animationDelay: `${h.delay}s`,
            animationDuration: `${h.duration}s`,
            ["--o" as string]: h.opacity,
            filter: h.blur ? `blur(${h.blur}px)` : undefined,
          }}
        >
          <Heart
            className="heart-sway"
            style={{
              width: h.size,
              height: h.size,
              color,
              fill: color,
              ["--sway" as string]: `${h.sway}px`,
              animationDuration: `${h.swayTime}s`,
              filter: `drop-shadow(0 0 ${Math.round(h.size / 3)}px ${color}55)`,
            }}
          />
        </div>
      ))}
    </div>
  );
}
