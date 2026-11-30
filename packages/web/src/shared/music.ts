export type MusicEmbed = {
  provider: "spotify" | "youtube";
  src: string;
  height: number;
};

/**
 * Turns a Spotify or YouTube link into an embeddable player URL. Returns null for anything else,
 * so the server and the client accept the same set of links.
 */
export function parseMusicUrl(raw: string | null | undefined): MusicEmbed | null {
  if (!raw || !raw.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");

  if (host === "open.spotify.com") {
    // Links copied from the app can carry a locale (/intl-es/) or come as embeds (/embed/), so look
    // for the first known segment instead of matching the path from the start.
    const segments = url.pathname.split("/").filter(Boolean);
    const index = segments.findIndex((s) => ["track", "album", "playlist", "episode"].includes(s.toLowerCase()));
    if (index === -1) return null;
    const kind = segments[index].toLowerCase();
    const id = (segments[index + 1] ?? "").match(/^[A-Za-z0-9]+/)?.[0];
    if (!id) return null;
    const compact = kind === "track" || kind === "episode";
    return {
      provider: "spotify",
      src: `https://open.spotify.com/embed/${kind}/${id}`,
      height: compact ? 152 : 352,
    };
  }

  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtu.be") {
    let id: string | null = null;
    if (host === "youtu.be") {
      id = url.pathname.slice(1).split("/")[0] ?? null;
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else {
      const m = url.pathname.match(/^\/(embed|shorts)\/([A-Za-z0-9_-]+)/);
      id = m?.[2] ?? null;
    }
    if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
    return { provider: "youtube", src: `https://www.youtube.com/embed/${id}`, height: 152 };
  }

  return null;
}
