import { useMemo, useState } from "react";
import { Music2, X } from "lucide-react";
import { parseMusicUrl } from "../../shared/music";

/**
 * Vinyl disc in the corner. Tapping it opens the Spotify/YouTube player and the disc spins.
 * The iframe stays mounted while closed, so the song keeps playing after the panel is hidden.
 * `contained` places it inside its relative parent (used by the editor preview).
 */
export function MusicPlayer({
  musicUrl,
  accent = "#8E2433",
  contained = false,
}: {
  musicUrl?: string | null;
  accent?: string;
  contained?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const music = useMemo(() => parseMusicUrl(musicUrl), [musicUrl]);
  if (!music) return null;

  const pos = contained ? "absolute" : "fixed";

  return (
    <div className={`${pos} bottom-4 right-4 z-30 flex flex-col items-end gap-3`}>
      <div
        className={`origin-bottom-right overflow-hidden rounded-2xl border border-[#3B2A21]/15 bg-[#FFF6E6]/95 shadow-2xl backdrop-blur-xl transition-all duration-300 ${
          open ? "w-72 opacity-100" : "pointer-events-none h-0 w-72 opacity-0"
        }`}
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <p className="font-sans text-[11px] uppercase tracking-[0.25em] text-[#8E2433]">Nuestra canción</p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar reproductor"
            className="rounded-full p-1 text-white/70 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
        <iframe
          src={music.src}
          title="Canción"
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
          className="mt-2 w-full"
          style={{ height: Math.min(music.height, 152), border: 0 }}
        />
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Ocultar canción" : "Reproducir nuestra canción"}
        aria-expanded={open}
        className="group relative size-16 rounded-full shadow-[0_10px_30px_-5px_rgba(0,0,0,0.6)] transition active:scale-95"
        style={{
          background:
            "repeating-radial-gradient(circle at center, #111 0 2px, #1c1c1c 3px 4px)",
        }}
      >
        <span
          className={`absolute inset-0 rounded-full ${open ? "animate-[spin_3s_linear_infinite] motion-reduce:animate-none" : ""}`}
          style={{
            background:
              "conic-gradient(from 90deg, #222, #3a3a3a, #161616, #3a3a3a, #222)",
          }}
        />
        <span
          className="absolute left-1/2 top-1/2 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          style={{ background: accent }}
        >
          <Music2 className="size-3 text-white" />
        </span>
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 size-3 animate-pulse rounded-full bg-[#D9A441]" />
        )}
      </button>
    </div>
  );
}
