import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Heart,
  Loader2,
  Lock,
  LogOut,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient, signInWithGoogle } from "../lib/auth";
import { track } from "../lib/analytics";
import { CardView, HeartRain, draftToCardViewProps } from "../components/card-view";
import { StyleDrawer } from "../components/card-editor";
import { Letter } from "../components/letter";
import { EMPTY_DRAFT, paletteFor, type CardDraft } from "../lib/draft";
import {
  clearPendingDraft,
  isEmptyDraft,
  readPendingDraft,
  savePendingDraft,
} from "../lib/pending-draft";
import { HeroEnvelope } from "../components/hero-envelope";
import { ExampleModal } from "../components/example-modal";
import {
  PRIVACY_CONTACT,
  PRIVACY_RESPONSABLE,
  PrivacyBar,
  openPrivacyNotice,
  openTerms,
} from "../components/privacy-banner";
import { MusicPlayer } from "../components/music-player";
import { SealedGate } from "../components/sealed-gate";
import { ShareQr } from "../components/share-qr";
import { FREE_LINK_DAYS, freeVisibleUntil } from "../../shared/expiry";
import { isTemplateId } from "../../shared/templates";
import { BLOCK_IDS, BLOCKS, resolveBlocks, type BlockId } from "../../shared/blocks";
import { parseMusicUrl } from "../../shared/music";
import { isFontId, isLayoutId, isOrnamentId, parseCoupons } from "../../shared/card-options";
import {
  useCardStatus,
  useCheckout,
  useDeleteCard,
  useMyCards,
  usePrice,
  useReferralStatus,
  useSaveCard,
} from "../queries/cards";

const REF_KEY = "cd_ref";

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

/** A card counts as unlocked right now only until an old referral reward ends. */
function isUnlockedNow(row: { unlocked: boolean; unlockedUntil?: string | Date | null }) {
  if (!row.unlocked) return false;
  if (!row.unlockedUntil) return true;
  return new Date(row.unlockedUntil).getTime() > Date.now();
}

/** First name for the greeting, only when it looks like a name (not a Google username). */
function firstName(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,20}$/.test(first) ? first : "";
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

const FEATURES = [
  { title: "Sobre sellado", body: "Tu persona toca el sello y la carta se abre frente a ella." },
  { title: "Disco con tu canción", body: "Pega un link de Spotify o YouTube. Suena cuando quiera." },
  { title: "Cuenta regresiva", body: "Los días que faltan para su fecha especial." },
  { title: "Tiempo juntos", body: "Cuánto llevan juntos, contado desde la fecha que elijas." },
  { title: "Cupones de amor", body: "Promesas que puede canjear: un masaje, una cena, un plan." },
  { title: "Hasta 20 fotos", body: "En cuadrícula, polaroid, destacada o tira deslizable." },
];

const reveal = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

const eyebrowClass =
  "font-2l-sans flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.28em]";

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

/** Días que faltan para el próximo San Valentín (14 feb, Bogotá). */
function nextValentines(): number {
  const now = new Date();
  const bogota = new Date(now.getTime() - 5 * 60 * 60 * 1000);
  const year = bogota.getUTCFullYear();
  const month = bogota.getUTCMonth();
  const day = bogota.getUTCDate();
  const passed = month > 1 || (month === 1 && day > 14);
  return Date.UTC(passed ? year + 1 : year, 1, 14, 5, 0, 0);
}

function Countdown() {
  const days = Math.max(0, Math.ceil((nextValentines() - Date.now()) / 86_400_000));
  return <span>{days > 0 ? `Faltan ${days} días para San Valentín` : "¡Hoy es San Valentín!"}</span>;
}

type LandingProps = {
  onStart: () => void;
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
};

