import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { toFeedItem } from "@/lib/news";

/**
 * Approved news submissions for Khabar Darjeeling and other partners (pahad.org/submit-news → Admin → News Submissions).
 *
 *   GET  /api/news/feed            approved stories not yet sent (add ?status=all for sent ones too, ?since=<ISO date>)
 *   POST /api/news/feed  {"id": "…"}  confirms a story was received; it is marked "Sent to Khabar Darjeeling"
 *
 * Both need "Authorization: Bearer <NEWS_FEED_TOKEN>". Contact details are never included; the sender's name only
 * when they agreed to be credited. Without NEWS_FEED_TOKEN set, the feed is off.
 */
function authorised(request: Request) {
  const secret = process.env.NEWS_FEED_TOKEN;
  if (!secret) return new Response("The news feed is not set up (NEWS_FEED_TOKEN).", { status: 503 });
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return new Response("Unauthorized", { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = authorised(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const all = url.searchParams.get("status") === "all";
  const since = Date.parse(url.searchParams.get("since") ?? "");
  const items = (await db.all("news_tips"))
    .filter((t) => (all ? t.status === "approved" || t.status === "sent" : t.status === "approved"))
    .filter((t) => Number.isNaN(since) || Date.parse(t.reviewed_at || t.created_at) >= since)
    .sort((a, b) => (b.reviewed_at || b.created_at).localeCompare(a.reviewed_at || a.created_at))
    .map(toFeedItem);
  return Response.json({ source: "PAHAD (pahad.org)", count: items.length, items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const denied = authorised(request);
  if (denied) return denied;
  let id = "";
  try {
    id = String(((await request.json()) as { id?: unknown }).id ?? "").slice(0, 60);
  } catch {
    return new Response("Send JSON: {\"id\": \"…\"}", { status: 400 });
  }
  const t = id ? await db.get("news_tips", id) : null;
  if (!t || (t.status !== "approved" && t.status !== "sent")) return new Response("Not found", { status: 404 });
  if (t.status === "approved") await db.update("news_tips", id, { status: "sent", sent_at: new Date().toISOString() });
  return Response.json({ ok: true, id, status: "sent" });
}
