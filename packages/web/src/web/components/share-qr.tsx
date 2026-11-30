import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

/** QR code for a card link, with a PNG download so it can be printed or posted. */
export function ShareQr({ url }: { url: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      margin: 1,
      width: 320,
      color: { dark: "#120A10", light: "#FFFFFF" },
    }).then((data) => {
      if (!cancelled) setSrc(data);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!src) return null;
  return (
    <div className="flex flex-wrap items-center gap-5 font-sans">
      <img src={src} alt="Código QR de tu carta" className="size-36 rounded-2xl bg-white p-2" />
      <div className="space-y-2">
        <p className="text-sm text-[#6E5A4E]">Pégalo en una foto, una tarjeta o un regalo impreso.</p>
        <a
          href={src}
          download="carta-digital-qr.png"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3B2A21]/15 px-4 py-2 text-sm hover:bg-[#8E2433]/5"
        >
          <Download className="size-4" /> Descargar QR
        </a>
      </div>
    </div>
  );
}
