import { isTemplateId } from "../../shared/templates";
import { isBlockId } from "../../shared/blocks";
import { isFontId, isLayoutId, isOrnamentId, parseCoupons } from "../../shared/card-options";
import { MAX_PHOTOS } from "../../shared/templates";
import { EMPTY_DRAFT, type CardDraft } from "./draft";

/** The card a visitor starts without an account. Kept in the browser until it is saved. */
const PENDING_KEY = "cd_pending_draft";

export function savePendingDraft(draft: CardDraft) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(draft));
  } catch {
    // Photos can fill the local storage quota. The card still lives in memory.
  }
}

export function clearPendingDraft() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Reads the unfinished guest card, defensively: unknown fields fall back to defaults. */
export function readPendingDraft(): CardDraft | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<CardDraft> | null;
    if (!d || typeof d !== "object") return null;
    return {
      ...EMPTY_DRAFT,
      blocks: Array.isArray(d.blocks) ? d.blocks.filter((b) => isBlockId(b)) : [],
      senderName: typeof d.senderName === "string" ? d.senderName.slice(0, 40) : "",
      recipientName: typeof d.recipientName === "string" ? d.recipientName.slice(0, 40) : "",
      specialDate: typeof d.specialDate === "string" ? d.specialDate.slice(0, 20) : "",
      message: typeof d.message === "string" ? d.message.slice(0, 1000) : "",
      template: isTemplateId(d.template ?? "") ? d.template! : EMPTY_DRAFT.template,
      musicUrl: typeof d.musicUrl === "string" ? d.musicUrl.slice(0, 300) : "",
      sealed: d.sealed !== false,
      countdown: d.countdown !== false,
      hearts: d.hearts !== false,
      ambientSound: d.ambientSound === true,
      smoothMotion: d.smoothMotion !== false,
      readAll: d.readAll === true,
      photos: Array.isArray(d.photos)
        ? d.photos.filter((p): p is string => typeof p === "string").slice(0, MAX_PHOTOS)
        : [],
      photoLayout: isLayoutId(d.photoLayout ?? "") ? d.photoLayout! : EMPTY_DRAFT.photoLayout,
      fontStyle: isFontId(d.fontStyle ?? "") ? d.fontStyle! : EMPTY_DRAFT.fontStyle,
      accent: typeof d.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(d.accent) ? d.accent : "",
      ornament: isOrnamentId(d.ornament ?? "") ? d.ornament! : EMPTY_DRAFT.ornament,
      togetherSince: typeof d.togetherSince === "string" ? d.togetherSince.slice(0, 20) : "",
      coupons: Array.isArray(d.coupons) ? parseCoupons(JSON.stringify(d.coupons)) : [],
    };
  } catch {
    return null;
  }
}

/** True when the visitor has written nothing worth restoring. */
export function isEmptyDraft(d: CardDraft): boolean {
  return (
    d.blocks.length === 0 &&
    !d.recipientName.trim() &&
    !d.senderName.trim() &&
    !d.message.trim() &&
    d.photos.length === 0 &&
    d.coupons.length === 0
  );
}
