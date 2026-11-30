import { useState } from "react";

/**
 * Hero visual for the landing: a sealed paper envelope that floats gently.
 * Tapping it opens the flap, then calls onOpen (the landing opens the live example).
 */
export function HeroEnvelope({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);

  // The envelope closes again once the example is open, so it can be tapped every time.
  function open() {
    if (opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onOpen();
      window.setTimeout(() => setOpening(false), 1200);
    }, 900);
  }

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* warm candle glow behind the envelope */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 scale-125 rounded-full bg-[radial-gradient(circle,rgba(244,103,143,0.38),rgba(232,197,138,0.12)_45%,transparent_70%)] blur-2xl motion-safe:animate-[glow-breathe_6s_ease-in-out_infinite]"
      />
      {/* props: polaroid behind, rose and pen in front; they settle in on load */}
      <div aria-hidden className="reveal pointer-events-none absolute -right-[6%] -top-[12%] z-10 w-[44%]" style={{ animationDelay: "0.25s" }}>
        <img src="/hero/polaroid-cut.png" alt="" className="h-auto w-full rotate-[9deg] drop-shadow-[0_18px_30px_rgba(0,0,0,0.45)]" />
      </div>
      <div aria-hidden className="reveal pointer-events-none absolute -right-[4%] bottom-[2%] z-20 w-[50%]" style={{ animationDelay: "0.5s" }}>
        <img src="/hero/pen-cut.png" alt="" className="h-auto w-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.5)]" />
      </div>
      <div aria-hidden className="reveal pointer-events-none absolute -left-[6%] bottom-[-4%] z-20 w-[34%]" style={{ animationDelay: "0.4s" }}>
        <img src="/hero/rose-cut.png" alt="" className="h-auto w-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]" />
      </div>
      <button
        type="button"
        onClick={open}
        aria-label="Abrir una carta de ejemplo"
        className="group relative block w-full cursor-pointer motion-safe:animate-[env-float_6s_ease-in-out_infinite]"
      >
        <div className="relative mx-auto aspect-[4/3] w-[86%]">
          {/* paper letter peeking out of the envelope */}
          <div
            className={`absolute inset-x-[8%] top-[10%] bottom-[18%] overflow-hidden rounded-md shadow-lg transition-transform duration-[900ms] ease-out ${
              opening ? "-translate-y-[28%]" : "translate-y-0"
            }`}
            style={{ backgroundImage: "url(/textures/paper-cream.jpg)", backgroundSize: "cover" }}
          >
            <div className="paper-grain absolute inset-0 opacity-40" />
            <div className="relative flex h-full flex-col justify-center gap-2 px-6 text-center">
              <span className="font-serif text-lg italic text-[#8A6A74]">Para ti</span>
              <span className="mx-auto h-px w-2/3 bg-[#C2375F]/25" />
              <span className="mx-auto h-px w-1/2 bg-[#C2375F]/20" />
              <span className="mx-auto h-px w-2/5 bg-[#C2375F]/15" />
            </div>
          </div>

          {/* envelope body with paper grain */}
          <div
            className="absolute inset-0 overflow-hidden rounded-2xl shadow-[0_40px_80px_-25px_rgba(0,0,0,0.7)]"
            style={{
              backgroundColor: "#EFBCCB",
              backgroundImage: "url(/textures/paper-envelope.jpg)",
              backgroundSize: "cover",
              backgroundBlendMode: "multiply",
            }}
          >
            <div aria-hidden className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" />
            <div aria-hidden className="paper-grain absolute inset-0 opacity-60" />
            {/* lower V-folds */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top right, transparent 49.5%, rgba(120,30,60,0.12) 50%, transparent 51%), linear-gradient(to top left, transparent 49.5%, rgba(120,30,60,0.12) 50%, transparent 51%)",
              }}
            />
          </div>

          {/* top flap */}
          <div
            className="absolute inset-x-0 top-0 h-[58%] origin-top transition-transform duration-[900ms] ease-in-out"
            style={{
              backgroundColor: "#F5CAD7",
              backgroundImage: "url(/textures/paper-envelope.jpg)",
              backgroundSize: "cover",
              backgroundBlendMode: "multiply",
              clipPath: "polygon(16px 0, calc(100% - 16px) 0, 100% 16px, 50% 100%, 0 16px)",
              transform: opening ? "rotateX(180deg)" : "rotateX(0deg)",
              transformOrigin: "top",
              filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.25))",
            }}
          >
            <div aria-hidden className="paper-fiber absolute inset-0 opacity-70 mix-blend-multiply" />
          </div>

          {/* wax seal with a slow pulse */}
          <img
            src="/textures/wax-seal.png"
            alt=""
            aria-hidden
            draggable={false}
            className={`absolute left-1/2 top-[58%] size-20 -translate-x-1/2 -translate-y-1/2 select-none drop-shadow-[0_10px_12px_rgba(0,0,0,0.55)] transition duration-500 ${
              opening ? "scale-0 opacity-0" : "group-hover:scale-105 motion-safe:animate-[seal-pulse_3s_ease-in-out_infinite]"
            }`}
          />
        </div>

        <p className="mt-6 text-center font-sans text-sm text-[#3B2A21]/75">
          Toca el sello para ver un ejemplo
        </p>
      </button>
    </div>
  );
}
