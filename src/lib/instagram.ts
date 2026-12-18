// Fetches the client's latest Instagram Reels on the server using the official
// Instagram API (Instagram Login). The token never reaches the browser.
//
// Two sources, checked in order (set either one in Vercel env vars):
//   BEHOLD_FEED_URL         JSON feed URL from behold.so (client connects Instagram there)
//   INSTAGRAM_ACCESS_TOKEN  long-lived token, Business/Creator account
// Optional env var: INSTAGRAM_REELS_LIMIT (default 20)
//
// If the token is missing or the API fails, callers get `null` and should fall
// back to a static list so the build never breaks.

export interface InstagramReel {
  id: string;
  permalink: string;
  shortcode: string;
  caption: string;
  thumbnail: string | null;
  videoUrl: string | null;
  timestamp: string;
}

interface MediaItem {
  id: string;
  media_type?: string;
  media_product_type?: string;
  permalink?: string;
  thumbnail_url?: string;
  caption?: string;
  timestamp?: string;
}

const API = "https://graph.instagram.com";

function env(name: string): string | undefined {
  // Read at runtime only, so the token is never baked into the bundle.
  return process.env[name];
}

// Long-lived tokens expire after 60 days unless refreshed. Refreshing on every
// page regeneration keeps the token alive (token must be >24h old).
async function refreshToken(token: string): Promise<void> {
  try {
    await fetch(
      `${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`
    );
  } catch {
    // Best effort only.
  }
}

function shortcodeOf(permalink: string | undefined): string | undefined {
  return permalink?.match(/\/(?:reel|reels|p)\/([^/?#]+)/)?.[1];
}

interface BeholdPost {
  id: string;
  permalink?: string;
  mediaType?: string;
  isReel?: boolean;
  thumbnailUrl?: string;
  mediaUrl?: string | null;
  caption?: string;
  timestamp?: string;
}

async function getBeholdReels(feedUrl: string): Promise<InstagramReel[] | null> {
  try {
    const res = await fetch(feedUrl);
    if (!res.ok) {
      console.warn(`[instagram] Behold feed error ${res.status}`);
      return null;
    }
    const json = (await res.json()) as { posts?: BeholdPost[] };
    const reels: InstagramReel[] = [];
    for (const post of json.posts ?? []) {
      if (post.mediaType !== "VIDEO" || post.isReel === false) continue;
      const shortcode = shortcodeOf(post.permalink);
      if (!shortcode) continue;
      reels.push({
        id: post.id,
        permalink: `https://www.instagram.com/reel/${shortcode}/`,
        shortcode,
        caption: post.caption ?? "",
        thumbnail: post.thumbnailUrl ?? null,
        videoUrl: post.mediaUrl ?? null,
        timestamp: post.timestamp ?? "",
      });
    }
    console.log(`[instagram] Loaded ${reels.length} reels from Behold.`);
    return reels.length ? reels : null;
  } catch (err) {
    console.warn("[instagram] Failed to fetch Behold feed:", err);
    return null;
  }
}

export async function getInstagramReels(): Promise<InstagramReel[] | null> {
  // The client's Behold feed (public URL, not a secret). Override with BEHOLD_FEED_URL.
  const beholdUrl = env("BEHOLD_FEED_URL") ?? "https://feeds.behold.so/na5PwJdGQYcHF49YRD4M";
  if (beholdUrl) return getBeholdReels(beholdUrl);

  const token = env("INSTAGRAM_ACCESS_TOKEN");
  if (!token) {
    console.warn("[instagram] No BEHOLD_FEED_URL or INSTAGRAM_ACCESS_TOKEN set, using static reels list.");
    return null;
  }

  const limit = Number(env("INSTAGRAM_REELS_LIMIT")) || 20;
  const fields = "id,media_type,media_product_type,permalink,thumbnail_url,caption,timestamp";
  let url: string | null =
    `${API}/me/media?fields=${fields}&limit=50&access_token=${encodeURIComponent(token)}`;

  const reels: InstagramReel[] = [];

  try {
    // Page through recent posts until we have enough reels (max 5 pages).
    for (let page = 0; url && page < 5 && reels.length < limit; page++) {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`[instagram] API error ${res.status}: ${await res.text()}`);
        return null;
      }
      const json = (await res.json()) as { data?: MediaItem[]; paging?: { next?: string } };

      for (const item of json.data ?? []) {
        if (item.media_product_type !== "REELS" || !item.permalink) continue;
        const shortcode = shortcodeOf(item.permalink);
        if (!shortcode) continue;
        reels.push({
          id: item.id,
          permalink: `https://www.instagram.com/reel/${shortcode}/`,
          shortcode,
          caption: item.caption ?? "",
          thumbnail: item.thumbnail_url ?? null,
          videoUrl: null,
          timestamp: item.timestamp ?? "",
        });
        if (reels.length >= limit) break;
      }

      url = json.paging?.next ?? null;
    }
  } catch (err) {
    console.warn("[instagram] Failed to fetch reels:", err);
    return null;
  }

  await refreshToken(token);

  console.log(`[instagram] Loaded ${reels.length} reels from Instagram.`);
  return reels.length ? reels : null;
}
