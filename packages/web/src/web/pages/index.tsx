import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, Copy, Eye, Heart, Loader2, LogOut, Lock, Plus, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient, signInWithGoogle } from "../lib/auth";
import { track } from "../lib/analytics";
import { CardView, HeartRain, draftToCardViewProps } from "../components/card-view";
import { StyleDrawer } from "../components/card-editor";
import { Letter } from "../components/letter";
import { EMPTY_DRAFT, paletteFor, type CardDraft } from "../lib/draft";
import { HeroEnvelope } from "../components/hero-envelope";
import { ExampleModal } from "../components/example-modal";
import { PRIVACY_CONTACT, PRIVACY_RESPONSABLE, openPrivacyNotice } from "../components/privacy-banner";
import { MusicPlayer } from "../components/music-player";
import { SealedGate } from "../components/sealed-gate";
import { ShareQr } from "../components/share-qr";
import { isTemplateId } from "../../shared/templates";
import { BLOCK_IDS, BLOCKS, resolveBlocks, type BlockId } from "../../shared/blocks";
import { parseMusicUrl } from "../../shared/music";
import { isFontId, isLayoutId, isOrnamentId, parseCoupons } from "../../shared/card-options";
import {
  useCardStatus,
  useCheckout,
  useMyCards,
  useMyPrice,
  usePrice,
  useReferralStatus,
  useSaveCard,
} from "../queries/cards";

const REF_KEY = "cd_ref";
const FREE_DAYS = 7;

type Row = {
  id: string;
  slug: string;
  senderName: string;
  recipientName: string;
  specialDate: string | null;
  message: string;
  photos: string;
  template: string;
  musicUrl: string | null;
  sealed: boolean;
  countdown: boolean;
  hearts: boolean;
  togetherSince: string | null;
  coupons: string | null;
  photoLayout: string;
  fontStyle: string;
  accent: string | null;
  blocks: string | null;
  ornament: string;
  ambientSound: boolean;
  smoothMotion: boolean;
  readAll: boolean;
  unlocked: boolean;
  unlockedUntil?: string | Date | null;
  createdAt: string | Date;
};

const cop = (n: number) => `COP ${n.toLocaleString("es-CO")}`;

/** A referral reward ends after its month: from then on the card is brand-only again. */
function isUnlockedNow(row: { unlocked: boolean; unlockedUntil?: string | Date | null }) {
  if (!row.unlocked) return false;
  if (!row.unlockedUntil) return true;
  return new Date(row.unlockedUntil).getTime() > Date.now();
}

function toDraft(row: Row): CardDraft {
  const photos = JSON.parse(row.photos) as string[];
  const coupons = parseCoupons(row.coupons);
  return {
    blocks: resolveBlocks(row.blocks, {
      specialDate: row.specialDate,
      togetherSince: row.togetherSince,
      musicUrl: row.musicUrl,
      photos: photos.length,
      coupons: coupons.length,
    }),
    senderName: row.senderName,
    recipientName: row.recipientName,
    specialDate: row.specialDate ?? "",
    message: row.message,
    template: isTemplateId(row.template) ? row.template : "noche",
    musicUrl: row.musicUrl ?? "",
    sealed: row.sealed,
    countdown: row.countdown,
    hearts: row.hearts,
    photos,
    photoLayout: isLayoutId(row.photoLayout) ? row.photoLayout : "cuadricula",
    fontStyle: isFontId(row.fontStyle) ? row.fontStyle : "serif",
    accent: row.accent ?? "",
    ornament: isOrnamentId(row.ornament) ? row.ornament : "ninguno",
    ambientSound: row.ambientSound,
    smoothMotion: row.smoothMotion,
    readAll: row.readAll,
    togetherSince: row.togetherSince ?? "",
    coupons,
  };
}

const HOW_IT_WORKS = [
  { title: "Escribe tu mensaje", body: "Tu nombre, la fecha y lo que sientes. Agrega fotos y tu canción." },
  { title: "Elige cómo se ve", body: "Cuatro estilos, tres tipografías y un color de acento." },
  { title: "Compártela", body: "Mándala por WhatsApp o con un código QR. Tu persona toca el sello y la lee." },
];

