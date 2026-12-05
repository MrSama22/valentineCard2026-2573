import { useEffect, useState, type ReactNode } from "react";
import { track } from "../lib/analytics";
import { HeartRain } from "./card-view";
import { PhotoEnvelope, type EnvelopeState } from "./photo-envelope";
import type { TemplatePalette } from "../../shared/templates";

type Phase = "closed" | "cracking" | "opening" | "lifting" | "sliding" | "open";

/** Timings in ms: the seal shivers, the flap swings back, the envelope lifts, the letter slides in. */
const CRACK_MS = 560;
const OPEN_MS = 1600;
const LIFT_MS = 700;
const SLIDE_MS = 800;

/**
 * Envelope chrome follows the site (cream paper, wine ink); the letter keeps its template.
 */
const INK = "#3B2A21";
const WINE = "#8E2433";
const MUTED = "#6E5A4E";

/**
 * Sealed envelope shown before the letter. The flat-lay photograph is split into its real folds:
 * the flap turns on its hinge, the pocket opens and the sheet rises out — one continuous opening.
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
      cracking: ["opening", CRACK_MS],
      opening: ["lifting", OPEN_MS],
      lifting: ["sliding", LIFT_MS],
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
  const lifting = phase === "lifting";
  const envelopeState: EnvelopeState =
    phase === "closed" ? "sealed" : phase === "cracking" ? "cracking" : "opening";

  return (
    <div className="relative mx-auto w-full max-w-md">
      {phase === "opening" && <HeartRain color={palette.accent} contained />}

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
        className="group relative mx-auto block w-full cursor-pointer px-2 pt-20 pb-6 text-center disabled:cursor-default"
      >
        {/* the envelope itself: ivory paper, wine seal, nothing else */}
        <div
          className="relative mx-auto w-full max-w-sm transition-[opacity,transform,filter] duration-500 ease-out"
          style={{
            opacity: lifting ? 0 : 1,
            transform: lifting ? "translateY(-6%) scale(1.02) rotate(-0.8deg)" : "none",
            filter: lifting ? "blur(2px)" : "none",
          }}
        >
          <div
            className={
              phase === "cracking"
                ? "motion-safe:animate-[sobre-shake_0.4s_ease-in-out]"
                : phase === "closed"
                  ? "motion-safe:animate-[env-float_9s_ease-in-out_infinite]"
                  : undefined
            }
          >
            <PhotoEnvelope state={envelopeState} />
          </div>
        </div>

        <p
          className="font-2l-serif mt-8 text-3xl leading-tight transition-opacity duration-300"
          style={{ color: INK, opacity: closed ? 1 : 0 }}
        >
          Tienes una carta, {recipientName}
        </p>
        <span
          className="font-2l-sans mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium text-[#FFF6E6] shadow-[0_10px_24px_-10px_rgba(142,36,51,0.7)] transition group-hover:scale-105"
          style={{ background: WINE, opacity: closed ? 1 : 0, transition: "opacity 300ms" }}
        >
          Abrir la carta
        </span>
        <span
          className="font-2l-sans mt-3 block text-xs transition-opacity duration-300"
          style={{ color: MUTED, opacity: closed ? 1 : 0 }}
        >
          Toca el sobre o el botón
        </span>
      </button>
    </div>
  );
}
