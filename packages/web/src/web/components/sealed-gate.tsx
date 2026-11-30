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
 * Sealed envelope shown before the letter: the flat-lay photograph of the ivory envelope
 * with its wax seal and rose. Tapping it shakes the seal loose, the envelope lifts away,
 * a burst of hearts plays, then the letter slides out.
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
        className="group relative mx-auto block w-full cursor-pointer px-2 pb-6 pt-2 text-center disabled:cursor-default"
      >
        {/* the envelope itself: the sealed flat-lay photograph, feathered into the page paper */}
        <div className={phase === "cracking" ? "motion-safe:animate-[sobre-shake_0.5s_ease-in-out]" : undefined}>
          <div
            className="sobre-fade relative mx-auto w-full max-w-sm"
            style={{
              // once it opens, the envelope lifts off and dissolves so no loose photo is left behind
              opacity: phase === "closed" || phase === "cracking" ? 1 : 0,
              transform:
                phase === "closed" || phase === "cracking"
                  ? "none"
                  : "translateY(-6%) scale(1.05) rotate(-1.2deg)",
              filter: phase === "closed" || phase === "cracking" ? "none" : "blur(3px)",
              transition:
                "opacity 600ms ease-out 120ms, transform 700ms cubic-bezier(0.3,0,0.2,1), filter 600ms ease-out",
            }}
          >
            <img
              src="/hero/sobre.jpg"
              width={1184}
              height={880}
              alt=""
              aria-hidden
              draggable={false}
              className="h-auto w-full select-none drop-shadow-[0_28px_45px_rgba(74,52,32,0.24)] transition duration-700 group-hover:scale-[1.015]"
            />
          </div>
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
          Toca el sobre o el botón
        </span>
      </button>
    </div>
  );
}
