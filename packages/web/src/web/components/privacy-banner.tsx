import { useEffect, useState } from "react";
import { X } from "lucide-react";

/*
 * Ley 1581 de 2012 (Colombia). The responsable and contact fields are placeholders
 * until the legal owner of the service is confirmed. Do not launch with them unset.
 */
export const PRIVACY_RESPONSABLE = "[Razón social por confirmar]";
export const PRIVACY_CONTACT = "jhulianguerrero101010@gmail.com";

const STORAGE_KEY = "cd_privacy_ack";
const OPEN_EVENT = "cd:privacy";

/** Anything can open the privacy notice by dispatching this event. */
export function openPrivacyNotice() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function PrivacyBanner() {
  const [acked, setAcked] = useState(true);
  const [modal, setModal] = useState(false);

  useEffect(() => {
    setAcked(localStorage.getItem(STORAGE_KEY) === "1");
    const open = () => setModal(true);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  function accept() {
    localStorage.setItem(STORAGE_KEY, "1");
    setAcked(true);
  }

  return (
    <>
      {!acked && (
        <section
          aria-label="Aviso de privacidad"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6]/95 p-4 font-sans text-sm text-[#3B2A21] shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center"
        >
          <p className="flex-1 text-xs text-[#6E5A4E] sm:text-sm">
            Usamos tu nombre, correo y las fotos que subes solo para crear tu carta. Tú decides qué
            subir y puedes pedir cambios o borrar tus datos en cualquier momento.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setModal(true)}
              className="rounded-full border border-[#3B2A21]/15 px-4 py-2 hover:bg-[#8E2433]/5"
            >
              Ver aviso
            </button>
            <button
              type="button"
              onClick={accept}
              className="rounded-full bg-[#8E2433] px-4 py-2 font-medium text-[#FFF6E6] hover:bg-[#A3313F]"
            >
              Entendido
            </button>
          </div>
        </section>
      )}
      {modal && <PrivacyModal onClose={() => setModal(false)} />}
    </>
  );
}

function PrivacyModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <dialog
      open
      aria-modal="true"
      aria-label="Aviso de privacidad"
      className="m-0 h-dvh max-h-none w-full max-w-none border-0 p-0 text-[#3B2A21] fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="max-h-[85vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-3xl border border-[#3B2A21]/15 bg-[#FFF6E6] p-6 font-sans text-sm leading-relaxed text-[#6E5A4E] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#3B2A21]">Aviso de privacidad</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso"
            className="rounded-full p-1.5 hover:bg-[#8E2433]/10 hover:text-[#8E2433]"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="font-medium text-[#3B2A21]">Responsable del tratamiento</h3>
          <p>
            {PRIVACY_RESPONSABLE}. Contacto: {PRIVACY_CONTACT}.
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
      </div>
    </dialog>
  );
}
