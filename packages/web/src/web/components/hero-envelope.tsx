import { useRef, useState } from "react";
import { PhotoEnvelope, type EnvelopeState } from "./photo-envelope";

const CRACK_MS = 560;
const SWING_MS = 1500;

/**
 * Hero visual for the landing: the sealed flat-lay envelope, no props — just ivory paper and the
 * wine wax seal. Tapping it shivers the seal loose and the flap swings back on its hinge while the
 * sheet rises, before the live example opens.
 */
export function HeroEnvelope({ onOpen }: { onOpen: () => void }) {
  const [stage, setStage] = useState<EnvelopeState>("sealed");
  const timers = useRef<number[]>([]);

  function open() {
    if (stage !== "sealed") return;
    timers.current.forEach((t) => window.clearTimeout(t));
    setStage("cracking");
    timers.current = [
      window.setTimeout(() => setStage("opening"), CRACK_MS),
      window.setTimeout(() => onOpen(), CRACK_MS + SWING_MS * 0.75),
      window.setTimeout(() => setStage("sealed"), CRACK_MS + SWING_MS + 1200),
    ];
  }

  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* warm candle glow behind the envelope */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 scale-125 rounded-full bg-[radial-gradient(circle,rgba(217,164,65,0.3),rgba(142,36,51,0.12)_45%,transparent_70%)] blur-2xl motion-safe:animate-[glow-breathe_6s_ease-in-out_infinite]"
      />
      <button
        type="button"
        onClick={open}
        aria-label="Abrir una carta de ejemplo"
        className="group relative block w-full cursor-pointer pt-1 sm:pt-16"
      >
        <div
          className={
            stage === "sealed"
              ? "relative motion-safe:animate-[env-float_9s_ease-in-out_infinite]"
              : stage === "cracking"
                ? "relative motion-safe:animate-[sobre-shake_0.4s_ease-in-out]"
                : "relative"
          }
          style={{
            opacity: stage === "opening" ? 0.92 : 1,
            transition: "opacity 700ms ease-out",
          }}
        >
          <PhotoEnvelope state={stage} />
        </div>

        <p className="font-2l-sans mt-3 text-center text-sm text-[#3B2A21]/75 sm:mt-6">
          Toca el sobre para ver un ejemplo
        </p>
      </button>
    </div>
  );
}
