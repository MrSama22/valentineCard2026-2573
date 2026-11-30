import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

/** A digital card. Only the server sets ownerId, unlocked and unlockMethod. */
export const projects = sqliteTable(
  "projects",
  {
    id: id(),
    ownerId: text("owner_id").notNull(),
    slug: text("slug").notNull().unique(),
    senderName: text("sender_name").notNull(),
    recipientName: text("recipient_name").notNull(),
    specialDate: text("special_date"),
    message: text("message").notNull(),
    photos: text("photos").notNull().default("[]"), // JSON array of data URLs, max 20
    unlocked: integer("unlocked", { mode: "boolean" }).notNull().default(false),
    unlockMethod: text("unlock_method"), // "mercadopago" | "referrals" | null
    /** When the brand comes back. Null with unlocked=true means forever. */
    unlockedUntil: integer("unlocked_until", { mode: "timestamp" }),
    template: text("template").notNull().default("noche"), // noche | crema | rojo
    musicUrl: text("music_url"), // Spotify or YouTube link, validated by shared/music.ts
    sealed: integer("sealed", { mode: "boolean" }).notNull().default(true), // envelope to open first
    countdown: integer("countdown", { mode: "boolean" }).notNull().default(true),
    hearts: integer("hearts", { mode: "boolean" }).notNull().default(true), // falling hearts
    togetherSince: text("together_since"), // YYYY-MM-DD, drives the "tiempo juntos" counter
    coupons: text("coupons").notNull().default("[]"), // JSON array of {title, detail}, max 6
    photoLayout: text("photo_layout").notNull().default("cuadricula"), // cuadricula | polaroid | destacada | tira
    fontStyle: text("font_style").notNull().default("serif"), // serif | manuscrita | moderna
    ornament: text("ornament").notNull().default("ninguno"), // ninguno | rosa | margarita | lavanda
    ambientSound: integer("ambient_sound", { mode: "boolean" }).notNull().default(false), // room loop, starts on tap
    smoothMotion: integer("smooth_motion", { mode: "boolean" }).notNull().default(true), // off = no animations
    readAll: integer("read_all", { mode: "boolean" }).notNull().default(false), // on = whole message at once
    accent: text("accent"), // optional #RRGGBB override of the template accent
    blocks: text("blocks"), // JSON array of block ids in reading order; null on cards saved before blocks
    viewCount: integer("view_count").notNull().default(0), // times the public card was opened
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("projects_owner_idx").on(t.ownerId)],
);

/** One row per Mercado Pago payment attempt. The amount is fixed at creation. */
export const payments = sqliteTable("payments", {
  id: id(),
  projectId: text("project_id").notNull(),
  ownerId: text("owner_id").notNull(),
  amountCop: integer("amount_cop").notNull(),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  mpPaymentId: text("mp_payment_id").unique(), // idempotency key from Mercado Pago
  createdAt: createdAt(),
});

/** A valid referral: the referred user created their own card after signing in. */
export const referrals = sqliteTable("referrals", {
  id: id(),
  referrerId: text("referrer_id").notNull(),
  referredUserId: text("referred_user_id").notNull().unique(),
  createdAt: createdAt(),
});

/** Funnel events for /admin. */
export const events = sqliteTable(
  "events",
  {
    id: id(),
    name: text("name").notNull(),
    userId: text("user_id"),
    meta: text("meta"),
    createdAt: createdAt(),
  },
  (t) => [index("events_name_idx").on(t.name)],
);
export * from "./auth-schema";
