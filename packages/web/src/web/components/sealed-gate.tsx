import { useEffect, useState, type ReactNode } from "react";
import { track } from "../lib/analytics";
import { HeartRain } from "./card-view";
import type { TemplatePalette } from "../../shared/templates";

type Phase = "closed" | "cracking" | "flap" | "sliding" | "open";

/** Timings in ms: the seal cracks, the flap lifts, the letter slides out of the envelope. */
const CRACK_MS = 500;
const FLAP_MS = 800;
const SLIDE_MS = 700;

/**
 * Envelope chrome follows the site (cream paper, wine ink, rose sprig); the letter keeps its template.
 */
const INK = "#3B2A21";
const WINE = "#8E2433";
const MUTED = "#6E5A4E";

/**
 * A triangle whose base is the envelope's full top edge, with the tip on the seal.
 * The fold deliberately has no perspective: rotateX(180deg) then mirrors the flap straight up,
 * so its base corners stay exactly on the body's top corners instead of shrinking in 3D.
 */
const FLAP_CLIP = "polygon(0 0, 100% 0, 50% 100%)";
const FLAP_HEIGHT = "56%";

/** Envelope paper: a blush tone multiplied over the cream cardstock, so it reads as cream paper, not pink. */
function paper(tone: string) {
  return {
    backgroundColor: tone,
    backgroundImage: "url(/textures/paper-cream.jpg)",
    backgroundSize: "cover",
    backgroundBlendMode: "multiply" as const,
  };
}

/**
 * Sealed envelope shown before the letter. Tapping the wax seal cracks it, the flap
 * lifts, a burst of hearts plays, then the letter slides out.
 */
export function SealedGate({
  recipientName,
  senderName: _senderName,
  palette,
  smooth = true,
  children,
}: {
  recipientName: string;
  senderName: string;
  palette: TemplatePalette;
  /** false opens the letter at once, without the animation. */
  smooth?: boolean;
  children: ReactNode;
}) {
  const [phase, setPhase] = useState<Phase>("closed");

  useEffect(() => {
    const steps: Partial<Record<Phase, [Phase, number]>> = {
      cracking: ["flap", CRACK_MS],
      flap: ["sliding", FLAP_MS],
      sliding: ["open", SLIDE_MS],
    };
    const step = steps[phase];
    if (!step) return;
    const timer = setTimeout(() => setPhase(step[0]), step[1]);
    return () => clearTimeout(timer);
  }, [phase]);

  // The letter mounts once, with the same wrapper in "sliding" and "open", so it does not re-animate.
  if (phase === "open" || phase === "sliding") {
    return (
      <div className={phase === "sliding" ? "animate-in fade-in slide-in-from-bottom-8 duration-700" : undefined}>
        {children}
      </div>
    );
  }

  const closed = phase === "closed";

  return (
    <div className="relative mx-auto w-full max-w-md">
      {phase === "flap" && <HeartRain color={palette.accent} contained />}

      <button
        type="button"
        onClick={() => {
          if (phase !== "closed") return;
          track("envelope_opened");
          if (!smooth) {
            setPhase("open");
            return;
          }
          setPhase("cracking");
        }}
        aria-label="Abrir la carta"
        disabled={!closed}
        className="group relative mx-auto block w-full cursor-pointer px-4 pb-6 pt-10 text-center disabled:cursor-default"
      >
        <div
          className="relative mx-auto aspect-[4/3] w-full max-w-sm"
          style={{
            // once the flap lifts, the envelope fades away so no loose shape is left behind
            opacity: phase === "flap" ? 0 : 1,
            transition: "opacity 500ms ease-out 300ms",
          }}
        >
          {/* envelope body: the sheet the letter rests on */}
          <div
            className="absolute inset-0 overflow-hidden rounded-b-2xl shadow-[0_34px_60px_-24px_rgba(59,42,33,0.55)]"
            style={paper("#F5E3D7")}
          >
            <div className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" />
            <div className="paper-grain absolute inset-0 opacity-60" />
            {/* V-folds on the lower half */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top right, transparent 49.5%, rgba(142,36,51,0.14) 50%, transparent 51%), linear-gradient(to top left, transparent 49.5%, rgba(142,36,51,0.14) 50%, transparent 51%)",
              }}
            />
            {/* fold line where the flap meets the body */}
            <div className="absolute inset-x-0 top-0 h-px bg-[#8E2433]/25" />
          </div>

          {/* flap: lifts on its top edge once the seal cracks */}
          <div
            className="absolute inset-x-0 top-0 origin-top"
            style={{
              ...paper("#E9CDBD"),
              height: FLAP_HEIGHT,
              clipPath: FLAP_CLIP,
              transform: phase === "closed" || phase === "cracking" ? "rotateX(0deg)" : "rotateX(180deg)",
              transformOrigin: "top",
              transition: `transform ${FLAP_MS}ms cubic-bezier(0.45, 0, 0.2, 1)`,
              filter: "drop-shadow(0 6px 8px rgba(59,42,33,0.22))",
            }}
          >
            <div className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" />
            {/* soft crease along the fold */}
            <div className="absolute inset-x-0 top-0 h-px bg-white/70" />
            <div
              className="absolute inset-x-0 top-px h-6 opacity-40"
              style={{ background: "linear-gradient(to bottom, rgba(142,36,51,0.16), transparent)" }}
            />
          </div>

          {/* rose sprig resting on the envelope's lower corner */}
          <img
            src="/ornaments/rosa.png"
            alt=""
            aria-hidden
            draggable={false}
            className="pointer-events-none absolute -bottom-7 -left-5 z-20 w-20 -rotate-12 select-none drop-shadow-[0_12px_18px_rgba(59,42,33,0.25)] sm:w-24"
          />

          {/* wax seal: shakes, then splits apart */}
          <img
            src="/textures/wax-seal.png"
            alt=""
            aria-hidden
            draggable={false}
            className={`absolute left-1/2 size-[72px] -translate-x-1/2 -translate-y-1/2 select-none drop-shadow-[0_8px_10px_rgba(59,42,33,0.4)] transition-all duration-500 ease-in ${
              phase === "closed"
                ? "group-hover:scale-105 motion-safe:animate-[seal-pulse_3s_ease-in-out_infinite]"
                : phase === "cracking"
                  ? "scale-125 rotate-6 opacity-0"
                  : "scale-0 opacity-0"
            }`}
            style={{ top: FLAP_HEIGHT }}
          />
        </div>

        <p className="font-2l-serif mt-8 text-3xl leading-tight" style={{ color: INK }}>
          Tienes una carta, {recipientName}
        </p>
        <span
          className="font-2l-sans mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium text-[#FFF6E6] shadow-[0_10px_24px_-10px_rgba(142,36,51,0.7)] transition group-hover:scale-105"
          style={{ background: WINE }}
        >
          Abrir la carta
        </span>
        <span className="font-2l-sans mt-3 block text-xs" style={{ color: MUTED }}>
          Toca el sello o el botón
        </span>
      </button>
    </div>
  );
}
