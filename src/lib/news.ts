// News submissions (pahad.org/submit-news): sent by the public, reviewed by the Website Administrator (SYS),
// and passed to Khabar Darjeeling and other media partners once approved.
import { site } from "./site";
import type { NewsTip, NewsTipStatus } from "./types";

/** Partners need full addresses: uploads stored on this site ("/uploads/…") get the site address in front. */
const absolute = (u: string) => (u.startsWith("/") ? new URL(u, site.url).toString() : u);

export const NEWS_CATEGORIES = ["Local news", "Community", "Environment", "Culture & heritage", "Education", "Health", "Roads & infrastructure", "Sports", "Events", "Other"] as const;
export const NEWS_DISTRICTS = ["Darjeeling", "Kalimpong", "Kurseong", "Mirik", "Siliguri", "Terai", "Dooars", "Sikkim", "Other"] as const;
export const NEWS_STATUS: Record<NewsTipStatus, string> = { new: "New", approved: "Approved for Khabar Darjeeling", sent: "Sent to Khabar Darjeeling", rejected: "Not used" };
export const MAX_NEWS_PHOTOS = 3;

/** Where approved stories are posted automatically (Khabar Darjeeling's worker). Override with KHABAR_WEBHOOK_URL. */
export const DEFAULT_KHABAR_WEBHOOK = "https://khabar-worker.limbunowan1234.workers.dev/partner-news/pahad";
export const khabarWebhookUrl = () => process.env.KHABAR_WEBHOOK_URL || DEFAULT_KHABAR_WEBHOOK;
/** Automatic posting is on when the shared secret is set (same value as PAHAD_WEBHOOK_SECRET on the Khabar worker). */
export const autoPostingOn = () => Boolean(process.env.NEWS_FEED_TOKEN);

/** Shown on the form and stored with every submission's consent. */
export const NEWS_DISCLAIMER =
  "By sending this, you agree that PAHAD may check, edit and publish your news, and share it with our news partner Khabar Darjeeling and other media outlets and partners, on the web, social media and in print, with or without credit to you. We may contact you to verify it. Sending news does not guarantee it will be published.";

export const newsPhotos = (t: Pick<NewsTip, "photos">): string[] => {
  try {
    const v = JSON.parse(t.photos || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** What partners receive: the story only. Contact details never leave PAHAD; the name only with the sender's consent. */
export function toFeedItem(t: NewsTip) {
  return {
    id: t.id,
    headline: t.headline,
    story: t.story,
    place: t.place,
    district: t.district,
    happenedOn: t.happened_on || null,
    category: t.category,
    photos: newsPhotos(t).map(absolute),
    video: t.video ? absolute(t.video) : null,
    credit: t.credit && t.name ? t.name : null,
    source: "PAHAD (pahad.org)",
    status: t.status,
    approvedAt: t.reviewed_at || null,
    submittedAt: t.created_at,
  };
}

/** Plain text ready to paste into the Khabar Darjeeling editor. */
export function toPlainText(t: NewsTip) {
  const item = toFeedItem(t);
  return [
    item.headline,
    [item.place, item.district, item.happenedOn].filter(Boolean).join(" · "),
    "",
    item.story,
    "",
    item.credit ? `Reported by ${item.credit} via PAHAD` : "Via PAHAD (pahad.org)",
    ...item.photos.map((p, i) => `Photo ${i + 1}: ${p}`),
    item.video ? `Video: ${item.video}` : "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n").trim();
}
