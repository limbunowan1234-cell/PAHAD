"use server";

import { updateTag } from "next/cache";
import { db, newId } from "@/lib/db";
import { fileFrom, guarded, log, now, str, type ActionState } from "@/lib/admin-helpers";
import { safeUrl, toImageUrl } from "@/lib/drive";
import { cleanHref } from "@/lib/menu";
import {
  DEFAULT_DIRECTORATES, DIRECTORATES_SETTING, MAX_DIRECTORATES, parseDirectorates, sanitizeDirectorate, type Directorate,
  CATEGORIES_SETTING, DEFAULT_CATEGORIES, MAX_CATEGORIES, parseCategories, sanitizeCategory, type LandingCategory,
  ASSET_SETTING, EXPLORE_SETTING, FOOTER_SETTING, HERO, MAX_ASSET_HTML, parseAsset, parseFooterLines, parseSlides, parseVideoLink, sanitizeSlide, SLIDES_SETTING, type LandingSlide,
} from "@/lib/landing";
import type { PublicUser } from "@/lib/types";

// Home page content is managed by the President (Super Admin) only: "landing.manage".

async function put(user: PublicUser, id: string, value: string) {
  if (await db.get("settings", id)) await db.update("settings", id, { value, updated_by: user.name });
  else await db.insert("settings", { id, value, updated_by: user.name, created_at: now() });
  updateTag("settings");
}

const loadSlides = async () => parseSlides((await db.get("settings", SLIDES_SETTING))?.value) ?? [];
const saveSlides = (user: PublicUser, list: LandingSlide[]) => put(user, SLIDES_SETTING, JSON.stringify(list));

/** "2026-12-01T09:30" from a datetime-local field, read as India time. */
function istDate(fd: FormData, key: string) {
  const v = str(fd, key, 20);
  if (!v) return "";
  const d = new Date(`${v.length === 16 ? `${v}:00` : v}+05:30`);
  if (Number.isNaN(d.getTime())) throw new Error("Please check the publish and expiry dates.");
  return d.toISOString();
}

async function imageFrom(fd: FormData, file: string, link: string, keep: string) {
  const uploaded = await fileFrom(fd, file, "images");
  if (uploaded) return uploaded;
  const url = safeUrl(str(fd, link, 600));
  if (url) return toImageUrl(url, 2400);
  return fd.get(`${link}_clear`) === "on" ? "" : str(fd, keep, 600);
}

// ------------------------------------------------------------------ hero slides
export async function saveSlide(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSlides();
    const id = str(fd, "id", 60);
    const existing = id ? list.find((s) => s.id === id) : undefined;
    if (id && !existing) throw new Error("This slide no longer exists.");
    if (!existing && list.length >= HERO.maxSlides) throw new Error(`The Hero can have at most ${HERO.maxSlides} slides, including drafts and scheduled ones. Delete one first.`);

    const media = str(fd, "media", 10) === "video" ? "video" : "image";
    const videoInput = str(fd, "video", 600);
    const video = videoInput ? parseVideoLink(videoInput) : null;
    if (videoInput && !video) throw new Error("Paste a YouTube link, a Google Drive video link, or a direct .mp4 link.");
    if (media === "video" && !video) throw new Error("Paste the video link for a video background.");
    if (video) video.loop = fd.get("video_loop") === "on";

    const image = await imageFrom(fd, "image_file", "image_link", "image");
    const fallback = await imageFrom(fd, "fallback_file", "fallback_link", "fallback");
    if (media === "image" && !image) throw new Error("Upload a background photo or paste its link.");
    const publish_at = istDate(fd, "publish_at");
    const expire_at = istDate(fd, "expire_at");
    if (publish_at && expire_at && expire_at <= publish_at) throw new Error("The expiry time must be after the publish time.");

    const slide = sanitizeSlide({
      id: existing?.id ?? newId(),
      label: str(fd, "label", 60),
      title: str(fd, "title", 140),
      desc: str(fd, "desc", 400),
      button: { text: str(fd, "button_text", 40), href: str(fd, "button_href", 300) },
      media, video, image, fallback,
      image_mobile: await imageFrom(fd, "mobile_file", "mobile_link", "image_mobile"),
      fit: str(fd, "fit", 10), focus: str(fd, "focus", 10), text_pos: str(fd, "text_pos", 10),
      overlay: Number(str(fd, "overlay", 3)),
      status: str(fd, "status", 12),
      enabled: fd.get("enabled") !== "off",
      publish_at, expire_at,
    });
    if (!slide) throw new Error("Please give the slide a title.");
    if (str(fd, "button_href", 300) && !slide.button.href) throw new Error("The button link must be a page on this site (e.g. /about) or an https address.");
    if (slide.button.text && !slide.button.href) throw new Error("Add a link for the button, or leave the button text empty.");

    await saveSlides(user, existing ? list.map((s) => (s.id === slide.id ? slide : s)) : [...list, slide]);
    await log(user, existing ? "updated" : "added", "home slide", slide.id, `${slide.title} (${slide.status})`);
    return existing ? "Slide saved." : `Slide added (${list.length + 1} of ${HERO.maxSlides}).`;
  });
}

