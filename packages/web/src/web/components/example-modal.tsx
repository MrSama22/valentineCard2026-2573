import { useEffect } from "react";
import { X } from "lucide-react";
import { track } from "../lib/analytics";
import { CardView, HeartRain } from "./card-view";
import { SealedGate } from "./sealed-gate";
import { MusicPlayer } from "./music-player";
import { TEMPLATES } from "../../shared/templates";

const DEMO = {
  senderName: "Jhulian",
  recipientName: "Mi amor",
  specialDate: "2027-02-14",
  message: "Eres la parte más bonita de cada día.\nGracias por caminar conmigo, incluso cuando el camino es largo.",
  photos: [] as string[],
  togetherSince: "2024-02-14",
  coupons: [
    { title: "Masaje de 20 minutos", detail: "Yo pongo las manos, tú eliges la música" },
    { title: "Cena sorpresa", detail: "Yo cocino, tú solo llegas" },
  ],
};

/**
 * Full-screen example of a real card, so people see what they get before paying.
 * Uses demo data only. Shows the free version with the brand mark.
 */
export function ExampleModal({ onClose }: { onClose: () => void }) {
  const palette = TEMPLATES.noche;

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
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 p-0 text-[#3B2A21] fixed inset-0 z-50 overflow-y-auto bg-[#FFF6E6]/90 backdrop-blur-sm"
    >
      <div className="sticky top-0 z-20 flex items-center justify-between bg-[#FFF6E6]/70 px-5 py-4 font-sans backdrop-blur">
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
      <div className="relative mx-auto max-w-xl px-4 pb-16 pt-4">
        <div
          className="relative overflow-hidden rounded-[2rem] border border-[#3B2A21]/15 p-4 shadow-2xl sm:p-6"
          style={{ background: palette.page }}
        >
          <HeartRain color={palette.accent} contained />
          <div className="relative z-10 pb-20">
            <SealedGate recipientName={DEMO.recipientName} senderName={DEMO.senderName} palette={palette}>
              <CardView {...DEMO} template="noche" countdown showBrand />
            </SealedGate>
          </div>
          <MusicPlayer musicUrl={null} accent={palette.accent} contained />
        </div>
      </div>
    </dialog>
  );
}
