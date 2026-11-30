import { client } from "./api";

type EventName =
  | "page_view"
  | "editor_started"
  | "save_card"
  | "unlock_modal_opened"
  | "checkout_clicked"
  | "referral_link_copied"
  | "project_unlocked"
  | "card_viewed"
  | "envelope_opened"
  | "share_whatsapp"
  | "example_opened"
  | "editor_step"
  | "pricing_viewed";

/** Fire-and-forget funnel event. Never blocks or throws into the UI. */
export function track(name: EventName, meta?: Record<string, string>) {
  client.analytics.track({ name, meta }).catch(() => {});
}
