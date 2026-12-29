import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";

/*
 * Ley 1581 de 2012 (Colombia) for personal data and Ley 1480 de 2011 for consumer terms.
 * The responsible and contact are real values; update them if the business changes.
 */
export const PRIVACY_RESPONSABLE = "Jhulian Guerrero";
export const PRIVACY_CONTACT = "jhulianguerrero101010@gmail.com";

const STORAGE_KEY = "cd_privacy_ack";
const OPEN_EVENT = "cd:legal";

export type LegalTopic = "privacy" | "terms";

/** Anything can open a legal notice by dispatching this event. */
export function openPrivacyNotice() {
  window.dispatchEvent(new CustomEvent<LegalTopic>(OPEN_EVENT, { detail: "privacy" }));
}

export function openTerms() {
  window.dispatchEvent(new CustomEvent<LegalTopic>(OPEN_EVENT, { detail: "terms" }));
}

/**
 * Slim notice for the editor. It shows only after the person starts writing, sits inside the page
 * (it never covers the headline, the CTA or the sticky bar) and can be dismissed for good.
 */
export function PrivacyBar({ active }: { active: boolean }) {
  const [acked, setAcked] = useState(true);

  useEffect(() => {
    setAcked(localStorage.getItem(STORAGE_KEY) === "1");
  }, []);

  if (!active || acked) return null;

  function accept() {
    localStorage.setItem(STORAGE_KEY, "1");
    setAcked(true);
  }

  return (
    <section
      aria-label="Aviso de privacidad"
      className="flex flex-col gap-2 rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6] px-4 py-3 font-sans text-xs text-[#6E5A4E] sm:flex-row sm:items-center sm:gap-3"
    >
      <p className="flex-1">
        Usamos tu nombre, correo y las fotos que subes solo para crear tu carta. Puedes pedir cambios
        o borrar tus datos cuando quieras.
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={openPrivacyNotice}
          className="rounded-full border border-[#3B2A21]/15 px-3 py-1.5 text-[#3B2A21] hover:bg-[#8E2433]/5"
        >
          Ver aviso
        </button>
        <button
          type="button"
          onClick={accept}
          className="rounded-full bg-[#8E2433] px-3 py-1.5 font-medium text-[#FFF6E6] hover:bg-[#A3313F]"
        >
          Entendido
        </button>
      </div>
    </section>
  );
}

/** Global host for the privacy notice and the terms. Mounted once in App. */
export function PrivacyNotice() {
  const [topic, setTopic] = useState<LegalTopic | null>(null);

  useEffect(() => {
    const open = (e: Event) => {
      const detail = (e as CustomEvent<LegalTopic>).detail;
      setTopic(detail === "terms" ? "terms" : "privacy");
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (!topic) return null;
  const onClose = () => setTopic(null);
  return topic === "terms" ? <TermsModal onClose={onClose} /> : <PrivacyModal onClose={onClose} />;
}

function LegalModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <dialog
      open
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[60] m-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center border-0 bg-black/70 p-3 text-[#3B2A21] backdrop-blur-sm sm:items-center"
    >
      <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-6 font-sans text-sm leading-relaxed text-[#6E5A4E] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#3B2A21]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-1.5 hover:bg-[#8E2433]/10 hover:text-[#8E2433]"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="mt-5 space-y-4">{children}</div>
      </div>
    </dialog>
  );
}

function PrivacyModal({ onClose }: { onClose: () => void }) {
  return (
    <LegalModal title="Aviso de privacidad" onClose={onClose}>
      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">Responsable del tratamiento</h3>
        <p>
          {PRIVACY_RESPONSABLE}, persona natural, Colombia. Contacto:{" "}
          <a className="underline" href={`mailto:${PRIVACY_CONTACT}`}>
            {PRIVACY_CONTACT}
          </a>
          .
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">Para qué usamos tus datos</h3>
        <p>
          Tu nombre, el correo con el que entras, el texto de tu carta, las fotos, la canción y las
          fechas se usan para crear y mostrar tu carta en su link, procesar el pago único y darte
          soporte. No vendemos tus datos.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">Tus derechos</h3>
        <p>
          Como titular, puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar la
          autorización para su tratamiento, escribiendo al correo de contacto. Puedes consultar
          también la Superintendencia de Industria y Comercio si consideras que no se respetan tus
          derechos.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">Fotos de otras personas</h3>
        <p>
          Las fotos y nombres de otras personas que subes son datos personales de ellas. Tú eres
          responsable de tener su permiso para compartirlas en tu carta.
        </p>
      </div>
    </LegalModal>
  );
}

function TermsModal({ onClose }: { onClose: () => void }) {
  return (
    <LegalModal title="Términos y condiciones" onClose={onClose}>
      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">1. Qué es Carta Digital</h3>
        <p>
          Es un servicio para crear una carta digital y compartirla con un link o un código QR. Lo
          presta {PRIVACY_RESPONSABLE}, persona natural, Colombia. Contacto:{" "}
          <a className="underline" href={`mailto:${PRIVACY_CONTACT}`}>
            {PRIVACY_CONTACT}
          </a>
          .
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">2. Plan gratis</h3>
        <p>
          Incluye una carta por cuenta, con la marca &quot;Hecho con Carta Digital&quot;. El link
          funciona 30 días y nunca vence antes del 15 de febrero siguiente a la fecha de creación.
          Pasado ese plazo, la carta deja de verse hasta que se desbloquee.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">3. Plan desbloqueado</h3>
        <p>
          El desbloqueo es un pago único por carta a través de Mercado Pago, en pesos colombianos.
          Quita la marca y el vencimiento de esa carta para siempre y permite crear más cartas desde
          la cuenta. También se desbloquea gratis cuando 3 personas distintas entran con tu link de
          invitación, crean su carta y la guardan.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">4. Reembolsos</h3>
        <p>
          Si el link no funciona o tu carta no se ve después del pago, escríbenos al correo de
          contacto y lo arreglamos o te devolvemos el dinero.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">5. Tu contenido</h3>
        <p>
          Tú respondes por las fotos, nombres y textos que subes y por tener permiso de las personas
          que aparecen en ellos. No usamos tu carta para publicidad.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium text-[#3B2A21]">6. Pagos y cambios</h3>
        <p>
          El pago lo procesa Mercado Pago; no guardamos los datos de tu tarjeta. Podemos actualizar
          estos términos: la versión vigente es la publicada en esta página.
        </p>
      </div>
    </LegalModal>
  );
}
