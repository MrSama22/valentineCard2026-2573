import { useEffect, useState, type ReactNode } from "react";
import { track } from "../lib/analytics";
import { HeartRain } from "./card-view";
import type { TemplatePalette } from "../../shared/templates";

type Phase = "closed" | "cracking" | "flap" | "sliding" | "open";

/** Timings in ms: the seal cracks, the flap lifts, the letter slides out of the envelope. */
const CRACK_MS = 500;
const FLAP_MS = 800;
const SLIDE_MS = 700;

// Triangle whose base corners sit exactly on the envelope's top corners, so the open flap lines up with the body.
const FLAP_CLIP = "polygon(0 0, 100% 0, 50% 100%)";

/**
 * Sealed envelope shown before the letter. Tapping the wax seal cracks it, the flap
 * lifts, a burst of hearts plays, then the letter slides out. Colors follow the template.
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
  const body = {
    backgroundColor: palette.accent,
    backgroundImage: "url(/textures/paper-envelope.jpg)",
    backgroundSize: "cover",
    backgroundBlendMode: "multiply",
  } as const;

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
            perspective: "1200px",
            // once the flap lifts, the envelope fades away so no loose shape is left behind
            opacity: phase === "flap" ? 0 : 1,
            transition: "opacity 500ms ease-out 300ms",
          }}
        >
          {/* envelope back: the sheet the letter rests on */}
          <div
            className="absolute inset-0 overflow-hidden rounded-b-md shadow-[0_34px_60px_-22px_rgba(0,0,0,0.6)]"
            style={body}
          >
            <div className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" />
            <div className="paper-grain absolute inset-0 opacity-60" />
            {/* V-folds on the lower half */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top right, transparent 49.5%, rgba(0,0,0,0.14) 50%, transparent 51%), linear-gradient(to top left, transparent 49.5%, rgba(0,0,0,0.14) 50%, transparent 51%)",
              }}
            />
          </div>

          {/* flap: lifts on its top edge once the seal cracks */}
          <div
            className="absolute inset-x-0 top-0 h-[58%] origin-top"
            style={{
              ...body,
              clipPath: FLAP_CLIP,
              transform: phase === "closed" || phase === "cracking" ? "rotateX(0deg)" : "rotateX(180deg)",
              transition: `transform ${FLAP_MS}ms cubic-bezier(0.45, 0, 0.2, 1)`,
              transformStyle: "preserve-3d",
              filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.3))",
            }}
          >
            <div className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" style={{ clipPath: FLAP_CLIP }} />
          </div>

          {/* wax seal: shakes, then splits apart */}
          <img
            src="/textures/wax-seal.png"
            alt=""
            aria-hidden
            draggable={false}
            className={`absolute left-1/2 top-[58%] size-[72px] -translate-x-1/2 -translate-y-1/2 select-none drop-shadow-[0_8px_10px_rgba(0,0,0,0.5)] transition-all duration-500 ease-in ${
              phase === "closed"
                ? "group-hover:scale-105 motion-safe:animate-[seal-pulse_3s_ease-in-out_infinite]"
                : phase === "cracking"
                  ? "scale-125 rotate-6 opacity-0"
                  : "scale-0 opacity-0"
            }`}
          />
        </div>

        <p className="mt-8 font-serif text-3xl leading-tight" style={{ color: palette.fg }}>
          Tienes una carta, {recipientName}
        </p>
        <span
          className="mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 font-sans text-sm font-medium shadow-lg transition group-hover:scale-105"
          style={{ background: palette.accent, color: palette.bg }}
        >
          Abrir la carta
        </span>
        <span className="mt-3 block font-sans text-xs" style={{ color: palette.muted }}>
          Toca el sello o el botón
        </span>
      </button>
    </div>
  );
}
