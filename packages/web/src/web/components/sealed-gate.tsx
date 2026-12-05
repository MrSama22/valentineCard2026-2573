import { useEffect, useState, type ReactNode } from "react";
import { track } from "../lib/analytics";
import { HeartRain } from "./card-view";
import type { TemplatePalette } from "../../shared/templates";

type Phase = "closed" | "cracking" | "opening" | "lifting" | "sliding" | "open";

/** Timings in ms: the seal gives way, the flap lifts, the envelope dissolves, the letter slides in. */
const CRACK_MS = 520;
const OPEN_MS = 760;
const LIFT_MS = 520;
const SLIDE_MS = 620;

/**
 * Envelope chrome follows the site (cream paper, wine ink, rose sprig); the letter keeps its template.
 */
const INK = "#3B2A21";
const WINE = "#8E2433";
const MUTED = "#6E5A4E";

/**
 * Sealed envelope shown before the letter: two photographs of the same flat-lay, shot on the same
 * ivory card — sealed, and with the flap folded back and the wax seal broken. Tapping shakes the
 * seal loose, the flap lifts, the envelope dissolves and the letter slides out.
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
  const sealed = phase === "closed" || phase === "cracking";
  const lifting = phase === "lifting";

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
        className="group relative mx-auto block w-full cursor-pointer px-2 pb-6 pt-2 text-center disabled:cursor-default"
      >
        {/* the envelope itself: the sealed flat-lay, feathered into the page paper */}
        <div
          className="relative mx-auto w-full max-w-sm transition-[opacity,transform,filter] duration-500 ease-out"
          style={{
            opacity: lifting ? 0 : 1,
            transform: lifting ? "translateY(-5%) scale(1.03) rotate(-0.8deg)" : "none",
            filter: lifting ? "blur(2px)" : "none",
          }}
        >
          <div
            className={
              phase === "cracking"
                ? "motion-safe:animate-[sobre-shake_0.5s_ease-in-out]"
                : phase === "closed"
                  ? "motion-safe:animate-[env-float_9s_ease-in-out_infinite]"
                  : undefined
            }
          >
            <div className="sobre-fade relative">
              <img
                src="/hero/sobre.jpg"
                width={1184}
                height={880}
                alt=""
                aria-hidden
                draggable={false}
                className="h-auto w-full select-none drop-shadow-[0_28px_45px_rgba(74,52,32,0.24)]"
                style={{
                  opacity: sealed ? 1 : 0,
                  transition: "opacity 620ms ease-out",
                }}
              />
              {/* the same envelope with its flap folded back and the seal broken */}
              <img
                src="/hero/sobre-abierto.jpg"
                width={1184}
                height={880}
                alt=""
                aria-hidden
                draggable={false}
                className="absolute inset-0 h-full w-full select-none drop-shadow-[0_28px_45px_rgba(74,52,32,0.24)]"
                style={{
                  opacity: sealed ? 0 : 1,
                  transform: sealed ? "scale(1.012)" : "scale(1)",
                  transition: "opacity 620ms ease-out, transform 900ms cubic-bezier(0.3,0,0.2,1)",
                }}
              />
            </div>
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
