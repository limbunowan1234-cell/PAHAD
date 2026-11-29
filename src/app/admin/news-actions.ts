"use server";

import { createHmac } from "node:crypto";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { guarded, log, now, str, type ActionState } from "@/lib/admin-helpers";
import { NEWS_CATEGORIES, NEWS_DISTRICTS, toFeedItem } from "@/lib/news";
import type { NewsTip, NewsTipStatus } from "@/lib/types";

// News submissions: reviewed by the Website Administrator (SYS) or the President ("news.review").

async function load(id: string) {
  const t = await db.get("news_tips", id);
  if (!t) throw new Error("This submission no longer exists.");
  return t;
}

/**
 * Optional instant hand-off: when KHABAR_WEBHOOK_URL is set, an approved story is POSTed there as JSON, signed with
 * NEWS_FEED_TOKEN (header X-PAHAD-Signature: sha256=<hex HMAC of the body>). Partners can also pull /api/news/feed.
 */
async function sendToKhabar(t: NewsTip): Promise<boolean> {
  const url = process.env.KHABAR_WEBHOOK_URL;
  const secret = process.env.NEWS_FEED_TOKEN;
  if (!url || !secret || !/^https:\/\//.test(url)) return false;
  const body = JSON.stringify({ event: "news.approved", item: toFeedItem(t) });
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-PAHAD-Signature": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` },
      body,
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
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
    if (status === "new") Object.assign(patch, { reviewed_by: "", reviewed_at: "", sent_at: "" });
    await db.update("news_tips", id, patch);
    let extra = "";
    if (status === "approved") {
      const updated = { ...t, ...patch } as NewsTip;
      if (await sendToKhabar(updated)) {
        await db.update("news_tips", id, { status: "sent", sent_at: now() });
        extra = " Sent to Khabar Darjeeling automatically.";
      } else {
        extra = " It is now in the Khabar Darjeeling feed; use “Copy for Khabar Darjeeling” to paste it there yourself.";
      }
    }
    await log(user, status === "new" ? "reopened" : status, "news submission", id, t.headline);
    updateTag("news");
    return { approved: "Approved.", sent: "Marked as sent to Khabar Darjeeling.", rejected: "Marked as not used.", new: "Moved back to New." }[status] + extra;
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