const FEATURES = [
  { title: "Sobre sellado", body: "Tu persona toca el sello y la carta se abre frente a ella." },
  { title: "Disco con tu canción", body: "Pega un link de Spotify o YouTube. Suena cuando quiera." },
  { title: "Cuenta regresiva", body: "Los días que faltan para su fecha especial." },
  { title: "Tiempo juntos", body: "Cuántos días llevan juntos, contados desde la fecha que elijas." },
  { title: "Cupones de amor", body: "Promesas que puede canjear: un masaje, una cena, un plan." },
  { title: "Hasta 20 fotos", body: "En cuadrícula, carrusel o pila, con el orden que tú elijas." },
];

const reveal = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

const OCASIONES = [
  { title: "San Valentín", body: "La carta para ese día, con cuenta regresiva hasta la fecha." },
  { title: "Aniversarios", body: "Cuántos días llevan juntos, contados desde el día que elijas." },
  { title: "Cumpleaños", body: "Un sobre que se abre, tu canción y las fotos del año." },
  { title: "Sin ocasión", body: "Solo porque sí. Una carta para decir lo que sientes hoy." },
];

const FAQ = [
  {
    q: "¿Tu persona necesita descargar una app?",
    a: "No. La carta es un link. Se abre en el navegador del celular o del computador.",
  },
  {
    q: "¿Cuánto tiempo es gratis?",
    a: "Siete días desde que la creas. Puedes editarla, verla y compartirla en ese tiempo.",
  },
  {
    q: "¿Qué pasa cuando la desbloqueo?",
    a: "Pagas una vez y quitas la marca de agua. El link no vence nunca.",
  },
  {
    q: "¿Cómo la comparto?",
    a: "Por WhatsApp o con un código QR que puedes imprimir o mostrar en pantalla.",
  },
];

const eyebrowClass = "font-2l-sans flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.28em]";

function Eyebrow({ children, tone = "ink" }: { children: string; tone?: "ink" | "gold" }) {
  const color = tone === "gold" ? "text-[#D9A441]" : "text-[#8E2433]";
  return (
    <p className={`${eyebrowClass} ${color}`}>
      <span aria-hidden className="h-px w-8 bg-current opacity-50" />
      {children}
      <span aria-hidden className="h-px w-8 bg-current opacity-50" />
    </p>
  );
}

