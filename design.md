# Carta Digital — Design

Web app (Spanish, Colombia) where couples write a digital love letter and share it as an interactive card. Free link for 7 days; paid unlock via Mercado Pago (COP). Sales peak before San Valentín.

## Direction
Two moods, one system. The editor and landing use dark romantic glass (plum-black, rose glow). The public card follows the chosen template, so the recipient sees a playful pink letter, a moody night letter, and so on. Calm and intimate, not kitschy, but playful enough to share. Motion: sealed envelope opens with a flap and seal animation, falling hearts behind the card, a vinyl disc that spins while the song player is open. All motion stops under `prefers-reduced-motion`.

## Palette
Editor (CSS variables in styles.css):
| Token | Hex | Use |
|-------|-----|-----|
| background | #120A10 | Page |
| surface | rgba(255,255,255,0.06) | Glass panels |
| border | rgba(255,255,255,0.12) | Hairlines |
| foreground | #F7EEF2 | Text |
| muted | #B9A3AD | Secondary text |
| rose | #F4678F | Primary accent, buttons |
| gold | #E8C58A | Signature, badges, unlock |

Card templates (`src/shared/templates.ts`):
| Template | Background | Accent | Use |
|----------|------------|--------|-----|
| Noche | #1d1119 | #F4678F | Default, dark and romantic |
| Crema | #FFF6EE | #C2375F | Soft and editorial |
| Rojo | #5A0F1E | #FF8FA8 | Intense |
| Rosa | #FFE4EE | #E8336D | Playful, pink |

Each card can override the template accent with its own color (`accent`).

## Typography
- Display: Fraunces (serif), default card letter.
- Handwritten option: Dancing Script (cards with the "Manuscrita" font).
- Body: DM Sans (UI, and the "Moderna" card option).
- Card letter fonts come from `src/shared/card-options.ts` (`FONTS`).

## Screens
1. `/` Landing (signed out): hero, feature chips, live example card. Signed in: editor on the left, live preview on the right (phone frame, "Ver como sobre sellado" toggle, disc player shown in the preview), list of my cards, share block (link, copy, QR), unlock block, referral block.
2. `/r/:slug` Public card. Sealed envelope first (if on), then the letter: countdown, "tiempo juntos" counter, message, photos in the chosen layout, cupones de amor, signature. Vinyl disc bottom-right opens the Spotify/YouTube embed. Brand footer "Hecho con Carta Digital" until unlocked. Expired free links show a notice.
3. `/admin` Funnel and approved payments (admin role only).

## Editor sections
Tu carta (names, message) · Fechas (special date, together since) · Diseño (4 templates, 3 fonts, accent color) · Fotos (up to 20, reorder with arrows, 4 layouts) · Canción · Cupones de amor (up to 6, quick ideas) · Experiencia (sealed, countdown, hearts).

## Photo layouts
- Cuadrícula: three columns, in order.
- Polaroid: loose, slightly rotated frames.
- Destacada: first photo large, the rest in a grid.
- Tira: one horizontal scrolling row.

## Rules
- Photos: max 20, compressed client-side (800 px, JPEG) before upload. Stored as base64 in the DB for now; move to object storage (Tigris) before launch.
- Music: Spotify or YouTube links only. Validated by `src/shared/music.ts` on both sides. The spinning disc is a UI state; we cannot read whether the embed is playing.
- Coupons: max 6, title up to 40 chars, detail up to 80 chars.
- Experience toggles per card: sealed envelope, countdown, falling hearts. Defaults on.
- Views: `viewCount` increments once per public page load (no rate limit yet).
- Share: WhatsApp, copy link, QR code with PNG download in the editor.
- Prices come from the server only (COP 14.900 launch, then COP 19.900).

## Round 3: landing and editor structure

- **Landing order:** hero (envelope first on mobile, text below) → cómo funciona (3 steps) → precios (Gratis vs Desbloqueada, price read from `usePrice()`) → lo que incluye → footer (ejemplo, precios, aviso de privacidad, contacto).
- **Hero visual:** `components/hero-envelope.tsx`. Floating envelope, paper grain (`.paper-grain`), pulsing wax seal. Tap opens the example modal.
- **Example:** `components/example-modal.tsx`, full screen, demo data, sealed gate then card. Escape closes.
- **Editor steps:** Mensaje, Fotos, Música, Diseño, Listo. Progress bar and step labels. Sticky footer bar with Atrás, Siguiente, save, and on mobile a "Vista previa" button that opens a full-screen sheet. Desktop keeps the sticky side preview.
- **Privacy:** `components/privacy-banner.tsx`. Fixed bottom banner, dismissal in localStorage. Responsable and contact are placeholders until confirmed.
- **Motion:** `.reveal` staggered entrance, env-float, seal-pulse, glow-breathe. All disabled under `prefers-reduced-motion`.
