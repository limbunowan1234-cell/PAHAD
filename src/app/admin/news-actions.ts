"use server";

import { createHmac } from "node:crypto";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { guarded, log, now, str, type ActionState } from "@/lib/admin-helpers";
import { autoPostingOn, khabarWebhookUrl, NEWS_CATEGORIES, NEWS_DISTRICTS, toFeedItem } from "@/lib/news";
import type { NewsTip, NewsTipStatus } from "@/lib/types";

// News submissions: reviewed by the Website Administrator (SYS) or the President ("news.review").

async function load(id: string) {
  const t = await db.get("news_tips", id);
  if (!t) throw new Error("This submission no longer exists.");
  return t;
}

/**
 * Automatic posting: an approved story is POSTed to Khabar Darjeeling's worker (khabarWebhookUrl()), signed with
 * NEWS_FEED_TOKEN (header X-PAHAD-Signature: sha256=<hex HMAC of the body>). The worker publishes it and answers with
 * the article's address. Returns that address, or an error message.
 */
async function postToKhabar(t: NewsTip): Promise<{ url: string } | { error: string }> {
  const secret = process.env.NEWS_FEED_TOKEN;
  if (!secret) return { error: "Automatic posting is off (NEWS_FEED_TOKEN is not set)." };
  const url = khabarWebhookUrl();
  // https only (plain http just for a local test worker).
  if (!/^https:\/\//.test(url) && !/^http:\/\/localhost[:/]/.test(url)) return { error: "KHABAR_WEBHOOK_URL must start with https://." };
  const body = JSON.stringify({ event: "news.approved", item: toFeedItem(t) });
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PAHAD-Signature": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` },
      body,
      signal: AbortSignal.timeout(25_000),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
    if (!res.ok || !data.ok) return { error: data.error || `Khabar Darjeeling answered ${res.status}.` };
    return { url: typeof data.url === "string" && /^https:\/\/(www\.)?khabardarjeeling\.in\//.test(data.url) ? data.url : "" };
  } catch {
    return { error: "Khabar Darjeeling could not be reached." };
  }
}

/** Posts the story and records the result. Returns a message for the reviewer. */
async function post(t: NewsTip): Promise<string> {
  const r = await postToKhabar(t);
  if ("error" in r) return ` Not posted to Khabar Darjeeling yet: ${r.error} Use “Send to Khabar Darjeeling now” to try again, or “Copy for Khabar Darjeeling”.`;
  await db.update("news_tips", t.id, { status: "sent", sent_at: now(), khabar_url: r.url, updated_at: now() });
  return " Posted on Khabar Darjeeling automatically.";
}

export async function saveNewsTip(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("news.review", async (user) => {
    const t = await load(str(fd, "id", 60));
    const headline = str(fd, "headline", 160);
    const story = str(fd, "story", 8000);
    if (headline.length < 8) throw new Error("The headline is too short.");
    if (story.length < 30) throw new Error("The story is too short.");
    const district = str(fd, "district", 40);
    const category = str(fd, "category", 40);
    await db.update("news_tips", t.id, {
      headline, story,
      place: str(fd, "place", 120),
      district: (NEWS_DISTRICTS as readonly string[]).includes(district) ? district : "",
      category: (NEWS_CATEGORIES as readonly string[]).includes(category) ? category : t.category,
      review_note: str(fd, "review_note", 600),
      updated_at: now(),
    });
    await log(user, "edited", "news submission", t.id, headline, { before: { headline: t.headline }, after: { headline } });
    updateTag("news");
    return "Saved.";
  });
}

export async function setNewsStatus(id: string, status: NewsTipStatus): Promise<ActionState> {
  return guarded("news.review", async (user) => {
    const t = await load(id);
    const at = now();
    const patch: Partial<NewsTip> = { status, updated_at: at };
    if (status === "approved" || status === "rejected") Object.assign(patch, { reviewed_by: user.name, reviewed_at: at });
    if (status === "sent") patch.sent_at = at;
    if (status === "new") Object.assign(patch, { reviewed_by: "", reviewed_at: "", sent_at: "", khabar_url: "" });
    await db.update("news_tips", id, patch);
    const extra = status === "approved" && autoPostingOn() ? await post({ ...t, ...patch } as NewsTip) : "";
    await log(user, status === "new" ? "reopened" : status, "news submission", id, t.headline);
    updateTag("news");
    return { approved: "Approved.", sent: "Marked as sent to Khabar Darjeeling.", rejected: "Marked as not used.", new: "Moved back to New." }[status] + extra;
  });
}

/** Retry: post an approved story to Khabar Darjeeling now. */
export async function sendNewsToKhabar(id: string): Promise<ActionState> {
  return guarded("news.review", async (user) => {
    const t = await load(id);
    if (t.status !== "approved") throw new Error("Approve the story first.");
    const r = await postToKhabar(t);
    if ("error" in r) throw new Error(`Not posted: ${r.error}`);
    await db.update("news_tips", id, { status: "sent", sent_at: now(), khabar_url: r.url, updated_at: now() });
    await log(user, "posted to Khabar Darjeeling", "news submission", id, t.headline);
    updateTag("news");
    return "Posted on Khabar Darjeeling.";
  });
}

export async function deleteNewsTip(id: string): Promise<ActionState> {
  return guarded("news.review", async (user) => {
    const t = await load(id);
    await db.remove("news_tips", id);
    await log(user, "deleted", "news submission", id, t.headline);
    updateTag("news");
    return "Deleted.";
  });
}
