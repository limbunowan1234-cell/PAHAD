"use server";

import { updateTag } from "next/cache";
import { db, newId } from "@/lib/db";
import { notify } from "@/lib/admin-helpers";
import { safeUrl, toImageUrl } from "@/lib/drive";
import { MAX_NEWS_PHOTOS, NEWS_CATEGORIES, NEWS_DISTRICTS } from "@/lib/news";
import { can } from "@/lib/permissions";
import { MAX_UPLOAD_BYTES, storeUpload } from "@/lib/storage";
import type { FormState } from "./public";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const field = (fd: FormData, name: string, max = 200) => String(fd.get(name) ?? "").trim().slice(0, max);
const oneOf = (v: string, list: readonly string[]) => (list.includes(v) ? v : "");

/** A news story from the public (pahad.org/submit-news). It waits for the Website Administrator's review. */
export async function submitNews(_prev: FormState, fd: FormData): Promise<FormState> {
  if (field(fd, "website")) return { ok: true, message: "Thank you." }; // honeypot
  const headline = field(fd, "headline", 160);
  const story = field(fd, "story", 8000);
  const place = field(fd, "place", 120);
  const name = field(fd, "name", 120);
  const email = field(fd, "email", 160);
  const phone = field(fd, "phone", 30);
  const happened = field(fd, "happened_on", 10);
  const errors: Record<string, string> = {};
  if (headline.length < 8) errors.headline = "Please write a short headline (at least 8 characters).";
  if (story.length < 60) errors.story = "Please tell us a little more: what happened, where, when and who was involved (at least 60 characters).";
  if (place.length < 2) errors.place = "Where did this happen?";
  if (name.length < 2) errors.name = "Please enter your name.";
  if (!EMAIL.test(email) && phone.replace(/\D/g, "").length < 8) errors.email = "Please give an email or phone number so we can check the story with you.";
  if (email && !EMAIL.test(email)) errors.email = "Please enter a valid email address.";
  if (happened && !/^\d{4}-\d{2}-\d{2}$/.test(happened)) errors.happened_on = "Please choose a valid date.";
  if (fd.get("consent") !== "on") errors.consent = "Please agree to how PAHAD may use and share your news.";
  if (fd.get("truthful") !== "on") errors.truthful = "Please confirm the story is true to your knowledge and you may share the photos.";

  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_NEWS_PHOTOS) errors.photos = `Please attach at most ${MAX_NEWS_PHOTOS} photos.`;
  else if (files.some((f) => !/^image\/(jpeg|png|webp)$/.test(f.type))) errors.photos = "Photos must be JPG, PNG or WebP.";
  else if (files.reduce((n, f) => n + f.size, 0) > MAX_UPLOAD_BYTES) errors.photos = "Photos together must be 4 MB or smaller. Add bigger photos as a Google Drive link instead.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };

  let photos: string[];
  try {
    photos = [...(await Promise.all(files.map((f) => storeUpload(f, "images"))))];
  } catch {
    return { ok: false, message: "Your photos couldn't be uploaded. Please try smaller photos, or share them as a Google Drive link.", errors: { photos: "Upload failed." } };
  }
  const link = safeUrl(field(fd, "photo_link", 600));
  if (link && photos.length < MAX_NEWS_PHOTOS) photos.push(toImageUrl(link, 1600));
  const video = safeUrl(field(fd, "video", 600));

  const now = new Date().toISOString();
  const row = {
    id: newId(), headline, story, place,
    district: oneOf(field(fd, "district", 40), NEWS_DISTRICTS),
    happened_on: happened,
    category: oneOf(field(fd, "category", 40), NEWS_CATEGORIES) || "Local news",
    photos: JSON.stringify(photos), video,
    name, phone, email,
    credit: fd.get("credit") === "on",
    status: "new" as const, review_note: "", reviewed_by: "", reviewed_at: "", sent_at: "", khabar_url: "",
    created_at: now, updated_at: now,
  };
  await db.insert("news_tips", row);

  // Let the reviewers know (Website Administrator and the President).
  for (const u of (await db.all("users")).filter((u) => u.active && can(u.role, "news.review"))) {
    await notify(u.id, `New news submission: “${headline}” (${place}).`, "/admin/news");
  }
  updateTag("news");
  return { ok: true, message: "Thank you! Your news has reached PAHAD. We may contact you to check the details before it is shared with Khabar Darjeeling and our media partners." };
}
