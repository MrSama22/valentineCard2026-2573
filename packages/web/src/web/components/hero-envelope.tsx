import { useState } from "react";

/**
 * Hero visual for the landing: the sealed envelope from the reference photograph
 * (ivory paper, burgundy wax seal, crimson rose, gold ribbons). The photo is
 * feathered into the page paper with .sobre-fade, and tapping it lifts the
 * envelope away before the live example opens.
 */
export function HeroEnvelope({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);

  // The envelope settles back once the example is open, so it can be tapped every time.
  function open() {
    if (opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onOpen();
      window.setTimeout(() => setOpening(false), 1200);
    }, 620);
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
        className="group relative block w-full cursor-pointer"
      >
        <div className={opening ? undefined : "motion-safe:animate-[env-float_8s_ease-in-out_infinite]"}>
          <div
            className="sobre-fade"
            style={{
              opacity: opening ? 0 : 1,
              transform: opening ? "translateY(-16px) scale(1.05) rotate(-1.2deg)" : "none",
              filter: opening ? "blur(3px)" : "none",
              transition:
                "opacity 620ms ease-out, transform 700ms cubic-bezier(0.3,0,0.2,1), filter 620ms ease-out",
            }}
          >
            <img
              src="/hero/sobre.jpg"
              width={1184}
              height={880}
              alt=""
              draggable={false}
              className="h-auto w-full select-none drop-shadow-[0_28px_45px_rgba(74,52,32,0.22)] transition duration-700 group-hover:scale-[1.015]"
            />
          </div>
        </div>

        <p className="font-2l-sans mt-6 text-center text-sm text-[#3B2A21]/75">
          Toca el sobre para ver un ejemplo
        </p>
      </button>
    </div>
  );
}
