# Carta Digital v2 — task.md

Decisions (assumed; form answers not in history — confirm later):
- Photos: layout per card (grid, polaroid, hero, stack) + reorder photos. Photo order = slot order.
- Music: vinyl disc bottom-right, tap to expand embed (Spotify/YouTube).
- Styles: noche, crema, rojo, rosa (playful pink, own art, not a copy of the reference).
- New fields: togetherSince, coupons (JSON), photoLayout, fontStyle, accent, viewCount.
- Sales: WhatsApp share prefilled, QR, copy link, view count, launch price copy.

Steps:
1. [ ] schema + shared/card-options.ts + templates (rosa)
2. [ ] projects.ts API (input, validation, getPublic, recordView)
3. [ ] card-view.tsx rewrite
4. [ ] sealed-gate.tsx envelope v2
5. [ ] music-player.tsx (vinyl corner)
6. [ ] card-editor.tsx rewrite (sections, live preview, share)
7. [ ] index.tsx landing + preview wiring
8. [ ] card.tsx wiring
9. [ ] styles.css
10. [ ] lint, typecheck, build, 401 checks, browser screenshots
11. [ ] design.md update, deliver


## Round 3 (UX overhaul), status
- [x] Hero envelope component
- [x] Example modal (ver ejemplo antes de pagar)
- [x] Precios section (Gratis vs Desbloqueada)
- [x] Editor in 5 steps with progress bar, sticky footer, mobile preview sheet
- [x] Privacy banner + aviso (placeholders for responsable/contacto)
- [x] Analytics events added to server allowlist and client union
- [x] Lint, typecheck, build pass; browser check of landing, example, privacy, pricing (no console errors)
- [ ] Editor UI in browser (needs Google sign-in; not testable in sandbox)
- [ ] Confirm responsable legal and contacto for the privacy notice
