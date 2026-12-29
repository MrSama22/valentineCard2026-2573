import { Check, Heart, Lock, RotateCcw } from "lucide-react";
import { TEMPLATES, TEMPLATE_IDS } from "../../shared/templates";
import { FONT_IDS, FONTS, ORNAMENTS, ORNAMENT_IDS } from "../../shared/card-options";
import type { CardDraft } from "../lib/draft";
import { Choice } from "./letter";

export { EMPTY_DRAFT, COUPON_IDEAS, type CardDraft } from "../lib/draft";

/** Marks a design choice that only shows once the card is unlocked. */
function PremiumTag() {
  return (
    <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-[#D9A441]/60 bg-[#D9A441]/10 px-2 py-0.5 align-middle text-[10px] uppercase tracking-wide text-[#8E2433]">
      <Lock className="size-3" /> Prepago
    </span>
  );
}

function Toggle({
  label,
  hint,
  checked,
  premium,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  premium?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#3B2A21]/15 bg-[#FFF6E6] px-4 py-3">
      <span>
        <span className="block text-sm text-[#3B2A21]">
          {label}
          {premium && <PremiumTag />}
        </span>
        <span className="block text-xs text-[#6E5A4E]">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-[#8E2433]" : "bg-[#3B2A21]/15"}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition ${checked ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </label>
  );
}

/** Everything about how the card looks and behaves, except its text and blocks. Lives in the editor's Estilo panel. */
export function StyleDrawer({ draft, onChange }: { draft: CardDraft; onChange: (next: CardDraft) => void }) {
  const set = <K extends keyof CardDraft>(key: K, value: CardDraft[K]) => onChange({ ...draft, [key]: value });
  const templateAccent = TEMPLATES[draft.template].accent;

  return (
    <div className="space-y-8 font-sans">
      <p className="rounded-2xl border border-dashed border-[#D9A441]/60 bg-[#D9A441]/5 px-4 py-3 text-sm text-[#6E5A4E]">
        Lo marcado como <span className="text-[#8E2433]">Prepago</span> se ve en tu vista previa con candado; en
        el link compartido aparece cuando desbloqueas la carta (con pago único o invitando a 3 personas).
      </p>
      <section className="space-y-3">
        <h3 className="text-sm text-[#6E5A4E]">Tema</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TEMPLATE_IDS.map((id) => {
            const t = TEMPLATES[id];
            const active = draft.template === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => set("template", id)}
                className={`overflow-hidden rounded-2xl border p-2 text-left transition ${
                  active ? "border-[#8E2433] ring-2 ring-[#8E2433]/30" : "border-[#3B2A21]/15 hover:border-[#3B2A21]/25"
                }`}
              >
                <span
                  className="paper-fiber relative block h-20 overflow-hidden rounded-xl p-3"
                  style={{ background: t.bg, color: t.fg }}
                >
                  <span className="block text-[13px] leading-tight" style={{ fontFamily: FONTS[draft.fontStyle].display }}>
                    Para ti
                  </span>
                  <span className="mt-1.5 block h-px w-8" style={{ background: t.accent }} />
                  <span className="absolute bottom-2 right-2 size-4 rounded-full" style={{ background: t.accent }} />
                </span>
                <span className="mt-2 flex items-center justify-between px-1 text-sm text-[#3B2A21]">
                  {t.label}
                  {active && <Check className="size-4 text-[#8E2433]" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm text-[#6E5A4E]">Letra</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {FONT_IDS.map((id) => (
            <Choice key={id} active={draft.fontStyle === id} onClick={() => set("fontStyle", id)}>
              <span className="block text-lg leading-tight text-[#3B2A21]" style={{ fontFamily: FONTS[id].display }}>
                {FONTS[id].label}
              </span>
            </Choice>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-3 text-sm text-[#6E5A4E]">
          Color de acento
          <input
            type="color"
            aria-label="Color de acento"
            value={draft.accent || templateAccent}
            onChange={(e) => set("accent", e.target.value)}
            className="size-9 cursor-pointer rounded-lg border border-[#3B2A21]/15 bg-transparent"
          />
        </label>
        {draft.accent && (
          <button
            type="button"
            onClick={() => set("accent", "")}
            className="inline-flex items-center gap-1.5 text-xs text-[#6E5A4E] hover:text-[#8E2433]"
          >
            <RotateCcw className="size-3.5" /> Usar el color del estilo
          </button>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm text-[#6E5A4E]">Adorno, arriba del nombre</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ORNAMENT_IDS.map((id) => {
            const o = ORNAMENTS[id];
            const active = draft.ornament === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => set("ornament", id)}
                className={`relative flex flex-col items-center justify-center gap-2 rounded-2xl border p-3 transition ${
                  active ? "border-[#8E2433] bg-[#8E2433]/10" : "border-[#3B2A21]/15 hover:border-[#3B2A21]/25"
                }`}
              >
                {o.src ? (
                  <img src={o.src} alt="" className="size-20 object-contain" />
                ) : (
                  <span className="flex size-20 items-center justify-center rounded-full border border-dashed border-[#3B2A21]/25">
                    <Heart className="size-6 text-[#6E5A4E]" />
                  </span>
                )}
                <span className="text-center text-sm text-[#3B2A21]">
                  {o.label}
                  {o.src && <PremiumTag />}
                </span>
                {active && (
                  <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-[#8E2433] text-[#FFF6E6]">
                    <Check className="size-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm text-[#6E5A4E]">Opciones</h3>
        <Toggle
          label="Sobre sellado"
          hint="Tu persona toca el sello antes de leer la carta."
          checked={draft.sealed}
          onChange={(v) => set("sealed", v)}
        />
        <Toggle
          label="Cuenta regresiva"
          hint="Muestra los días que faltan para la fecha especial."
          checked={draft.countdown}
          onChange={(v) => set("countdown", v)}
        />
        <Toggle
          label="Sonido de sala"
          hint="Lluvia y fuego suave. Suena solo si tu persona lo activa."
          checked={draft.ambientSound}
          premium
          onChange={(v) => set("ambientSound", v)}
        />
        <Toggle
          label="Movimiento suave"
          hint="Sobre que se abre, palabras que aparecen y corazones. Apágalo para una carta quieta."
          checked={draft.smoothMotion}
          onChange={(v) => set("smoothMotion", v)}
        />
        <Toggle
          label="Lluvia de corazones"
          hint="Corazones que caen detrás de la carta. Requiere movimiento suave."
          checked={draft.hearts}
          onChange={(v) => set("hearts", v)}
        />
        <Toggle
          label="Leer todas las palabras"
          hint="Muestra el mensaje completo de una vez. Apagado, las palabras aparecen una por una."
          checked={draft.readAll}
          onChange={(v) => set("readAll", v)}
        />
      </section>
    </div>
  );
}