export async function deleteSlide(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSlides();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("This slide no longer exists.");
    await saveSlides(user, list.filter((x) => x.id !== id));
    await log(user, "deleted", "home slide", id, s.title);
    return "Slide deleted.";
  });
}

export async function toggleSlide(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSlides();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("This slide no longer exists.");
    await saveSlides(user, list.map((x) => (x.id === id ? { ...x, enabled: !x.enabled } : x)));
    await log(user, s.enabled ? "hid" : "showed", "home slide", id, s.title);
    return s.enabled ? "Slide hidden." : "Slide shown.";
  });
}

export async function publishSlide(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSlides();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("This slide no longer exists.");
    const status = s.status === "draft" ? "published" : "draft";
    await saveSlides(user, list.map((x) => (x.id === id ? { ...x, status } : x)));
    await log(user, status === "published" ? "published" : "unpublished", "home slide", id, s.title);
    return status === "published" ? "Slide published." : "Slide moved back to drafts.";
  });
}

export async function moveSlide(id: string, dir: -1 | 1): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSlides();
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return "Already in place.";
    [list[i], list[j]] = [list[j], list[i]];
    await saveSlides(user, list);
    return "Order saved.";
  });
}

// ------------------------------------------------------------------ section wording and footer
export async function saveExploreAndFooter(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    await put(user, EXPLORE_SETTING, JSON.stringify({ kicker: str(fd, "kicker", 80), title: str(fd, "title", 100) }));
    const lines = String(fd.get("footer") ?? "").slice(0, 3000);
    const links = parseFooterLines(lines);
    if (lines.trim() && !links.length) throw new Error('Write one footer link per line, like "About | /about".');
    await put(user, FOOTER_SETTING, JSON.stringify(links));
    await log(user, "updated", "home page", "", "Explore heading and footer links");
    return "Saved.";
  });
}

// ------------------------------------------------------------------ header asset (replaces the prayer flags)
export async function saveHeaderAsset(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const mode = str(fd, "mode", 10);
    const html = String(fd.get("html") ?? "");
    if (html.length > MAX_ASSET_HTML) throw new Error(`The HTML is too long (at most ${MAX_ASSET_HTML.toLocaleString()} characters).`);
    const image = await imageFrom(fd, "image_file", "image_link", "image");
    if (str(fd, "href", 300) && !cleanHref(str(fd, "href", 300))) throw new Error("The link must be a page on this site (e.g. /about) or an https address.");
    const asset = parseAsset(JSON.stringify({ mode, image, html, alt: str(fd, "alt", 120), href: str(fd, "href", 300), height: str(fd, "height", 3) }));
    if (mode === "image" && asset.mode === "none") throw new Error("Upload an image or paste its link, or choose “Nothing”.");
    if (mode === "html" && asset.mode === "none") throw new Error("Paste the HTML, or choose “Nothing”.");
    await put(user, ASSET_SETTING, JSON.stringify(asset));
    await log(user, "updated", "home page", "", `Header asset: ${asset.mode}`);
    return asset.mode === "none" ? "Header asset removed." : "Header asset saved.";
  });
}

// ------------------------------------------------------------------ landing categories (cards under the Hero)
const loadCategories = async () => parseCategories((await db.get("settings", CATEGORIES_SETTING))?.value);
const saveCategories = (user: PublicUser, list: LandingCategory[]) => put(user, CATEGORIES_SETTING, JSON.stringify(list));