function Landing() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [example, setExample] = useState(false);
  const price = usePrice();
  const pricingRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = pricingRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          track("pricing_viewed");
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  async function signIn() {
    setBusy(true);
    setError(null);
    const result = await signInWithGoogle();
    setBusy(false);
    if (result.error && result.error.code !== "POPUP_CLOSED") {
      setError(result.error.message ?? "No pudimos entrar con Google. Intenta de nuevo.");
    }
  }

  const openExample = useCallback(() => setExample(true), []);
  const closeExample = useCallback(() => setExample(false), []);

  const p = price.data;
  const heroPrice = p
    ? `Gratis 7 días. Desbloquea sin vencimiento por ${cop(p.amountCop)}${p.launch ? " (precio de lanzamiento)" : ""}.`
    : "Gratis 7 días. Desbloquea sin vencimiento cuando quieras.";

  const cta = (
    <button
      onClick={signIn}
      disabled={busy}
      className="font-2l-sans inline-flex items-center justify-center gap-2 rounded-full bg-[#8E2433] px-7 py-3.5 text-[15px] font-medium text-[#FFF6E6] transition hover:bg-[#A3313F] disabled:opacity-60"
    >
      {busy && <Loader2 className="size-4 animate-spin" />}
      Crear mi carta
    </button>
  );

  const ctaGold = (
    <button
      onClick={signIn}
      disabled={busy}
      className="font-2l-sans inline-flex items-center justify-center gap-2 rounded-full bg-[#D9A441] px-7 py-3.5 text-[15px] font-medium text-[#140D09] transition hover:bg-[#E5B255] disabled:opacity-60"
    >
      {busy && <Loader2 className="size-4 animate-spin" />}
      Crear mi carta
    </button>
  );

  return (
    <div className="font-2l-sans overflow-x-clip text-[#3B2A21]">
      <nav className="sticky top-0 z-30 border-b border-[#3B2A21]/10 bg-[#F6EADB]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="font-2l-serif inline-flex items-center gap-2 text-2xl font-semibold">
            <Heart className="size-5 fill-[#8E2433] text-[#8E2433]" /> Carta Digital
          </a>
          <div className="hidden items-center gap-7 text-sm md:flex">
            <a href="#como" className="hover:text-[#8E2433]">Cómo funciona</a>
            <a href="#incluye" className="hover:text-[#8E2433]">Lo que incluye</a>
            <a href="#precios" className="hover:text-[#8E2433]">Precios</a>
            <a href="#preguntas" className="hover:text-[#8E2433]">Preguntas</a>
          </div>
          <button
            onClick={signIn}
            disabled={busy}
            className="font-2l-sans rounded-full bg-[#8E2433] px-5 py-2 text-sm font-medium text-[#FFF6E6] transition hover:bg-[#A3313F] disabled:opacity-60"
          >
            Entrar
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-2 lg:pt-20">
        <div className="order-2 space-y-6 lg:order-1">
          <p className="reveal inline-flex items-center gap-2 rounded-full border border-[#D9A441]/60 bg-[#FFE3A0]/40 px-4 py-1.5 text-sm text-[#3B2A21]" style={reveal(0)}>
            <Sparkles className="size-4 text-[#8E2433]" /> <Countdown />
          </p>
          <p className="reveal font-2l-sans text-[11px] uppercase tracking-[0.24em] text-[#6E5A4E]" style={reveal(40)}>
            Carta digital de amor · Para regalar
          </p>
          <h1 className="reveal font-2l-serif text-6xl font-normal leading-[1.02] sm:text-7xl" style={reveal(80)}>
            Una carta de amor digital
            <span className="block italic text-[#8E2433]">que se abre como un regalo.</span>
          </h1>
          <p className="reveal max-w-lg text-lg leading-relaxed text-[#3B2A21]/80" style={reveal(160)}>
            Escribe tu mensaje, acomoda hasta 20 fotos y pon tu canción favorita. Tu persona abre un
            sobre sellado, ve cuánto tiempo llevan juntos y encuentra tus cupones de amor.
          </p>
          <div className="reveal flex flex-col gap-3 sm:flex-row sm:items-center" style={reveal(240)}>
            {cta}
            <button
              type="button"
              onClick={openExample}
              className="font-2l-sans inline-flex items-center justify-center gap-2 rounded-full border border-[#8E2433] px-6 py-3.5 text-[15px] font-medium text-[#8E2433] transition hover:bg-[#8E2433]/5"
            >
              Ver ejemplo en vivo
            </button>
          </div>
          <ul className="reveal flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3B2A21]/75" style={reveal(300)}>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Sin app para descargar</li>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Link y código QR</li>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Pruébala antes de pagar</li>
          </ul>
          <p className="reveal text-sm text-[#6E5A4E]" style={reveal(340)}>{heroPrice}</p>
          {error && <p className="text-sm text-[#8E2433]">{error}</p>}
        </div>
        <div className="reveal order-1 lg:order-2" style={reveal(120)}>
          <HeroEnvelope onOpen={openExample} />
        </div>
      </section>

      {/* Lo que incluye */}
      <section id="incluye" className="bg-[#F4ECE0] py-24">
        <div className="mx-auto max-w-6xl space-y-12 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Lo que incluye</Eyebrow>
            <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">
              Cada carta se arma con
              <span className="block italic text-[#8E2433]">lo que ustedes viven.</span>
            </h2>
          </div>
          <ul className="grid border-l border-t border-[#3B2A21]/15 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="border-b border-r border-[#3B2A21]/15 p-8">
                <p className="font-2l-serif text-2xl font-semibold">{f.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#3B2A21]/75">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Cómo funciona (oscuro) */}
      <section id="como" className="relative overflow-hidden bg-[#2B1D16] py-24 text-[#FFF6E6]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(217,164,65,0.18),transparent_55%)]"
        />
        <div className="relative mx-auto max-w-6xl space-y-14 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow tone="gold">Cómo funciona</Eyebrow>
            <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">
              Tres pasos y tu carta
              <span className="block italic text-[#FFE3A0]">está lista para enviar.</span>
            </h2>
          </div>
          <ol className="grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-[#D9A441]/25 bg-[#140D09]/40 p-8">
                <span className="font-2l-serif flex size-12 items-center justify-center rounded-full border border-[#D9A441]/60 text-2xl italic text-[#D9A441]">
                  {i + 1}
                </span>
                <h3 className="font-2l-serif mt-6 text-3xl">{step.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#FFF6E6]/70">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Para quién */}
      <section className="bg-[#F6EADB] py-24">
        <div className="mx-auto max-w-6xl space-y-12 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Para cada ocasión</Eyebrow>
            <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">
              Una carta para
              <span className="block italic text-[#8E2433]">cada fecha que importa.</span>
            </h2>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {OCASIONES.map((o) => (
              <li key={o.title} className="flex flex-col rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-7">
                <p className="font-2l-serif text-2xl font-semibold text-[#8E2433]">{o.title}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-[#3B2A21]/75">{o.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Precios */}
      <section ref={pricingRef} id="precios" className="bg-[#F4ECE0] py-24">
        <div className="mx-auto max-w-6xl space-y-12 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Precios</Eyebrow>
            <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">
              Pruébala gratis.
              <span className="block italic text-[#8E2433]">Desbloquea una sola vez.</span>
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-8">
              <p className="font-2l-serif text-2xl font-semibold">Gratis</p>
              <p className="font-2l-serif mt-4 text-5xl">COP 0</p>
              <p className="mt-2 text-sm text-[#6E5A4E]">Durante 7 días desde que la creas</p>
              <ul className="mt-8 flex-1 space-y-3 text-[15px] text-[#3B2A21]/85">
                <li>• Carta completa con todas las funciones</li>
                <li>• Link para compartir y código QR</li>
                <li>• Lleva la marca &quot;Hecho con Carta Digital&quot;</li>
                <li>• El link vence a los 7 días</li>
              </ul>
              <div className="mt-8">{cta}</div>
            </div>
            <div className="relative flex flex-col rounded-3xl bg-[#2B1D16] p-8 text-[#FFF6E6]">
              <span className="absolute right-6 top-6 rounded-full bg-[#D9A441] px-3 py-1 text-xs font-medium text-[#140D09]">
                Recomendado
              </span>
              <p className="font-2l-serif text-2xl font-semibold text-[#FFE3A0]">Desbloqueada</p>
              <p className="font-2l-serif mt-4 text-5xl">{p ? cop(p.amountCop) : "…"}</p>
              <p className="mt-2 text-sm text-[#FFF6E6]/65">
                Pago único en Mercado Pago.
                {p?.launch ? ` Precio de lanzamiento. Después ${cop(p.standardCop)}.` : ""}
              </p>
              <ul className="mt-8 flex-1 space-y-3 text-[15px] text-[#FFF6E6]/85">
                <li>• Sin marca de agua</li>
                <li>• Sin fecha de vencimiento: el link siempre abre</li>
                <li>• Todo lo de la versión gratis</li>
              </ul>
              <div className="mt-8">{ctaGold}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="bg-[#F6EADB] py-24">
        <div className="mx-auto max-w-3xl space-y-12 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Preguntas</Eyebrow>
            <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">Lo que más nos preguntan</h2>
          </div>
          <div className="divide-y divide-[#3B2A21]/15 border-y border-[#3B2A21]/15">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-6">
                <summary className="font-2l-serif flex cursor-pointer list-none items-center justify-between gap-6 text-2xl">
                  {item.q}
                  <span aria-hidden className="text-2xl text-[#8E2433] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 text-[15px] leading-relaxed text-[#3B2A21]/75">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Cierre */}
      <section className="bg-[#2B1D16] py-24 text-center text-[#FFF6E6]">
        <div className="mx-auto max-w-3xl space-y-8 px-5 sm:px-8">
          <p className="font-2l-script text-5xl text-[#FFE3A0]">Tu carta te espera</p>
          <h2 className="font-2l-serif text-5xl leading-[1.05] sm:text-6xl">
            Escribe lo que sientes.
            <span className="block italic text-[#FFE3A0]">Ella lo abre en un sobre.</span>
          </h2>
          <div className="flex justify-center">{ctaGold}</div>
          <p className="text-sm text-[#FFF6E6]/60">Gratis 7 días. Sin app que descargar.</p>
        </div>
      </section>

      <footer className="bg-[#140D09] text-[#FFF6E6]/70">
        <div className="mx-auto max-w-6xl space-y-6 px-5 py-12 text-sm sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <a href="/" className="font-2l-serif inline-flex items-center gap-2 text-2xl text-[#FFF6E6]">
              <Heart className="size-5 fill-[#D9A441] text-[#D9A441]" /> Carta Digital
            </a>
            <div className="flex flex-wrap items-center gap-6">
              <button type="button" onClick={openExample} className="hover:text-[#FFF6E6]">Ver ejemplo</button>
              <a href="#precios" className="hover:text-[#FFF6E6]">Precios</a>
              <button type="button" onClick={openPrivacyNotice} className="hover:text-[#FFF6E6]">Aviso de privacidad</button>
              <span>Contacto: {PRIVACY_CONTACT}</span>
            </div>
          </div>
          <p className="text-xs opacity-60">
            Carta Digital · Hecha en Colombia · Responsable del tratamiento: {PRIVACY_RESPONSABLE}
          </p>
        </div>
      </footer>

      {example && <ExampleModal onClose={closeExample} />}
    </div>
  );
}

/** Días que faltan para San Valentín (14 feb 2027, Bogotá). */
function Countdown() {
  const target = Date.UTC(2027, 1, 14, 5, 0, 0); // 00:00 en Bogotá (UTC-5)
  const days = Math.max(0, Math.ceil((target - Date.now()) / 86_400_000));
  return (
    <span>
      Faltan {days} días para San Valentín
    </span>
  );
}

function Editor({ userName }: { userName: string }) {
  const qc = useQueryClient();
  const cards = useMyCards(true);
  const save = useSaveCard();
  const checkout = useCheckout();
  const price = usePrice();
  const myPrice = useMyPrice(true);

  const [params] = useState(() => new URLSearchParams(window.location.search));
  const paidId = params.get("paid");
  const [selectedId, setSelectedId] = useState<string | null>(paidId);
  const [draft, setDraft] = useState<CardDraft>(EMPTY_DRAFT);
  const [dirty, setDirty] = useState(false);
  const [savedRow, setSavedRow] = useState<Row | null>(null);
  const [copied, setCopied] = useState<"link" | "ref" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [styleOpen, setStyleOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const styleRef = useRef<HTMLElement>(null);

  const status = useCardStatus(selectedId, !!paidId);
  const referral = useReferralStatus(true);

  const rows = (cards.data ?? []) as Row[];
  const current = rows.find((r) => r.id === selectedId) ?? savedRow;

  useEffect(() => {
    track("page_view");
  }, []);

  useEffect(() => {
    if (!current || dirty) return;
    setDraft(toDraft(current));
    setSavedRow(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, cards.data]);

  useEffect(() => {
    if (paidId) qc.invalidateQueries({ queryKey: ["projects"] });
  }, [paidId, qc]);

  const unlocked = status.data?.unlocked ?? (current ? isUnlockedNow(current) : false);
  const expiresAt = useMemo(() => {
    if (!current) return null;
    const free = new Date(new Date(current.createdAt).getTime() + FREE_DAYS * 86400000);
    if (!current.unlockedUntil) return free;
    const until = new Date(current.unlockedUntil);
    return until > free ? until : free;
  }, [current]);
  const expired = !unlocked && !!expiresAt && Date.now() > expiresAt.getTime();

  /** What still stops the card from being saved. Empty when it is ready. */
  const missing: string[] = [];
  if (!draft.blocks.includes("para")) missing.push("Agrega la pieza Para");
  if (!draft.recipientName.trim()) missing.push("Escribe el nombre de tu persona");
  if (!draft.blocks.includes("mensaje")) missing.push("Agrega la pieza Mensaje");
  if (!draft.message.trim()) missing.push("Escribe tu mensaje");
  if (!draft.blocks.includes("firma")) missing.push("Agrega la pieza Firma");
  if (!draft.senderName.trim()) missing.push("Escribe tu nombre");
  const canSave = missing.length === 0;
  const available = BLOCK_IDS.filter((id) => !draft.blocks.includes(id));

  function changeDraft(next: CardDraft) {
    if (!dirty) track("editor_started");
    setDirty(true);
    setDraft(next);
  }

  function addBlock(id: BlockId) {
    changeDraft({ ...draft, blocks: [...draft.blocks, id] });
  }

  function openStyle() {
    setStyleOpen((v) => !v);
  }

  // Scroll the style drawer into view once it has mounted.
  useEffect(() => {
    if (styleOpen) styleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [styleOpen]);

  function newCard() {
    setSelectedId(null);
    setSavedRow(null);
    setDraft(EMPTY_DRAFT);
    setDirty(false);
    setError(null);
  }

  function pick(row: Row) {
    setSelectedId(row.id);
    setSavedRow(row);
    setDraft(toDraft(row));
    setDirty(false);
    setError(null);
  }

  async function onSave() {
    if (!canSave) return;
    setError(null);
    try {
      const row = (await save.mutateAsync({
        id: current?.id,
        senderName: draft.senderName.trim(),
        recipientName: draft.recipientName.trim(),
        specialDate: draft.specialDate || null,
        message: draft.message.trim(),
        template: draft.template,
        musicUrl: draft.musicUrl.trim() || null,
        sealed: draft.sealed,
        countdown: draft.countdown,
        hearts: draft.hearts,
        photos: draft.photos,
        photoLayout: draft.photoLayout,
        fontStyle: draft.fontStyle,
        accent: draft.accent || null,
        ornament: draft.ornament,
        ambientSound: draft.ambientSound,
        smoothMotion: draft.smoothMotion,
        readAll: draft.readAll,
        togetherSince: draft.togetherSince || null,
        coupons: draft.coupons.filter((c) => c.title.trim()).map((c) => ({
          title: c.title.trim(),
          detail: c.detail.trim(),
        })),
        blocks: draft.blocks,
        refBy: localStorage.getItem(REF_KEY) ?? undefined,
      })) as Row;
      setSelectedId(row.id);
      setSavedRow(row);
      setDirty(false);
      track("save_card");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos guardar. Intenta de nuevo.");
    }
  }

  async function onUnlock() {
    if (!current) return;
    track("unlock_modal_opened");
    track("checkout_clicked");
    try {
      const res = await checkout.mutateAsync(current.id);
      if (res.alreadyUnlocked) {
        qc.invalidateQueries({ queryKey: ["projects"] });
        return;
      }
      window.location.href = res.initPoint;
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos abrir el pago. Intenta de nuevo.");
    }
  }

  function copy(text: string, which: "link" | "ref") {
    navigator.clipboard?.writeText(text);
    setCopied(which);
    setTimeout(() => setCopied(null), 1800);
    if (which === "ref") track("referral_link_copied");
  }

  const origin = window.location.origin;
  const cardUrl = current ? `${origin}/r/${current.slug}` : null;
  const refUrl = referral.data ? `${origin}/?ref=${referral.data.userId}` : null;

  // Paid return: the webhook may land a few seconds after the redirect.
  const justPaid = !!paidId && unlocked;
  useEffect(() => {
    if (justPaid) {
      track("project_unlocked");
      qc.invalidateQueries({ queryKey: ["projects"] });
    }
  }, [justPaid, qc]);

  const palette = paletteFor(draft);
  const music = parseMusicUrl(draft.musicUrl) ? draft.musicUrl : null;

  return (
    <div className="space-y-8 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3B2A21]/15 pb-5">
        <div className="space-y-2">
          <p className="font-2l-sans flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-[#8E2433]">
            <span aria-hidden className="h-px w-8 bg-current opacity-50" />
            Tu carta
          </p>
          <h1 className="font-2l-serif text-4xl leading-none sm:text-5xl">Hola, {userName.split(" ")[0]}</h1>
          <p className="font-2l-sans text-sm text-[#6E5A4E]">Arma tu carta pieza por pieza y guárdala.</p>
        </div>
        <button
          onClick={newCard}
          className="font-2l-sans inline-flex items-center gap-2 rounded-full border border-[#8E2433]/50 px-4 py-2 text-sm text-[#8E2433] hover:bg-[#8E2433]/5"
        >
          <Plus className="size-4" /> Nueva carta
        </button>
      </div>

      {rows.length > 0 && (
        <div className="space-y-2">
          <p className="font-2l-sans text-[11px] uppercase tracking-[0.28em] text-[#8E2433]">
            Cartas guardadas
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 font-sans text-sm">
            {rows.map((r) => (
              <button
                key={r.id}
                onClick={() => pick(r)}
                className={`shrink-0 rounded-full border px-4 py-1.5 transition ${
                  r.id === selectedId
                    ? "border-[#8E2433] bg-[#8E2433]/15 text-[#3B2A21]"
                    : "border-[#3B2A21]/15 text-[#6E5A4E] hover:text-[#8E2433]"
                }`}
              >
                Para {r.recipientName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* The card is the editor: edit in place, reorder with the arrows on each piece. */}
      <section className="space-y-5">
        <Letter value={draft} mode="edit" onChange={changeDraft} />

        <div className="space-y-3 rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-4 font-sans">
          <p className="text-sm text-[#6E5A4E]">Agregar pieza</p>
          <div className="flex flex-wrap gap-2">
            {available.map((id) => (
              <button
                key={id}
                type="button"
                title={BLOCKS[id].hint}
                onClick={() => addBlock(id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#3B2A21]/25 px-3 py-1.5 text-sm text-[#3B2A21] transition hover:border-[#8E2433]/60"
              >
                <Plus className="size-3.5" /> {BLOCKS[id].label}
              </button>
            ))}
            {available.length === 0 && (
              <p className="text-sm text-[#6E5A4E]">Tienes todas las piezas. Acomódalas con las flechas de cada una.</p>
            )}
          </div>
        </div>

        {error && <p className="font-sans text-sm text-red-300">{error}</p>}

        {!canSave && (
          <div className="rounded-2xl border border-[#D9A441]/25 bg-[#D9A441]/5 p-4 font-sans text-sm">
            <p className="mb-1.5 text-[#8E2433]">Para guardar la carta falta:</p>
            <ul className="list-disc space-y-0.5 pl-5 text-[#6E5A4E]">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
        {canSave && current && !dirty && (
          <p className="inline-flex items-center gap-1.5 font-sans text-sm text-[#6E5A4E]">
            <Check className="size-4" /> Guardada
          </p>
        )}
      </section>

      {styleOpen && (
        <section ref={styleRef} className="scroll-mt-6 rounded-3xl border border-[#3B2A21]/15 bg-[#FFF9F0] p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3 border-b border-[#3B2A21]/15 pb-3">
            <img src="/ornaments/rosa.png" alt="" aria-hidden className="w-10 -rotate-6 drop-shadow-[0_6px_10px_rgba(59,42,33,0.18)]" />
            <p className="font-2l-serif text-2xl leading-none">Estilo de la carta</p>
          </div>
          <StyleDrawer draft={draft} onChange={changeDraft} />
        </section>
      )}

      {current && cardUrl && (
        <div className="space-y-4 rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-6 font-sans">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-[#6E5A4E]">Tu link</p>
            <code className="truncate rounded-lg bg-black/30 px-3 py-1.5 text-sm text-[#8E2433]">{cardUrl}</code>
            <button
              onClick={() => copy(cardUrl, "link")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-3 py-1.5 text-sm hover:bg-[#8E2433]/5"
            >
              {copied === "link" ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied === "link" ? "Copiado" : "Copiar"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Te escribí algo, ábrelo aquí: ${cardUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => track("share_whatsapp")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/90 px-3 py-1.5 text-sm font-medium text-[#0b1a10] hover:bg-[#25D366]"
            >
              Enviar por WhatsApp
            </a>
          </div>

          {unlocked ? (
            <p className="inline-flex items-center gap-2 text-sm text-[#8E2433]">
              <Check className="size-4" />{" "}
              {current?.unlockedUntil
                ? `Sin marca hasta el ${new Date(current.unlockedUntil).toLocaleDateString("es-CO", {
                    day: "numeric",
                    month: "long",
                  })} por tus referidos.`
                : "Desbloqueada: sin marca de agua y sin vencimiento."}
            </p>
          ) : expired ? (
            <p className="text-sm text-red-300">El link gratis venció. Desbloquéalo para volver a abrirlo.</p>
          ) : (
            <p className="text-sm text-[#6E5A4E]">
              Link gratis hasta el{" "}
              {expiresAt?.toLocaleDateString("es-CO", { day: "numeric", month: "long" })}, con la marca
              &quot;Hecho con Carta Digital&quot;.
            </p>
          )}

          <ShareQr url={cardUrl} />

          {!unlocked && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D9A441]/25 bg-[#D9A441]/5 p-4">
              <Lock className="size-5 text-[#8E2433]" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Quitar la marca y el vencimiento</p>
                <p className="text-sm text-[#6E5A4E]">
                  Pago único en Mercado Pago
                  {(() => {
                    const amount = myPrice.data?.amountCop ?? price.data?.amountCop;
                    return amount === undefined ? "" : `: ${cop(amount)}`;
                  })()}
                  {myPrice.data?.discounted ? (
                    <>
                      {" "}
                      <s className="opacity-60">
                        {cop(myPrice.data.baseCop ?? 0)}
                      </s>{" "}
                      por tus referidos. Sin marca y sin vencimiento.
                    </>
                  ) : (
                    ". Sin marca de agua y sin vencimiento."
                  )}
                </p>
              </div>
              <button
                onClick={onUnlock}
                disabled={checkout.isPending}
                className="inline-flex items-center gap-2 rounded-full bg-[#D9A441] px-5 py-2.5 font-medium text-[#FFF6E6] disabled:opacity-60"
              >
                {checkout.isPending && <Loader2 className="size-4 animate-spin" />}
                Desbloquear
              </button>
            </div>
          )}

          {paidId && !unlocked && (
            <p className="inline-flex items-center gap-2 text-sm text-[#6E5A4E]">
              <Loader2 className="size-4 animate-spin" /> Confirmando tu pago con Mercado Pago…
            </p>
          )}
        </div>
      )}

      {referral.data && refUrl && (
        <div className="space-y-3 rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-6 font-sans">
          <p className="font-medium">Gana una carta sin marca</p>
          <p className="text-sm text-[#6E5A4E]">
            {referral.data.count >= referral.data.needed
              ? `Ya vas ${referral.data.count} de ${referral.data.needed}: una de tus cartas quedó ${referral.data.rewardDays} días sin marca.`
              : `Con ${referral.data.discountAt} personas que entren con tu link, creen su carta y la guarden, desbloqueas con ${referral.data.discountPct}% de descuento. Con ${referral.data.needed} te llevas ${referral.data.rewardDays} días sin marca en una carta.`}{" "}
            Tienes {referral.data.count} de {referral.data.needed}.
          </p>
          <button
            onClick={() => copy(refUrl, "ref")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-4 py-2 text-sm hover:bg-[#8E2433]/5"
          >
            {copied === "ref" ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied === "ref" ? "Link copiado" : "Copiar link de invitación"}
          </button>
        </div>
      )}

      {/* Floating bar: always visible while editing. */}
      <nav aria-label="Acciones del editor" className="fixed inset-x-0 bottom-3 z-40 px-4 font-sans">
        <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6]/95 p-2.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={openStyle}
            aria-expanded={styleOpen}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-4 py-2.5 text-sm text-[#3B2A21] hover:bg-[#8E2433]/5"
          >
            <SlidersHorizontal className="size-4" /> Estilo
          </button>
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-4 py-2.5 text-sm text-[#8E2433] hover:bg-[#8E2433]/5"
          >
            <Eye className="size-4" /> <span className="hidden sm:inline">Ver como lo recibe</span>
            <span className="sm:hidden">Ver</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave || save.isPending || (!!current && !dirty)}
            className="ml-auto inline-flex items-center gap-2 rounded-full bg-[#8E2433] px-5 py-2.5 text-sm font-medium text-[#FFF6E6] transition hover:bg-[#A3313F] disabled:opacity-40"
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            {current ? "Guardar cambios" : "Crear mi carta"}
          </button>
        </div>
      </nav>

      {viewerOpen && (
        <dialog
          open
          aria-label="Así lo recibe tu persona"
          className="fixed inset-0 z-50 m-0 block h-full max-h-none w-full max-w-none overflow-y-auto border-0 p-0 font-sans text-[#3B2A21]"
          style={{ background: palette.page }}
        >
          <div className="sticky top-0 z-30 flex items-center justify-between px-5 py-4 backdrop-blur">
            <p className="font-medium">Así lo recibe tu persona</p>
            <button
              type="button"
              onClick={() => setViewerOpen(false)}
              aria-label="Cerrar vista"
              className="rounded-full border border-[#3B2A21]/15 p-2 hover:bg-[#8E2433]/5"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="relative mx-auto max-w-2xl overflow-hidden px-4 pb-16 pt-4 sm:px-6">
            {draft.hearts && draft.smoothMotion && <HeartRain color={palette.accent} contained />}
            <div className="relative z-10">
              {draft.sealed ? (
                <SealedGate
                  recipientName={draft.recipientName || "Para…"}
                  senderName={draft.senderName || "Tu nombre"}
                  palette={palette}
                  smooth={draft.smoothMotion}
                >
                  <CardView {...draftToCardViewProps(draft, !unlocked)} />
                </SealedGate>
              ) : (
                <CardView {...draftToCardViewProps(draft, !unlocked)} />
              )}
            </div>
            <MusicPlayer musicUrl={music} accent={palette.accent} contained />
          </div>
        </dialog>
      )}
    </div>
  );
}

export default function Index() {
  const session = authClient.useSession();
  const user = session.data?.user;

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) localStorage.setItem(REF_KEY, ref);
  }, []);

  if (session.isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[#6E5A4E]">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (!user) return <Landing />;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <header className="mb-12 flex items-center justify-between font-sans">
        <a href="/" className="inline-flex items-center gap-2 font-serif text-xl">
          <Heart className="size-5 fill-[#8E2433] text-[#8E2433]" /> Carta Digital
        </a>
        {user ? (
          <button
            onClick={() => authClient.signOut()}
            className="inline-flex items-center gap-2 text-sm text-[#6E5A4E] hover:text-[#8E2433]"
          >
            <LogOut className="size-4" /> Salir
          </button>
        ) : null}
      </header>
      <Editor userName={user.name ?? "amor"} />
    </div>
  );
}