function Landing({ onStart, onSignIn, signingIn, authError }: LandingProps) {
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

  const openExample = useCallback(() => setExample(true), []);
  const closeExample = useCallback(() => setExample(false), []);

  const p = price.data;
  const priceText = p ? cop(p.amountCop) : "…";

  const cta = (
    <button
      type="button"
      onClick={onStart}
      className="font-2l-sans inline-flex items-center justify-center gap-2 rounded-full bg-[#8E2433] px-7 py-3.5 text-[15px] font-medium text-[#FFF6E6] transition hover:bg-[#A3313F]"
    >
      Crear mi carta
    </button>
  );

  const ctaGold = (
    <button
      type="button"
      onClick={onStart}
      className="font-2l-sans inline-flex items-center justify-center gap-2 rounded-full bg-[#D9A441] px-7 py-3.5 text-[15px] font-medium text-[#140D09] transition hover:bg-[#E5B255]"
    >
      Crear mi carta
    </button>
  );

  const faq = [
    {
      q: "¿Necesito cuenta para empezar?",
      a: "No. Escribes, subes fotos y ves tu carta sin cuenta. Para guardarla y compartir el link te pedimos entrar con Google. No publicamos nada y entrar no cuesta nada.",
    },
    {
      q: "¿Cuánto dura el plan gratis?",
      a: `Tu carta gratis lleva la marca "Hecho con Carta Digital". El link funciona ${FREE_LINK_DAYS} días y nunca vence antes del 15 de febrero. La puedes desbloquear cuando quieras.`,
    },
    {
      q: "¿Qué compra el desbloqueo?",
      a: `Un pago único por esa carta (${priceText}${p?.launch ? " con el precio de lanzamiento" : ""}). Queda sin marca de agua y sin vencimiento para siempre. También puedes desbloquearte invitando a 3 personas que creen su carta con tu link.`,
    },
    {
      q: "¿Puedo crear más de una carta?",
      a: "El plan gratis incluye una carta. Cuando desbloqueas una (pagando o con invitados), puedes crear más cartas; cada carta nueva empieza en plan gratis y se desbloquea aparte.",
    },
    {
      q: "¿Cómo la comparto?",
      a: "Por WhatsApp o con un código QR que puedes imprimir o mostrar en pantalla. Si el link está vencido, no mostramos el QR ni el botón de WhatsApp.",
    },
    {
      q: "¿Tu persona necesita descargar una app?",
      a: "No. La carta es un link. Se abre en el navegador del celular o del computador.",
    },
  ];

  return (
    <div className="font-2l-sans overflow-x-clip text-[#3B2A21]">
      <nav className="sticky top-0 z-30 border-b border-[#3B2A21]/10 bg-[#F6EADB]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a href="/" className="font-2l-serif inline-flex items-center gap-2 text-2xl font-semibold">
            <Heart className="size-5 fill-[#8E2433] text-[#8E2433]" /> Carta Digital
          </a>
          <div className="hidden items-center gap-7 text-sm lg:flex">
            <a href="#incluye" className="hover:text-[#8E2433]">Lo que incluye</a>
            <a href="#precios" className="hover:text-[#8E2433]">Precios</a>
            <a href="#preguntas" className="hover:text-[#8E2433]">Preguntas</a>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="inline-flex items-center gap-2 rounded-full border border-[#8E2433]/40 px-4 py-2 text-sm text-[#8E2433] transition hover:bg-[#8E2433]/5 disabled:opacity-60"
          >
            {signingIn && <Loader2 className="size-4 animate-spin" />} Entrar
          </button>
        </div>
      </nav>

      {/* Hero: title, price and CTA first on mobile, so the button is visible without scrolling. */}
      <section className="mx-auto grid max-w-6xl items-center gap-6 px-5 pb-12 pt-5 sm:gap-10 sm:px-8 sm:pt-10 lg:grid-cols-2 lg:gap-12 lg:pb-20 lg:pt-16">
        <div className="space-y-4 sm:space-y-5">
          <p
            className="reveal inline-flex items-center gap-2 rounded-full border border-[#D9A441]/60 bg-[#FFE3A0]/40 px-4 py-1.5 text-sm text-[#3B2A21]"
            style={reveal(0)}
          >
            <Sparkles className="size-4 text-[#8E2433]" /> <Countdown />
          </p>
          <p
            className="reveal font-2l-sans text-[11px] uppercase tracking-[0.24em] text-[#6E5A4E]"
            style={reveal(40)}
          >
            Carta digital de amor · Para regalar
          </p>
          <h1
            className="reveal font-2l-serif text-[38px] font-normal leading-[1.04] sm:text-6xl lg:text-7xl"
            style={reveal(80)}
          >
            Una carta de amor digital
            <span className="block italic text-[#8E2433]">que se abre como un regalo.</span>
          </h1>
          <p className="reveal text-[15px] leading-relaxed text-[#3B2A21]/85" style={reveal(120)}>
            <span className="font-medium text-[#3B2A21]">Gratis</span> con marca · Link activo{" "}
            {FREE_LINK_DAYS} días (nunca vence antes del 15 de febrero) · Desbloqueo único{" "}
            <span className="font-medium text-[#3B2A21]">
              {priceText}
              {p?.launch ? " (precio de lanzamiento)" : ""}
            </span>
            .
          </p>
          <div className="reveal flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-4" style={reveal(160)}>
            {cta}
            <button
              type="button"
              onClick={openExample}
              className="font-2l-sans text-center text-sm font-medium text-[#8E2433] underline decoration-[#8E2433]/40 underline-offset-4 hover:decoration-[#8E2433] sm:self-center"
            >
              Ver ejemplo en vivo
            </button>
          </div>
          <p className="reveal text-xs text-[#6E5A4E]" style={reveal(180)}>
            Empieza sin cuenta. Para guardar y compartir te pedimos entrar con Google; no publicamos
            nada ni cobramos nada por entrar.
          </p>
          {authError && (
            <p role="alert" className="text-sm text-[#B42318]">
              {authError}
            </p>
          )}
          <p className="reveal max-w-lg text-base leading-relaxed text-[#3B2A21]/80 sm:text-lg" style={reveal(200)}>
            Escribe tu mensaje, acomoda hasta 20 fotos y pon tu canción favorita. Tu persona abre un
            sobre sellado, ve cuánto tiempo llevan juntos y encuentra tus cupones de amor.
          </p>
          <ul className="reveal flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#3B2A21]/75" style={reveal(240)}>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Sin app para descargar</li>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Link y código QR</li>
            <li className="flex items-center gap-2"><Check className="size-4 text-[#8E2433]" /> Vista previa antes de pagar</li>
          </ul>
        </div>
        <div className="reveal mx-auto w-full max-w-[220px] sm:max-w-xs lg:max-w-lg" style={reveal(120)}>
          <HeroEnvelope onOpen={openExample} />
        </div>
      </section>

      {/* Lo que incluye: one line of three steps + the pieces. */}
      <section id="incluye" className="bg-[#F4ECE0] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-10 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Lo que incluye</Eyebrow>
            <h2 className="font-2l-serif text-4xl leading-[1.05] sm:text-6xl">
              Cada carta se arma con
              <span className="block italic text-[#8E2433]">lo que ustedes viven.</span>
            </h2>
            <ol className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-1 text-sm text-[#3B2A21]/80 sm:flex-row sm:gap-3">
              <li><span className="font-medium text-[#8E2433]">1.</span> Escribes tu mensaje</li>
              <li aria-hidden className="hidden sm:inline">·</li>
              <li><span className="font-medium text-[#8E2433]">2.</span> Eliges estilo, fotos y canción</li>
              <li aria-hidden className="hidden sm:inline">·</li>
              <li><span className="font-medium text-[#8E2433]">3.</span> Compartes el link</li>
            </ol>
          </div>
          <ul className="grid border-l border-t border-[#3B2A21]/15 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="border-b border-r border-[#3B2A21]/15 p-6 sm:p-7">
                <p className="font-2l-serif text-xl font-semibold sm:text-2xl">{f.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#3B2A21]/75">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Precios */}
      <section ref={pricingRef} id="precios" className="bg-[#F6EADB] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-10 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Precios</Eyebrow>
            <h2 className="font-2l-serif text-4xl leading-[1.05] sm:text-6xl">
              Pruébala gratis.
              <span className="block italic text-[#8E2433]">Desbloquea una sola vez.</span>
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-7 sm:p-8">
              <p className="font-2l-serif text-2xl font-semibold">Gratis</p>
              <p className="font-2l-serif mt-4 text-5xl">COP 0</p>
              <p className="mt-2 text-sm text-[#6E5A4E]">
                Link activo {FREE_LINK_DAYS} días o más: nunca vence antes del 15 de febrero
              </p>
              <ul className="mt-8 flex-1 space-y-3 text-[15px] text-[#3B2A21]/85">
                <li>• 1 carta con todas las piezas</li>
                <li>• Link para compartir y código QR</li>
                <li>• Lleva la marca &quot;Hecho con Carta Digital&quot;</li>
              </ul>
              <div className="mt-8">{cta}</div>
            </div>
            <div className="relative flex flex-col rounded-3xl bg-[#2B1D16] p-7 text-[#FFF6E6] sm:p-8">
              <span className="absolute right-6 top-6 rounded-full bg-[#D9A441] px-3 py-1 text-xs font-medium text-[#140D09]">
                Recomendado
              </span>
              <p className="font-2l-serif text-2xl font-semibold text-[#FFE3A0]">Desbloqueada</p>
              <p className="font-2l-serif mt-4 text-5xl">{p ? cop(p.amountCop) : "…"}</p>
              <p className="mt-2 text-sm text-[#FFF6E6]/65">
                Pago único por carta en Mercado Pago.
                {p?.launch ? ` Precio de lanzamiento. Después ${cop(p.standardCop)}.` : ""}
              </p>
              <ul className="mt-8 flex-1 space-y-3 text-[15px] text-[#FFF6E6]/85">
                <li>• Esa carta sin marca de agua y sin vencimiento</li>
                <li>• Puedes crear más cartas desde tu cuenta</li>
                <li>• O desbloquéala gratis invitando a 3 personas</li>
              </ul>
              <div className="mt-8">{ctaGold}</div>
            </div>
          </div>
          <p className="text-center text-xs text-[#6E5A4E]">
            Precios en pesos colombianos (COP). El pago lo procesa Mercado Pago.
          </p>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="bg-[#F4ECE0] py-16 sm:py-24">
        <div className="mx-auto max-w-3xl space-y-10 px-5 sm:px-8">
          <div className="space-y-4 text-center">
            <Eyebrow>Preguntas</Eyebrow>
            <h2 className="font-2l-serif text-4xl leading-[1.05] sm:text-6xl">Lo que más nos preguntan</h2>
          </div>
          <div className="divide-y divide-[#3B2A21]/15 border-y border-[#3B2A21]/15">
            {faq.map((item) => (
              <details key={item.q} className="group py-5 sm:py-6">
                <summary className="font-2l-serif flex cursor-pointer list-none items-center justify-between gap-6 text-xl sm:text-2xl">
                  {item.q}
                  <span aria-hidden className="text-2xl text-[#8E2433] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-[#3B2A21]/75">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Cierre */}
      <section className="bg-[#2B1D16] py-16 text-center text-[#FFF6E6] sm:py-24">
        <div className="mx-auto max-w-3xl space-y-6 px-5 sm:space-y-8 sm:px-8">
          <p className="font-2l-script text-4xl text-[#FFE3A0] sm:text-5xl">Tu carta te espera</p>
          <h2 className="font-2l-serif text-4xl leading-[1.05] sm:text-6xl">
            Escribe lo que sientes.
            <span className="block italic text-[#FFE3A0]">Tu persona lo abre en un sobre.</span>
          </h2>
          <div className="flex justify-center">{ctaGold}</div>
          <p className="text-sm text-[#FFF6E6]/60">
            Empieza sin cuenta. Desbloqueo único {priceText}. Sin app que descargar.
          </p>
        </div>
      </section>

      <footer className="bg-[#140D09] text-[#FFF6E6]/70">
        <div className="mx-auto max-w-6xl space-y-6 px-5 py-10 text-sm sm:px-8 sm:py-12">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <a href="/" className="font-2l-serif inline-flex items-center gap-2 text-2xl text-[#FFF6E6]">
              <Heart className="size-5 fill-[#D9A441] text-[#D9A441]" /> Carta Digital
            </a>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" onClick={openExample} className="hover:text-[#FFF6E6]">Ver ejemplo</button>
              <a href="#precios" className="hover:text-[#FFF6E6]">Precios</a>
              <button type="button" onClick={openPrivacyNotice} className="hover:text-[#FFF6E6]">Aviso de privacidad</button>
              <button type="button" onClick={openTerms} className="hover:text-[#FFF6E6]">Términos y condiciones</button>
              <a href={`mailto:${PRIVACY_CONTACT}`} className="hover:text-[#FFF6E6]">Contacto: {PRIVACY_CONTACT}</a>
            </div>
          </div>
          <p className="text-xs opacity-60">
            Carta Digital · Hecha en Colombia · Responsable del tratamiento: {PRIVACY_RESPONSABLE} ·{" "}
            {PRIVACY_CONTACT}
          </p>
        </div>
      </footer>

      {example && <ExampleModal onClose={closeExample} onCreate={onStart} />}
    </div>
  );
}

function Editor({ userName, guest }: { userName: string; guest: boolean }) {
  const qc = useQueryClient();
  const cards = useMyCards(!guest);
  const save = useSaveCard();
  const remove = useDeleteCard();
  const checkout = useCheckout();
  const price = usePrice();

  const [params] = useState(() => new URLSearchParams(window.location.search));
  const paidId = params.get("paid");
  const [selectedId, setSelectedId] = useState<string | null>(paidId);
  const [draft, setDraft] = useState<CardDraft>(EMPTY_DRAFT);
  const [dirty, setDirty] = useState(false);
  const [savedRow, setSavedRow] = useState<Row | null>(null);
  const [copied, setCopied] = useState<"link" | "ref" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busySignIn, setBusySignIn] = useState(false);
  const [restored, setRestored] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const status = useCardStatus(guest ? null : selectedId, !!paidId);
  const referral = useReferralStatus(!guest);

  const rows = (cards.data ?? []) as Row[];
  const current = rows.find((r) => r.id === selectedId) ?? savedRow;

  useEffect(() => {
    track("page_view");
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Recover the card started without an account: on return to the editor and after Google sign-in.
  useEffect(() => {
    const pending = readPendingDraft();
    if (!pending || isEmptyDraft(pending)) return;
    setDraft(pending);
    setDirty(true);
    if (!guest) setRestored(true);
  }, [guest]);

  // Keep the guest card in the browser while it has no account (so going back does not lose it).
  useEffect(() => {
    if (guest && dirty) savePendingDraft(draft);
  }, [guest, dirty, draft]);

  useEffect(() => {
    if (!current || dirty) return;
    setDraft(toDraft(current));
    setSavedRow(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, cards.data]);

  useEffect(() => {
    if (paidId) qc.invalidateQueries({ queryKey: ["projects"] });
  }, [paidId, qc]);

  const unlocked = guest ? false : (status.data?.unlocked ?? (current ? isUnlockedNow(current) : false));
  const expiresAt = useMemo(() => {
    if (!current) return null;
    const free = freeVisibleUntil(new Date(current.createdAt));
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

  function fail(message: string) {
    setError(message);
    setToast(message);
  }

  function changeDraft(next: CardDraft) {
    if (!dirty) track("editor_started");
    setDirty(true);
    setDraft(next);
  }

  function addBlock(id: BlockId) {
    changeDraft({ ...draft, blocks: [...draft.blocks, id] });
  }

  function newCard() {
    setSelectedId(null);
    setSavedRow(null);
    setDraft(EMPTY_DRAFT);
    setDirty(false);
    setError(null);
    setRestored(false);
    setConfirmDelete(false);
    clearPendingDraft();
  }

  function pick(row: Row) {
    setSelectedId(row.id);
    setSavedRow(row);
    setDraft(toDraft(row));
    setDirty(false);
    setError(null);
    setRestored(false);
    setConfirmDelete(false);
    clearPendingDraft();
  }

  async function onSave() {
    if (!canSave) return;
    setError(null);
    if (guest) {
      // No account yet: keep the card and ask Google only now, to save and share it.
      savePendingDraft(draft);
      setBusySignIn(true);
      const result = await signInWithGoogle();
      setBusySignIn(false);
      if (result.error && result.error.code !== "POPUP_CLOSED") {
        fail(result.error.message ?? "No pudimos abrir Google. Intenta de nuevo.");
      }
      return;
    }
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
        coupons: draft.coupons
          .filter((c) => c.title.trim())
          .map((c) => ({ title: c.title.trim(), detail: c.detail.trim() })),
        blocks: draft.blocks,
        refBy: localStorage.getItem(REF_KEY) ?? undefined,
      })) as Row;
      setSelectedId(row.id);
      setSavedRow(row);
      setDirty(false);
      setRestored(false);
      clearPendingDraft();
      track("save_card");
    } catch (e) {
      fail(e instanceof Error ? e.message : "No pudimos guardar. Intenta de nuevo.");
    }
  }

  async function onUnlock() {
    if (!current || guest) return;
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
      fail(e instanceof Error ? e.message : "No pudimos abrir el pago. Intenta de nuevo.");
    }
  }

  async function onDelete() {
    if (!current || guest) return;
    try {
      await remove.mutateAsync(current.id);
      newCard();
      setToast("Carta eliminada.");
    } catch (e) {
      fail(e instanceof Error ? e.message : "No pudimos eliminar la carta.");
    }
  }

  function copy(text: string, which: "link" | "ref") {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(which);
    setToast(which === "ref" ? "Link de invitación copiado." : "Link copiado.");
    window.setTimeout(() => setCopied(null), 1800);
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
  const greeting = firstName(userName);
  const amountText = price.data ? cop(price.data.amountCop) : "…";
  const refNeeded = referral.data?.needed ?? 3;
  const refCount = referral.data?.count ?? 0;

  return (
    <div className="space-y-6 pb-36 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#3B2A21]/15 pb-5">
        <div className="space-y-2">
          <p className="font-2l-sans flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-[#8E2433]">
            <span aria-hidden className="h-px w-8 bg-current opacity-50" />
            Tu carta
          </p>
          <h1 className="font-2l-serif text-4xl leading-none sm:text-5xl">
            {guest ? "Crea tu carta" : greeting ? `Hola, ${greeting}` : "Hola"}
          </h1>
          <p className="font-2l-sans text-sm text-[#6E5A4E]">
            {guest
              ? "Arma tu carta pieza por pieza. Empieza sin cuenta: escribes, subes fotos y ves la vista previa."
              : "Arma tu carta pieza por pieza y guárdala."}
          </p>
        </div>
        {!guest && (
          <button
            type="button"
            onClick={newCard}
            className="font-2l-sans inline-flex items-center gap-2 rounded-full border border-[#8E2433]/50 px-4 py-2 text-sm text-[#8E2433] hover:bg-[#8E2433]/5"
          >
            <Plus className="size-4" /> Nueva carta
          </button>
        )}
      </div>

      <PrivacyBar active={dirty || restored} />

      {guest && (
        <div className="rounded-2xl border border-[#8E2433]/25 bg-[#8E2433]/5 px-4 py-3 font-sans text-sm text-[#3B2A21]">
          <p className="font-medium">Para guardar y compartir tu carta, entras con Google.</p>
          <p className="mt-0.5 text-[#6E5A4E]">
            No publicamos nada y entrar no cuesta nada. Puedes escribir, subir fotos y ver la vista
            previa sin cuenta.
          </p>
        </div>
      )}

      {restored && !guest && (
        <div className="rounded-2xl border border-[#D9A441]/50 bg-[#D9A441]/10 px-4 py-3 font-sans text-sm text-[#3B2A21]">
          Recuperamos la carta que empezaste sin cuenta. Revisa que todo esté bien y pulsa{" "}
          <strong>Crear mi carta</strong> para guardarla.
        </div>
      )}

      {!guest && (
        <p className="font-2l-sans text-xs text-[#6E5A4E]">
          Plan gratis: 1 carta con marca · Link activo {FREE_LINK_DAYS} días (nunca vence antes del 15
          de febrero). Desbloqueo: pago único por carta o 3 invitados.
        </p>
      )}

      {rows.length > 0 && (
        <div className="space-y-2">
          <p className="font-2l-sans text-[11px] uppercase tracking-[0.28em] text-[#8E2433]">
            Cartas guardadas
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 font-sans text-sm">
            {rows.map((r) => (
              <button
                key={r.id}
                type="button"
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
              <p className="text-sm text-[#6E5A4E]">
                Tienes todas las piezas. Acomódalas con las flechas de cada una.
              </p>
            )}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-[#B42318]/30 bg-[#B42318]/5 px-4 py-3 font-sans text-sm font-medium text-[#B42318]"
          >
            {error}
          </p>
        )}

        {!canSave && (
          <div className="rounded-2xl border border-[#D9A441]/25 bg-[#D9A441]/5 p-4 font-sans text-sm">
            <p className="mb-1.5 font-medium text-[#8E2433]">Para guardar la carta falta:</p>
            <ul className="list-disc space-y-0.5 pl-5 text-[#6E5A4E]">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
        {canSave && !guest && current && !dirty && (
          <p className="inline-flex items-center gap-1.5 font-sans text-sm text-[#6E5A4E]">
            <Check className="size-4" /> Guardada
          </p>
        )}
        {canSave && guest && (
          <p className="font-sans text-sm text-[#6E5A4E]">
            Tu carta está lista. Pulsa <strong>Guardar con Google</strong> para conservarla y
            compartirla.
          </p>
        )}
      </section>

      {current && cardUrl && !guest && (
        <div className="space-y-4 rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-5 font-sans sm:p-6">
          {!expired && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-[#6E5A4E]">Tu link</p>
              <code className="truncate rounded-lg bg-[#3B2A21]/5 px-3 py-1.5 text-sm text-[#8E2433]">
                {cardUrl}
              </code>
              <button
                type="button"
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
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3 py-1.5 text-sm font-medium text-[#0b1a10] hover:bg-[#1fb958]"
              >
                Enviar por WhatsApp
              </a>
            </div>
          )}

          {unlocked ? (
            <p className="inline-flex items-center gap-2 text-sm text-[#8E2433]">
              <Check className="size-4" />{" "}
              {current?.unlockedUntil
                ? `Sin marca hasta el ${new Date(current.unlockedUntil).toLocaleDateString("es-CO", {
                    day: "numeric",
                    month: "long",
                  })} por tus invitados.`
                : "Desbloqueada: sin marca de agua y sin vencimiento."}
            </p>
          ) : expired ? (
            <p className="text-sm font-medium text-[#B42318]">
              El link gratis de esta carta venció
              {expiresAt
                ? ` el ${expiresAt.toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`
                : ""}
              . Desbloquéala para volver a abrirlo.
            </p>
          ) : (
            <p className="text-sm text-[#6E5A4E]">
              Link gratis activo hasta el{" "}
              {expiresAt?.toLocaleDateString("es-CO", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              . Lleva la marca &quot;Hecho con Carta Digital&quot;.
            </p>
          )}

          {/* No QR and no WhatsApp button while the free link is expired. */}
          {!expired && <ShareQr url={cardUrl} />}

          {!unlocked && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D9A441]/40 bg-[#D9A441]/10 p-4">
              <Lock className="size-5 text-[#8E2433]" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">Quitar la marca y el vencimiento de esta carta</p>
                <p className="text-sm text-[#6E5A4E]">
                  Pago único por esta carta en Mercado Pago: <strong>{amountText}</strong>. Queda sin
                  marca y sin vencimiento para siempre. También puedes desbloquearla gratis invitando
                  a {refNeeded} personas.
                </p>
              </div>
              <button
                type="button"
                onClick={onUnlock}
                disabled={checkout.isPending}
                className="inline-flex items-center gap-2 rounded-full bg-[#D9A441] px-5 py-2.5 font-medium text-[#140D09] disabled:opacity-60"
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3B2A21]/10 pt-3 text-sm">
            {confirmDelete ? (
              <>
                <span className="text-[#3B2A21]">¿Eliminar esta carta? No se puede deshacer.</span>
                <span className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onDelete}
                    disabled={remove.isPending}
                    className="rounded-full bg-[#B42318] px-4 py-2 font-medium text-white disabled:opacity-60"
                  >
                    {remove.isPending ? "Eliminando…" : "Sí, eliminar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-full border border-[#3B2A21]/15 px-4 py-2"
                  >
                    Cancelar
                  </button>
                </span>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-[#6E5A4E] hover:text-[#B42318]"
              >
                <Trash2 className="size-4" /> Eliminar carta
              </button>
            )}
          </div>
        </div>
      )}

      {!guest && referral.data && refUrl && (
        <div className="space-y-3 rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-5 font-sans sm:p-6">
          <p className="font-medium">Desbloquea gratis invitando a {referral.data.needed} personas</p>
          <p className="text-sm text-[#6E5A4E]">
            Cuando {referral.data.needed} personas entren con tu link, creen su carta y la guarden,
            desbloqueas una carta sin marca y sin vencimiento.{" "}
            {refCount >= refNeeded
              ? "Ya completaste tus invitaciones."
              : `Llevas ${refCount} de ${refNeeded}.`}
          </p>
          <div className="flex items-center gap-1.5" aria-hidden>
            {Array.from({ length: refNeeded }, (_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full ${i < refCount ? "bg-[#8E2433]" : "bg-[#3B2A21]/15"}`}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copy(refUrl, "ref")}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-4 py-2 text-sm hover:bg-[#8E2433]/5"
            >
              {copied === "ref" ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied === "ref" ? "Link copiado" : "Copiar link de invitación"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Te invito a crear una carta digital. Entra con mi link, crea tu carta y guárdala: ${refUrl}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => track("share_whatsapp")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-sm font-medium text-[#0b1a10] hover:bg-[#1fb958]"
            >
              Enviar invitación por WhatsApp
            </a>
          </div>
          <p className="text-xs text-[#6E5A4E]">
            Cuentan personas distintas que entren con tu link, creen su propia carta y la guarden.
          </p>
        </div>
      )}

      {/* Floating bar: always visible while editing, all labels on one line. */}
      <nav aria-label="Acciones del editor" className="fixed inset-x-0 bottom-2 z-40 px-3 font-sans sm:bottom-3 sm:px-4">
        <div className="mx-auto flex max-w-6xl items-center gap-1.5 rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6]/95 p-2 shadow-2xl backdrop-blur-xl sm:gap-2 sm:p-2.5">
          <button
            type="button"
            onClick={() => setStyleOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#3B2A21]/15 px-3 py-2 text-[13px] text-[#3B2A21] hover:bg-[#8E2433]/5 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <SlidersHorizontal className="size-4" /> Estilo
          </button>
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#3B2A21]/15 px-3 py-2 text-[13px] text-[#8E2433] hover:bg-[#8E2433]/5 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <Eye className="size-4" /> <span className="hidden sm:inline">Ver como lo recibe</span>
            <span className="sm:hidden">Ver</span>
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave || save.isPending || busySignIn || (!guest && !!current && !dirty)}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#8E2433] px-3.5 py-2 text-[13px] font-medium text-[#FFF6E6] transition hover:bg-[#A3313F] disabled:opacity-40 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            {(save.isPending || busySignIn) && <Loader2 className="size-4 animate-spin" />}
            {guest ? "Guardar con Google" : current ? "Guardar cambios" : "Crear mi carta"}
          </button>
        </div>
      </nav>

      {/* Estilo is a real panel now: a sheet with its own scroll, not another section of the page. */}
      {styleOpen && (
        <dialog
          open
          aria-label="Estilo de la carta"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStyleOpen(false);
          }}
          className="fixed inset-0 z-50 m-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center border-0 bg-black/60 p-0 backdrop-blur-sm sm:items-center"
        >
          <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[#FFF9F0] font-sans text-[#3B2A21] shadow-2xl sm:rounded-3xl">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#3B2A21]/15 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <img
                  src="/ornaments/rosa.png"
                  alt=""
                  aria-hidden
                  className="w-9 -rotate-6 drop-shadow-[0_6px_10px_rgba(59,42,33,0.18)]"
                />
                <p className="font-2l-serif text-2xl leading-none">Estilo de la carta</p>
              </div>
              <button
                type="button"
                onClick={() => setStyleOpen(false)}
                aria-label="Cerrar estilo"
                className="rounded-full border border-[#3B2A21]/15 p-2 hover:bg-[#8E2433]/5"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
              <StyleDrawer draft={draft} onChange={changeDraft} />
            </div>
            <div className="flex shrink-0 justify-end border-t border-[#3B2A21]/15 px-5 py-3 sm:px-7">
              <button
                type="button"
                onClick={() => setStyleOpen(false)}
                className="rounded-full bg-[#8E2433] px-6 py-2.5 text-sm font-medium text-[#FFF6E6] hover:bg-[#A3313F]"
              >
                Listo
              </button>
            </div>
          </div>
        </dialog>
      )}

      {viewerOpen && (
        <dialog
          open
          aria-label="Así lo recibe tu persona"
          className="fixed inset-0 z-50 m-0 block h-full max-h-none w-full max-w-none overflow-y-auto border-0 p-0 font-sans text-[#3B2A21]"
          style={{ background: palette.page }}
        >
          <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-black/5 px-5 py-4 backdrop-blur">
            <div>
              <p className="font-medium">Así lo recibe tu persona</p>
              {!unlocked && (
                <p className="text-xs text-[#6E5A4E]">
                  Vista previa con candado: el adorno, el sonido de sala y la marca se activan al
                  desbloquear.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setViewerOpen(false)}
              aria-label="Cerrar vista"
              className="shrink-0 rounded-full border border-[#3B2A21]/15 p-2 hover:bg-[#8E2433]/5"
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
                  <CardView {...draftToCardViewProps(draft, !unlocked, !unlocked)} />
                </SealedGate>
              ) : (
                <CardView {...draftToCardViewProps(draft, !unlocked, !unlocked)} />
              )}
            </div>
            <MusicPlayer musicUrl={music} accent={palette.accent} contained />
          </div>
        </dialog>
      )}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-20 z-50 mx-auto w-fit max-w-[92vw] rounded-2xl bg-[#2B1D16] px-5 py-3 text-center font-sans text-sm text-[#FFF6E6] shadow-2xl sm:bottom-24"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function Index() {
  const session = authClient.useSession();
  const user = session.data?.user;
  const [creating, setCreating] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) localStorage.setItem(REF_KEY, ref);
  }, []);

  async function signIn() {
    setSigningIn(true);
    setAuthError(null);
    const result = await signInWithGoogle();
    setSigningIn(false);
    if (result.error && result.error.code !== "POPUP_CLOSED") {
      setAuthError(result.error.message ?? "No pudimos entrar con Google. Intenta de nuevo.");
    }
  }

  if (session.isPending) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[#6E5A4E]">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  const start = () => {
    setCreating(true);
    window.scrollTo(0, 0);
  };

  // Visitors can open the editor without an account. Google is asked only to save and share.
  if (!user && !creating) {
    return (
      <Landing onStart={start} onSignIn={signIn} signingIn={signingIn} authError={authError} />
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <header className="mb-10 flex items-center justify-between font-sans">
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
        ) : (
          <button
            onClick={() => {
              setCreating(false);
              window.scrollTo(0, 0);
            }}
            className="inline-flex items-center gap-2 text-sm text-[#6E5A4E] hover:text-[#8E2433]"
          >
            <ArrowLeft className="size-4" /> Volver
          </button>
        )}
      </header>
      <Editor key={user ? user.id : "guest"} userName={user?.name ?? ""} guest={!user} />
    </div>
  );
}
