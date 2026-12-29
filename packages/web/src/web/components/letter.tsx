import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Gift, Heart, ImagePlus, Lock, Music, Plus, Ticket, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { compressPhoto } from "../lib/photos";
import { paletteFor, COUPON_IDEAS, type CardDraft } from "../lib/draft";
import { parseMusicUrl, type MusicEmbed } from "../../shared/music";
import { BLOCKS, type BlockId } from "../../shared/blocks";
import { MAX_PHOTOS, type TemplatePalette } from "../../shared/templates";
import {
  FONTS,
  LAYOUT_IDS,
  LAYOUTS,
  MAX_COUPONS,
  ORNAMENTS,
  isOrnamentId,
  togetherParts,
  type Coupon,
} from "../../shared/card-options";

export const inputClass =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--field)] px-4 py-3 font-sans text-[var(--ink)] placeholder:text-[var(--muted)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--field)]";

export function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${
        active ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--ink)]" : "border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]"
      }`}
    >
      {children}
    </button>
  );
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(`${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

/** Whole days from today to the special date. Negative when the date already passed. */
export function daysUntil(value?: string | null): number | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

function countdownLabel(days: number): string {
  if (days > 0) return `Faltan ${days} ${days === 1 ? "día" : "días"}`;
  if (days === 0) return "¡Hoy es el día!";
  return `Hace ${-days} ${-days === 1 ? "día" : "días"}`;
}

const TILTS = [-3, 2.5, -1.5, 3.5, -2, 1.5];

/** Paper under the card: a light tooth for light themes, plum grain for dark ones. Multiplied with the theme color. */
export function paperFor(pal: TemplatePalette) {
  if (pal.plain) return "none";
  return pal.dark ? "url(/textures/paper-plum.jpg)" : "url(/textures/paper-grain.png)";
}

/** The message, word by word, unless the sender chose to show everything at once. */
function Message({ text, animate, className, style }: { text: string; animate: boolean; className: string; style: CSSProperties }) {
  if (!animate) {
    return (
      <p className={className} style={style}>
        {text}
      </p>
    );
  }
  let n = 0;
  return (
    <p className={className} style={style} aria-label={text}>
      {text.split(/(\s+)/).map((part, i) => {
        if (!part.trim()) return <span key={i}>{part}</span>;
        const delay = Math.min(n++ * 70, 4200);
        return (
          <span key={i} aria-hidden className="word-in" style={{ animationDelay: `${delay}ms` }}>
            {part}
          </span>
        );
      })}
    </p>
  );
}

/** Button that plays a looping room sound. Starts only on tap, because browsers block autoplay. */
export function AmbientSound({ color }: { color: string }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    return () => audio.current?.pause();
  }, []);

  function toggle() {
    if (!audio.current) {
      audio.current = new Audio("/audio/sala.mp3");
      audio.current.loop = true;
      audio.current.volume = 0.5;
    }
    if (on) {
      audio.current.pause();
    } else {
      void audio.current.play().catch(() => setOn(false));
    }
    setOn(!on);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Silenciar sonido de la sala" : "Activar sonido de la sala"}
      className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-xs backdrop-blur"
      style={{ borderColor: `${color}66`, color, background: "rgba(0,0,0,0.25)" }}
    >
      {on ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
      {on ? "Sonido" : "Sonido de sala"}
    </button>
  );
}

