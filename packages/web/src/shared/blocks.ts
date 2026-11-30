/** The pieces a card is made of. The sender orders them in the editor; the reader sees them in that order. */

export const BLOCK_IDS = ["para", "fecha", "juntos", "mensaje", "fotos", "cupones", "cancion", "firma"] as const;
export type BlockId = (typeof BLOCK_IDS)[number];

export const BLOCKS: Record<BlockId, { label: string; hint: string }> = {
  para: { label: "Para", hint: "Nombre de tu persona y adorno" },
  fecha: { label: "Fecha", hint: "Fecha especial y cuenta regresiva" },
  juntos: { label: "Tiempo juntos", hint: "Desde cuándo están juntos" },
  mensaje: { label: "Mensaje", hint: "Lo que sientes, en tus palabras" },
  fotos: { label: "Fotos", hint: "Hasta 20 fotos en el acomodo que elijas" },
  cupones: { label: "Cupones", hint: "Promesas que puede canjear" },
  cancion: { label: "Canción", hint: "Link de Spotify o YouTube" },
  firma: { label: "Firma", hint: "Con amor, tu nombre" },
};

/** A card cannot be saved without these pieces. */
export const REQUIRED_BLOCKS: BlockId[] = ["para", "mensaje", "firma"];

export function isBlockId(v: unknown): v is BlockId {
  return typeof v === "string" && (BLOCK_IDS as readonly string[]).includes(v);
}

export type BlockFlags = {
  specialDate?: string | null;
  togetherSince?: string | null;
  musicUrl?: string | null;
  photos?: number;
  coupons?: number;
};

/** Order for cards saved before blocks existed. Built from the fields those cards already had. */
export function legacyBlocks(f: BlockFlags): BlockId[] {
  const out: BlockId[] = ["para"];
  if (f.specialDate) out.push("fecha");
  if (f.togetherSince) out.push("juntos");
  out.push("mensaje");
  if ((f.photos ?? 0) > 0) out.push("fotos");
  if ((f.coupons ?? 0) > 0) out.push("cupones");
  if (f.musicUrl) out.push("cancion");
  out.push("firma");
  return out;
}

/** Reads the saved order. Unknown ids are dropped; a missing order falls back to the legacy one. */
export function resolveBlocks(raw: unknown, flags: BlockFlags): BlockId[] {
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }
  if (!Array.isArray(data)) return legacyBlocks(flags);
  const seen = new Set<BlockId>();
  for (const v of data) if (isBlockId(v)) seen.add(v);
  return [...seen];
}
