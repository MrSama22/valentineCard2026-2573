import { useEffect } from "react";
import { X } from "lucide-react";
import { track } from "../lib/analytics";
import { CardView, HeartRain } from "./card-view";
import { SealedGate } from "./sealed-gate";
import { MusicPlayer } from "./music-player";
import { TEMPLATES } from "../../shared/templates";

const DEMO = {
  senderName: "Alex",
  recipientName: "Mi amor",
  specialDate: "2027-02-14",
  message:
    "Eres la parte más bonita de cada día.\nGracias por caminar conmigo, incluso cuando el camino es largo.",
  photos: ["/images/demo-1.jpg", "/images/demo-2.jpg", "/images/demo-3.jpg"],
  togetherSince: "2024-02-14",
  ornament: "rosa",
  musicUrl: "https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v",
  coupons: [
    { title: "Masaje de 20 minutos", detail: "Yo pongo las manos, tú eliges la música" },
    { title: "Cena sorpresa", detail: "Yo cocino, tú solo llegas" },
  ],
};

/**
 * Full-screen example of a real card, so people see what they get before paying.
 * Uses demo data only. Shows the free version with the brand mark and a final CTA.
 */
export function ExampleModal({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const palette = TEMPLATES.crema;

  useEffect(() => {
    track("example_opened");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="Ejemplo de carta"
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 p-0 text-[#3B2A21] fixed inset-0 z-50 overflow-y-auto bg-[#F6EADB]/95 backdrop-blur-sm"
    >
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#3B2A21]/10 bg-[#F6EADB]/85 px-5 py-4 font-2l-sans backdrop-blur">
        <p className="text-sm text-[#6E5A4E]">Así se ve una carta. Esta es de ejemplo.</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ejemplo"
          className="rounded-full border border-[#3B2A21]/15 p-2 text-[#3B2A21] hover:bg-[#8E2433]/10"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="relative mx-auto max-w-xl px-4 pb-32 pt-10 sm:pt-16">
        <div className="relative">
          <HeartRain color={palette.accent} contained />
          <div className="relative z-10 pb-20">
            <SealedGate recipientName={DEMO.recipientName} senderName={DEMO.senderName} palette={palette}>
              <CardView
                senderName={DEMO.senderName}
                recipientName={DEMO.recipientName}
                specialDate={DEMO.specialDate}
                message={DEMO.message}
                photos={DEMO.photos}
                template="crema"
                countdown
                showBrand
                togetherSince={DEMO.togetherSince}
                coupons={DEMO.coupons}
                ornament={DEMO.ornament}
                musicUrl={DEMO.musicUrl}
                photoLayout="polaroid"
              />
            </SealedGate>
          </div>
          <MusicPlayer musicUrl={DEMO.musicUrl} accent={palette.accent} contained />
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#3B2A21]/10 bg-[#F6EADB]/95 px-5 py-3 font-2l-sans backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <p className="hidden text-sm text-[#6E5A4E] sm:block">
            Te toma unos minutos. Empiezas sin cuenta.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreate();
            }}
            className="inline-flex w-full items-center justify-center rounded-full bg-[#8E2433] px-7 py-3.5 text-[15px] font-medium text-[#FFF6E6] transition hover:bg-[#A3313F] sm:w-auto"
          >
            Crear mi carta así
          </button>
        </div>
      </div>
    </dialog>
  );
}