/** Photo area in the chosen layout. Read-only. */
function Photos({ photos, layout, accent }: { photos: string[]; layout: string; accent: string }) {
  if (photos.length === 0) return null;
  const id = layout in LAYOUTS ? (layout as keyof typeof LAYOUTS) : "cuadricula";

  if (id === "polaroid") {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 px-1">
        {photos.map((src, i) => (
          <div
            key={i}
            className="photo-print bg-white p-2 pb-7 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)]"
            style={{ transform: `rotate(${TILTS[i % TILTS.length]}deg)` }}
          >
            <div className="aspect-square overflow-hidden bg-neutral-200">
              <img src={src} alt="" loading="lazy" className="size-full object-cover" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (id === "destacada") {
    const [first, ...rest] = photos;
    return (
      <div className="space-y-2">
        <div className="photo-print aspect-[4/3] overflow-hidden rounded-2xl shadow-lg" style={{ boxShadow: `0 0 0 3px ${accent}33` }}>
          <img src={first} alt="" loading="lazy" className="size-full object-cover" />
        </div>
        {rest.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {rest.map((src, i) => (
              <div key={i} className="photo-print aspect-square overflow-hidden rounded-xl">
                <img src={src} alt="" loading="lazy" className="size-full object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (id === "tira") {
    return (
      <div className="-mx-7 flex snap-x gap-3 overflow-x-auto px-7 pb-2 sm:-mx-9 sm:px-9">
        {photos.map((src, i) => (
          <div key={i} className="photo-print aspect-[3/4] w-40 shrink-0 snap-center overflow-hidden rounded-2xl shadow-md">
            <img src={src} alt="" loading="lazy" className="size-full object-cover" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {photos.map((src, i) => (
        <div key={i} className="photo-print aspect-[3/4] overflow-hidden rounded-xl">
          <img src={src} alt="" loading="lazy" className="size-full object-cover" />
        </div>
      ))}
    </div>
  );
}

/** Shows the title and thumbnail of a Spotify or YouTube link, fetched from its oEmbed endpoint. */
function MusicPreview({ url, embed }: { url: string; embed: MusicEmbed }) {
  const [info, setInfo] = useState<{ title: string; author?: string; thumb?: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setInfo(null);
    setFailed(false);
    const target = encodeURIComponent(url.trim());
    const endpoint =
      embed.provider === "spotify"
        ? `https://open.spotify.com/oembed?url=${target}`
        : `https://www.youtube.com/oembed?url=${target}&format=json`;
    fetch(endpoint)
      .then((r) => {
        if (!r.ok) throw new Error("oembed");
        return r.json();
      })
      .then((d: { title?: string; author_name?: string; provider_name?: string; thumbnail_url?: string }) => {
        if (!cancelled) {
          setInfo({
            title: d.title || "Canción lista",
            author: d.author_name || d.provider_name,
            thumb: d.thumbnail_url,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url, embed.provider]);

  const providerName = embed.provider === "spotify" ? "Spotify" : "YouTube";

  return (
    <div className="paper-fiber flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--chip)] p-3">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--field)]">
        {info?.thumb ? <img src={info.thumb} alt="" className="size-full object-cover" /> : <Music className="size-6 text-[var(--muted)]" />}
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--gold)]">{providerName}</p>
        {info ? (
          <>
            <p className="truncate font-serif text-lg text-[var(--ink)]">{info.title}</p>
            {info.author && <p className="truncate text-xs text-[var(--muted)]">{info.author}</p>}
          </>
        ) : failed ? (
          <p className="text-sm text-[var(--muted)]">Link válido. No pudimos traer el nombre, pero tu persona la escuchará igual.</p>
        ) : (
          <p className="text-sm text-[var(--muted)]">Revisando el link…</p>
        )}
      </div>
    </div>
  );
}

/** Everything a block needs to draw itself, in read or edit mode. */
type Ctx = {
  value: CardDraft;
  pal: TemplatePalette;
  fontDisplay: string;
  fontBody: string;
  edit: boolean;
  /** Preview of a card that is not unlocked yet: prepaid pieces show a lock. */
  premiumLocked: boolean;
  set: (patch: Partial<CardDraft>) => void;
};

/** Thin dashed frame around a block in the editor, with move and remove controls. */
function Frame({
  label,
  color,
  canUp,
  canDown,
  onUp,
  onDown,
  onRemove,
  children,
}: {
  label: string;
  color: string;
  canUp: boolean;
  canDown: boolean;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const btn = "rounded-full p-1 text-[var(--ink)] hover:bg-[var(--field)] disabled:opacity-30";
  return (
    <div className="relative rounded-2xl p-3" style={{ border: `1px dashed ${color}3d` }}>
      {/* Label and controls live above the piece, in their own row, so they never cover the card. */}
      <div className="mb-2 flex items-center justify-between gap-2 font-sans text-[11px]">
        <span className="px-1 uppercase tracking-[0.2em] text-[var(--gold)]">{label}</span>
        <div className="flex items-center gap-0.5 rounded-full border border-[var(--line)] bg-[var(--chip)] p-0.5 shadow-sm">
          <button type="button" aria-label={`Subir ${label}`} disabled={!canUp} onClick={onUp} className={btn}>
            <ArrowUp className="size-3.5" />
          </button>
          <button type="button" aria-label={`Bajar ${label}`} disabled={!canDown} onClick={onDown} className={btn}>
            <ArrowDown className="size-3.5" />
          </button>
          <button type="button" aria-label={`Quitar ${label}`} onClick={onRemove} className={`${btn} hover:text-[var(--accent)]`}>
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

const lineInput = "w-full bg-transparent outline-none placeholder:opacity-40";

function ParaBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, fontDisplay, edit, premiumLocked, set } = ctx;
  const id = isOrnamentId(value.ornament) ? value.ornament : "ninguno";
  const src = ORNAMENTS[id].src;
  return (
    <div className="text-center">
      {src ? (
        <div className="relative mx-auto mb-2 h-24 w-24">
          <img
            src={src}
            alt=""
            className={`h-24 w-24 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] ${
              premiumLocked ? "opacity-50" : ""
            }`}
          />
          {premiumLocked && (
            <span className="absolute inset-x-0 bottom-0 mx-auto inline-flex w-max items-center gap-1 rounded-full border border-[var(--gold)]/60 bg-[var(--chip)] px-2 py-0.5 font-sans text-[10px] text-[var(--ink)] shadow">
              <Lock className="size-3 text-[var(--gold)]" /> Prepago
            </span>
          )}
        </div>
      ) : (
        <Heart className="mx-auto mb-4 size-6" style={{ color: pal.accent, fill: pal.accent }} />
      )}
      <p className="font-sans text-xs uppercase tracking-[0.3em]" style={{ color: pal.muted }}>
        Para
      </p>
      {edit ? (
        <input
          aria-label="Para"
          maxLength={40}
          value={value.recipientName}
          onChange={(e) => set({ recipientName: e.target.value })}
          placeholder="Nombre de tu persona"
          className={`${lineInput} mt-2 border-b border-dashed pb-1 text-center text-4xl leading-tight`}
          style={{ fontFamily: fontDisplay, color: pal.fg, borderColor: `${pal.fg}40` }}
        />
      ) : (
        <h2 className="mt-2 text-4xl leading-tight" style={{ fontFamily: fontDisplay }}>
          {value.recipientName}
        </h2>
      )}
    </div>
  );
}

function FechaBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, edit, set } = ctx;
  const date = formatDate(value.specialDate);
  const days = value.countdown ? daysUntil(value.specialDate) : null;

  if (edit) {
    return (
      <div className="space-y-2 font-sans">
        <label className="block space-y-1.5">
          <span className="text-sm" style={{ color: pal.muted }}>
            Fecha especial
          </span>
          <input
            type="date"
            aria-label="Fecha especial"
            className={inputClass}
            value={value.specialDate}
            onChange={(e) => set({ specialDate: e.target.value })}
          />
        </label>
        {days !== null && <p className="text-xs" style={{ color: pal.gold }}>{countdownLabel(days)}</p>}
      </div>
    );
  }

  if (!date) return null;
  return (
    <div className="text-center font-sans">
      <p className="text-xs uppercase tracking-[0.3em]" style={{ color: pal.muted }}>
        {date}
      </p>
      {days !== null && (
        <p className="mt-3">
          <span
            className="inline-block rounded-full border px-3 py-1 text-xs tracking-wide"
            style={{ borderColor: `${pal.gold}55`, color: pal.gold }}
          >
            {countdownLabel(days)}
          </span>
        </p>
      )}
    </div>
  );
}

function JuntosBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, edit, set } = ctx;
  const together = togetherParts(value.togetherSince);

  if (edit) {
    return (
      <label className="block space-y-1.5 font-sans">
        <span className="text-sm" style={{ color: pal.muted }}>
          Desde cuándo están juntos
        </span>
        <input
          type="date"
          aria-label="Desde cuándo están juntos"
          className={inputClass}
          value={value.togetherSince}
          onChange={(e) => set({ togetherSince: e.target.value })}
        />
      </label>
    );
  }

  if (!together) return null;
  return (
    <div className="rounded-2xl border px-4 py-4 text-center" style={{ borderColor: `${pal.fg}1f`, background: `${pal.accent}12` }}>
      <p className="font-sans text-[10px] uppercase tracking-[0.3em]" style={{ color: pal.muted }}>
        Tiempo juntos
      </p>
      <div className="mt-2 flex items-end justify-center gap-4 font-sans">
        {(
          [
            [together.years, together.years === 1 ? "año" : "años"],
            [together.months, together.months === 1 ? "mes" : "meses"],
            [together.days, together.days === 1 ? "día" : "días"],
          ] as [number, string][]
        ).map(([n, label]) => (
          <div key={label}>
            <p className="text-3xl font-bold leading-none" style={{ color: pal.accent }}>
              {n}
            </p>
            <p className="mt-1 text-[11px]" style={{ color: pal.muted }}>
              {label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MensajeBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, fontBody, edit, set } = ctx;

  if (edit) {
    return (
      <div className="space-y-1">
        <textarea
          aria-label="Tu mensaje"
          maxLength={1000}
          value={value.message}
          onChange={(e) => set({ message: e.target.value })}
          placeholder="Escribe lo que sientes, sin prisa."
          className={`${lineInput} min-h-40 resize-y text-lg leading-relaxed`}
          style={{ fontFamily: fontBody, color: pal.fg }}
        />
        <span className="block text-right font-sans text-xs" style={{ color: pal.muted }}>
          {value.message.length}/1000
        </span>
      </div>
    );
  }

  if (!value.message) return null;
  return (
    <Message
      text={value.message}
      animate={value.smoothMotion && !value.readAll}
      className="whitespace-pre-line text-lg leading-relaxed"
      style={{ opacity: 0.92, fontFamily: fontBody }}
    />
  );
}

function FotosBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, edit, set } = ctx;
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  if (!edit) return <Photos photos={value.photos} layout={value.photoLayout} accent={pal.accent} />;

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - value.photos.length;
    const picked = Array.from(files).slice(0, room);
    setBusy(true);
    setPhotoError(null);
    try {
      const compressed = await Promise.all(picked.map((f) => compressPhoto(f)));
      set({ photos: [...value.photos, ...compressed].slice(0, MAX_PHOTOS) });
    } catch {
      setPhotoError("No pudimos leer una de las fotos. Prueba con JPG o PNG.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function movePhoto(from: number, to: number) {
    if (to < 0 || to >= value.photos.length) return;
    const next = [...value.photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    set({ photos: next });
  }

  return (
    <div className="space-y-4 font-sans">
      <div className="space-y-2">
        <span className="text-sm" style={{ color: pal.muted }}>
          Acomodo
        </span>
        <div className="grid grid-cols-2 gap-2">
          {LAYOUT_IDS.map((id) => (
            <Choice key={id} active={value.photoLayout === id} onClick={() => set({ photoLayout: id })}>
              <span className="block text-[var(--ink)]">{LAYOUTS[id].label}</span>
              <span className="block text-xs text-[var(--muted)]">{LAYOUTS[id].hint}</span>
            </Choice>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.photos.map((src, i) => (
          <li key={`${i}-${src.length}`} className="space-y-1.5">
            <div className="relative aspect-square overflow-hidden rounded-xl border border-[var(--line)]">
              <img src={src} alt={`Foto ${i + 1}`} className="size-full object-cover" />
              <span className="absolute left-1 top-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">{i + 1}</span>
              <button
                type="button"
                aria-label={`Quitar foto ${i + 1}`}
                onClick={() => set({ photos: value.photos.filter((_, j) => j !== i) })}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="flex justify-center gap-1.5">
              <button
                type="button"
                aria-label={`Mover foto ${i + 1} antes`}
                disabled={i === 0}
                onClick={() => movePhoto(i, i - 1)}
                className="rounded-lg border border-[var(--line)] p-1.5 text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-30"
              >
                <ArrowUp className="size-3.5 -rotate-90" />
              </button>
              <button
                type="button"
                aria-label={`Mover foto ${i + 1} después`}
                disabled={i === value.photos.length - 1}
                onClick={() => movePhoto(i, i + 1)}
                className="rounded-lg border border-[var(--line)] p-1.5 text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-30"
              >
                <ArrowDown className="size-3.5 -rotate-90" />
              </button>
            </div>
          </li>
        ))}
        {value.photos.length < MAX_PHOTOS && (
          <li>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--line)] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--ink)] disabled:opacity-50"
            >
              <ImagePlus className="size-5" />
              <span className="text-xs">{busy ? "Subiendo…" : "Agregar"}</span>
            </button>
          </li>
        )}
      </ul>
      <input
        ref={fileRef}
        aria-label="Subir fotos"
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => addPhotos(e.target.files)}
      />
      <p className="text-xs" style={{ color: pal.muted }}>
        {value.photos.length} de {MAX_PHOTOS}. El orden es el orden en que aparecen.
        {value.photos.length > 0 && (
          <span className="ml-2 inline-flex items-center gap-1">
            <Check className="size-3.5" /> Se comprimen en tu navegador.
          </span>
        )}
      </p>
      {photoError && <p className="text-xs text-[#B42318]">{photoError}</p>}
    </div>
  );
}

function CuponesBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, edit, set } = ctx;

  if (!edit) {
    const list = value.coupons.filter((c) => c.title.trim());
    if (list.length === 0) return null;
    return (
      <div>
        <p className="mb-3 text-center font-sans text-xs uppercase tracking-[0.25em]" style={{ color: pal.muted }}>
          Cupones de amor
        </p>
        <div className="space-y-3">
          {list.map((c, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-2xl border border-dashed px-4 py-3"
              style={{ borderColor: `${pal.accent}88`, background: `${pal.accent}10` }}
            >
              <Ticket className="size-5 shrink-0" style={{ color: pal.accent }} />
              <div className="min-w-0">
                <p className="font-semibold leading-snug" style={{ fontFamily: ctx.fontDisplay }}>
                  Vale por {c.title}
                </p>
                {c.detail && (
                  <p className="font-sans text-xs" style={{ color: pal.muted }}>
                    {c.detail}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const coupons = value.coupons;
  const unusedIdeas = COUPON_IDEAS.filter((idea) => !coupons.some((c) => c.title === idea.title));
  const full = coupons.length >= MAX_COUPONS;

  function updateCoupon(i: number, patch: Partial<Coupon>) {
    set({ coupons: coupons.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  }
  function addCoupon(coupon: Coupon = { title: "", detail: "" }) {
    if (!full) set({ coupons: [...coupons, coupon] });
  }

  return (
    <div className="space-y-4 font-sans">
      <p className="text-sm" style={{ color: pal.muted }}>
        Promesas que tu persona puede canjear. Máximo {MAX_COUPONS}.
      </p>
      {coupons.length > 0 && (
        <ul className="space-y-2">
          {coupons.map((c, i) => (
            <li
              key={i}
              className="relative space-y-2 rounded-xl border border-[var(--line)] bg-[var(--field)] p-3 pr-11"
            >
              <input
                className={inputClass}
                aria-label={`Título del cupón ${i + 1}`}
                maxLength={40}
                value={c.title}
                onChange={(e) => updateCoupon(i, { title: e.target.value })}
                placeholder="Masaje de 20 min"
              />
              <input
                className={inputClass}
                aria-label={`Detalle del cupón ${i + 1}`}
                maxLength={80}
                value={c.detail}
                onChange={(e) => updateCoupon(i, { detail: e.target.value })}
                placeholder="Válido cuando quieras"
              />
              <button
                type="button"
                aria-label={`Quitar cupón ${i + 1}`}
                onClick={() => set({ coupons: coupons.filter((_, j) => j !== i) })}
                className="absolute right-1.5 top-1.5 rounded-full p-2 text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {unusedIdeas.slice(0, 3).map((idea) => (
          <button
            key={idea.title}
            type="button"
            disabled={full}
            onClick={() => addCoupon(idea)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-40"
          >
            <Gift className="size-3.5" /> {idea.title}
          </button>
        ))}
        <button
          type="button"
          disabled={full}
          onClick={() => addCoupon()}
          className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--line)] px-3 py-1.5 text-xs text-[var(--ink)] disabled:opacity-40"
        >
          <Plus className="size-3.5" /> Cupón en blanco
        </button>
      </div>
    </div>
  );
}

function CancionBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, edit, set } = ctx;
  const embed = parseMusicUrl(value.musicUrl);

  if (!edit) {
    if (!embed) return null;
    const name = embed.provider === "spotify" ? "Spotify" : "YouTube";
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 font-sans" style={{ borderColor: `${pal.fg}1f` }}>
        <span className="inline-flex items-center gap-2 text-sm" style={{ color: pal.muted }}>
          <Music className="size-4" style={{ color: pal.accent }} /> Nuestra canción
        </span>
        <a href={value.musicUrl} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4" style={{ color: pal.accent }}>
          Abrir en {name}
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      <p className="text-sm" style={{ color: pal.muted }}>
        Pega un link de Spotify o YouTube. Tu persona lo escucha desde el disco de la carta.
      </p>
      <div className="relative">
        <Music className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          className={`${inputClass} pl-11`}
          aria-label="Link de la canción"
          value={value.musicUrl}
          onChange={(e) => set({ musicUrl: e.target.value })}
          placeholder="https://open.spotify.com/track/..."
        />
      </div>
      {value.musicUrl.trim() && !embed && (
        <p className="text-xs text-[#B42318]">Ese link no sirve. Pega un link de Spotify o YouTube que empiece con https.</p>
      )}
      {embed && <MusicPreview url={value.musicUrl} embed={embed} />}
    </div>
  );
}

function FirmaBlock({ ctx }: { ctx: Ctx }) {
  const { value, pal, fontDisplay, edit, set } = ctx;
  if (edit) {
    return (
      <div className="flex items-center justify-end gap-2 font-serif text-xl italic" style={{ color: pal.gold, fontFamily: fontDisplay }}>
        <span>Con amor,</span>
        <input
          aria-label="Tu nombre"
          maxLength={40}
          value={value.senderName}
          onChange={(e) => set({ senderName: e.target.value })}
          placeholder="Tu nombre"
          className={`${lineInput} w-40 border-b border-dashed text-right`}
          style={{ borderColor: `${pal.gold}55`, color: pal.gold }}
        />
      </div>
    );
  }
  return (
    <p className="text-right text-xl italic" style={{ color: pal.gold, fontFamily: fontDisplay }}>
      Con amor, {value.senderName}
    </p>
  );
}

function renderBlock(id: BlockId, ctx: Ctx): ReactNode {
  switch (id) {
    case "para":
      return <ParaBlock ctx={ctx} />;
    case "fecha":
      return <FechaBlock ctx={ctx} />;
    case "juntos":
      return <JuntosBlock ctx={ctx} />;
    case "mensaje":
      return <MensajeBlock ctx={ctx} />;
    case "fotos":
      return <FotosBlock ctx={ctx} />;
    case "cupones":
      return <CuponesBlock ctx={ctx} />;
    case "cancion":
      return <CancionBlock ctx={ctx} />;
    case "firma":
      return <FirmaBlock ctx={ctx} />;
  }
}

/** Whether a block has anything to show in read mode. Empty ones are skipped so the card has no gaps. */
function hasContent(id: BlockId, v: CardDraft): boolean {
  switch (id) {
    case "para":
      return true;
    case "fecha":
      return !!v.specialDate;
    case "juntos":
      return !!togetherParts(v.togetherSince);
    case "mensaje":
      return !!v.message;
    case "fotos":
      return v.photos.length > 0;
    case "cupones":
      return v.coupons.some((c) => c.title.trim());
    case "cancion":
      return !!parseMusicUrl(v.musicUrl);
    case "firma":
      return true;
  }
}

export type LetterProps = {
  value: CardDraft;
  /** read: the card as the reader sees it. edit: the card is the editor. */
  mode: "read" | "edit";
  onChange?: (next: CardDraft) => void;
  showBrand?: boolean;
  /** Preview of a locked card: prepaid pieces show a lock instead of looking active. */
  premiumLocked?: boolean;
};

/** The card. Blocks render in `value.blocks` order. In edit mode every block is editable in place. */
export function Letter({ value, mode, onChange, showBrand = false, premiumLocked = false }: LetterProps) {
  const edit = mode === "edit";
  const pal = paletteFor(value);
  const font = FONTS[value.fontStyle];
  const blocks = value.blocks;
  const set = (patch: Partial<CardDraft>) => onChange?.({ ...value, ...patch });
  const ctx: Ctx = { value, pal, fontDisplay: font.display, fontBody: font.body, edit, premiumLocked, set };

  function move(i: number, to: number) {
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(i, 1);
    next.splice(to, 0, item);
    set({ blocks: next });
  }

  return (
    <article
      className="grain-overlay relative mx-auto w-full max-w-md overflow-hidden rounded-3xl border p-7 shadow-[0_30px_80px_-20px_var(--glow)] sm:p-9"
      style={{
        backgroundColor: pal.bg,
        backgroundImage: paperFor(pal),
        backgroundSize: pal.dark ? "cover" : "512px 512px",
        backgroundBlendMode: "multiply",
        color: pal.fg,
        borderColor: `${pal.fg}1f`,
        ["--glow" as string]: pal.glow,
        ["--ink" as string]: pal.fg,
        ["--muted" as string]: pal.muted,
        ["--gold" as string]: pal.gold,
        ["--accent" as string]: pal.accent,
        ["--line" as string]: `${pal.fg}2e`,
        ["--field" as string]: `${pal.fg}0f`,
        ["--chip" as string]: pal.bg,
      }}
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: pal.accent, opacity: pal.dark ? 0.28 : 0.12 }}
      />
      {!edit && value.ambientSound &&
        (premiumLocked ? (
          <span
            className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-sans text-xs backdrop-blur"
            style={{ borderColor: `${pal.gold}66`, color: pal.gold, background: "rgba(0,0,0,0.25)" }}
          >
            <Lock className="size-3.5" /> Sonido de sala · Prepago
          </span>
        ) : (
          <AmbientSound color={pal.accent} />
        ))}

      <div className="relative flex flex-col gap-7">
        {edit && blocks.length === 0 && (
          <p
            className="rounded-2xl border border-dashed px-4 py-12 text-center font-sans text-sm"
            style={{ borderColor: `${pal.fg}40`, color: pal.muted }}
          >
            Tu carta está en blanco. Agrega una pieza abajo y arma la carta a tu manera.
          </p>
        )}

        {blocks.map((id, i) => {
          if (!edit) {
            if (!hasContent(id, value)) return null;
            return <div key={id}>{renderBlock(id, ctx)}</div>;
          }
          return (
            <Frame
              key={id}
              label={BLOCKS[id].label}
              color={pal.fg}
              canUp={i > 0}
              canDown={i < blocks.length - 1}
              onUp={() => move(i, i - 1)}
              onDown={() => move(i, i + 1)}
              onRemove={() => set({ blocks: blocks.filter((b) => b !== id) })}
            >
              {renderBlock(id, ctx)}
            </Frame>
          );
        })}

        {!edit && showBrand && (
          <p className="mt-2 border-t pt-4 text-center font-sans text-xs" style={{ borderColor: `${pal.fg}1f`, color: pal.muted }}>
            Hecho con Carta Digital
          </p>
        )}
      </div>
    </article>
  );
}