export async function saveCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadCategories();
    const id = str(fd, "id", 60);
    const existing = id ? list.find((c) => c.id === id) : undefined;
    if (id && !existing) throw new Error("This category no longer exists.");
    if (!existing && list.length >= MAX_CATEGORIES) throw new Error(`At most ${MAX_CATEGORIES} categories. Remove one first.`);
    const cat = sanitizeCategory({
      id: existing?.id ?? newId(),
      title: str(fd, "title", 60), label: str(fd, "label", 60), summary: str(fd, "summary", 200),
      href: str(fd, "href", 300), action: str(fd, "action", 30),
      image: await imageFrom(fd, "image_file", "image_link", "image"),
      hidden: fd.get("hidden") === "on",
    });
    if (!cat) throw new Error("Give the category a title and a link (a page on this site such as /events, or an https address).");
    await saveCategories(user, existing ? list.map((c) => (c.id === cat.id ? cat : c)) : [...list, cat]);
    await log(user, existing ? "updated" : "added", "home category", cat.id, cat.title);
    return existing ? `${cat.title} saved.` : `${cat.title} added.`;
  });
}

export async function deleteCategory(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadCategories();
    const c = list.find((x) => x.id === id);
    if (!c) throw new Error("This category no longer exists.");
    await saveCategories(user, list.filter((x) => x.id !== id));
    await log(user, "deleted", "home category", id, c.title);
    return `${c.title} removed.`;
  });
}

export async function toggleCategory(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadCategories();
    const c = list.find((x) => x.id === id);
    if (!c) throw new Error("This category no longer exists.");
    await saveCategories(user, list.map((x) => (x.id === id ? { ...x, hidden: !x.hidden } : x)));
    return c.hidden ? `${c.title} shown.` : `${c.title} hidden.`;
  });
}

export async function moveCategory(id: string, dir: -1 | 1): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadCategories();
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return "Already in place.";
    [list[i], list[j]] = [list[j], list[i]];
    await saveCategories(user, list);
    return "Order saved.";
  });
}

export async function resetCategories(): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    await saveCategories(user, DEFAULT_CATEGORIES);
    await log(user, "reset", "home categories", "", "Back to the built-in categories");
    return "Categories reset to the built-in list.";
  });
}

// ------------------------------------------------------------------ directorates book (About PAHAD page)
const loadSpaces = async () => parseDirectorates((await db.get("settings", DIRECTORATES_SETTING))?.value);
const saveSpaces = (user: PublicUser, list: Directorate[]) => put(user, DIRECTORATES_SETTING, JSON.stringify(list));

export async function saveSpace(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSpaces();
    const id = str(fd, "id", 60);
    const existing = id ? list.find((s) => s.id === id) : undefined;
    if (id && !existing) throw new Error("This directorate no longer exists.");
    if (!existing && list.length >= MAX_DIRECTORATES) throw new Error(`At most ${MAX_DIRECTORATES} directorates. Remove one first.`);
    const d = sanitizeDirectorate({
      id: existing?.id ?? newId(),
      code: str(fd, "code", 4), name: str(fd, "name", 24), fullName: str(fd, "fullName", 120), area: str(fd, "area", 60),
      summary: str(fd, "summary", 300), focus: String(fd.get("focus") ?? "").split(/\r?\n/), style: str(fd, "style", 10),
      href: str(fd, "href", 300), action: str(fd, "action", 30), hidden: fd.get("hidden") === "on",
    });
    if (!d) throw new Error("Give the directorate a name and a link (a page on this site such as /tatwa, or an https address).");
    await saveSpaces(user, existing ? list.map((s) => (s.id === d.id ? d : s)) : [...list, d]);
    await log(user, existing ? "updated" : "added", "home directorate", d.id, d.name);
    return existing ? `${d.name} saved.` : `${d.name} added.`;
  });
}

export async function deleteSpace(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSpaces();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("This directorate no longer exists.");
    await saveSpaces(user, list.filter((x) => x.id !== id));
    await log(user, "deleted", "home directorate", id, s.name);
    return `${s.name} removed.`;
  });
}

export async function toggleSpace(id: string): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSpaces();
    const s = list.find((x) => x.id === id);
    if (!s) throw new Error("This directorate no longer exists.");
    await saveSpaces(user, list.map((x) => (x.id === id ? { ...x, hidden: !x.hidden } : x)));
    return s.hidden ? `${s.name} shown.` : `${s.name} hidden.`;
  });
}

export async function moveSpace(id: string, dir: -1 | 1): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    const list = await loadSpaces();
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return "Already in place.";
    [list[i], list[j]] = [list[j], list[i]];
    await saveSpaces(user, list);
    return "Order saved.";
  });
}

export async function resetSpaces(): Promise<ActionState> {
  return guarded("landing.manage", async (user) => {
    await saveSpaces(user, DEFAULT_DIRECTORATES);
    await log(user, "reset", "home directorates", "", "Back to the six built-in directorates");
    return "Directorates reset to the built-in six.";
  });
}

