// Home page (landing) content managed by the President from Admin → Home Page:
// the Hero carousel slides, the "Choose a space to explore" cards and the footer links.
// Everything is stored as JSON in the settings table and checked by the sanitizers below.

import { driveFileId } from "./drive";
import { cleanHref } from "./menu";
import { parseYouTubeId } from "./youtube";

export const SLIDES_SETTING = "landing:slides";
export const DIRECTORATES_SETTING = "landing:directorates";
export const EXPLORE_SETTING = "landing:explore";
export const FOOTER_SETTING = "landing:footer";

/** The Hero carousel: horizontal, a new slide every 4 seconds, no arrows or dots, at most 5 slides (drafts and scheduled ones count). */
export const HERO = { maxSlides: 5, intervalMs: 4000 } as const;

/** Hero labels follow the website's categories. */
export const SLIDE_LABELS = ["Organisation", "Media", "FRAME", "TATWA", "Events", "Articles & Poetry", "PAHAD+", "News", "Announcement"] as const;

export type SlideMedia = "image" | "video";
export type VideoSource = "youtube" | "drive" | "file";
export type ImageFit = "cover" | "contain";
export type FocusPos = "center" | "top" | "bottom" | "left" | "right";
export type TextPos = "left" | "center" | "right";
export type SlideStatus = "draft" | "published";

export type LandingSlide = {
  id: string;
  label: string;
  title: string;
  desc: string;
  button: { text: string; href: string };
  media: SlideMedia;
  image: string; // desktop image (upload or link)
  image_mobile: string; // optional phone image
  fit: ImageFit;
  focus: FocusPos;
  video: { source: VideoSource; id: string; loop: boolean } | null; // always plays muted
  fallback: string; // shown while a video loads, or if it fails
  overlay: number; // 0–90 (% darkness over the background)
  text_pos: TextPos;
  status: SlideStatus;
  enabled: boolean; // hide / unhide
  publish_at: string; // ISO, "" = straight away
  expire_at: string; // ISO, "" = never
};

const text = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
/** Images: an uploaded file, a site path or an https link. */
export const cleanImage = (v: unknown) => {
  const s = String(v ?? "").trim().slice(0, 600);
  return /^\/(?!\/)[\w\-./%]*$/.test(s) || /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
};
const cleanDate = (v: unknown) => {
  const s = String(v ?? "").trim();
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : "";
};

/** A YouTube link, a Google Drive video link or a direct .mp4/.webm link → a video source. */
export function parseVideoLink(input: string): LandingSlide["video"] {
  const raw = input.trim();
  if (!raw) return null;
  const yt = parseYouTubeId(raw);
  if (yt) return { source: "youtube", id: yt, loop: true };
  if (/drive\.google\.com/.test(raw)) {
    const id = driveFileId(raw);
    if (id) return { source: "drive", id, loop: true };
  }
  if (/^https:\/\/[^\s"'<>]+\.(mp4|webm)(\?[^\s"'<>]*)?$/i.test(raw)) return { source: "file", id: raw, loop: true };
  return null;
}

/** Address the visitor's browser plays for a non-YouTube video. */
export function videoFileUrl(v: NonNullable<LandingSlide["video"]>) {
  return v.source === "drive" ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(v.id)}` : v.id;
}

/** The link an admin would paste to get this video back (for edit forms). */
export function videoLink(v: LandingSlide["video"]) {
  if (!v) return "";
  if (v.source === "youtube") return `https://youtu.be/${v.id}`;
  if (v.source === "drive") return `https://drive.google.com/file/d/${v.id}/view`;
  return v.id;
}

export function sanitizeSlide(input: unknown): LandingSlide | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const id = text(r.id, 60);
  const title = text(r.title, 140);
  if (!id || !title) return null;
  const b = (r.button ?? {}) as Record<string, unknown>;
  const v = r.video as Record<string, unknown> | null | undefined;
  let video: LandingSlide["video"] = null;
  if (v && typeof v === "object") {
    const source = oneOf(v.source, ["youtube", "drive", "file"] as const, "youtube");
    const vid = String(v.id ?? "").trim();
    const ok = source === "youtube" ? /^[\w-]{11}$/.test(vid) : source === "drive" ? /^[\w-]{10,}$/.test(vid) : Boolean(parseVideoLink(vid));
    if (ok) video = { source, id: vid, loop: v.loop !== false };
  }
  const media = oneOf(r.media, ["image", "video"] as const, "image");
  return {
    id, title,
    label: text(r.label, 60),
    desc: text(r.desc, 400),
    button: { text: text(b.text, 40), href: cleanHref(b.href) },
    media: media === "video" && video ? "video" : "image",
    image: cleanImage(r.image),
    image_mobile: cleanImage(r.image_mobile),
    fit: oneOf(r.fit, ["cover", "contain"] as const, "cover"),
    focus: oneOf(r.focus, ["center", "top", "bottom", "left", "right"] as const, "center"),
    video,
    fallback: cleanImage(r.fallback),
    overlay: Math.max(0, Math.min(90, Math.round(Number(r.overlay ?? 45)) || 0)),
    text_pos: oneOf(r.text_pos, ["left", "center", "right"] as const, "left"),
    status: oneOf(r.status, ["draft", "published"] as const, "draft"),
    enabled: r.enabled !== false,
    publish_at: cleanDate(r.publish_at),
    expire_at: cleanDate(r.expire_at),
  };
}

export function parseSlides(value: string | undefined | null): LandingSlide[] | null {
  if (!value) return null;
  try {
    const list = JSON.parse(value);
    if (!Array.isArray(list)) return null;
    return list.map(sanitizeSlide).filter((s): s is LandingSlide => Boolean(s)).slice(0, HERO.maxSlides);
  } catch {
    return null;
  }
}

/** Where a slide stands right now, in plain words for the dashboard. */
export function slideState(s: LandingSlide, at = Date.now()): "Draft" | "Hidden" | "Scheduled" | "Expired" | "Live" {
  if (s.status === "draft") return "Draft";
  if (!s.enabled) return "Hidden";
  if (s.publish_at && Date.parse(s.publish_at) > at) return "Scheduled";
  if (s.expire_at && Date.parse(s.expire_at) <= at) return "Expired";
  return "Live";
}
export const isLive = (s: LandingSlide, at = Date.now()) => slideState(s, at) === "Live";
/** Slides that could be live at some point (published, shown, not yet expired). The browser re-checks the schedule. */
export const isCandidate = (s: LandingSlide, at = Date.now()) => s.status === "published" && s.enabled && !(s.expire_at && Date.parse(s.expire_at) <= at);

// ------------------------------------------------------------------ the six directorates (the book on the About PAHAD page)
/** Each directorate has its own woven spine pattern, colours and cover artwork. */
export const DIRECTORATE_STYLES = ["tatwa", "neev", "rise", "frame", "civic", "artha"] as const;
export type DirectorateStyle = (typeof DIRECTORATE_STYLES)[number];
export const STYLE_LABEL: Record<DirectorateStyle, string> = {
  tatwa: "Indigo & gold (TATWA)", neev: "Forest green (NEEV)", rise: "Saffron kilim (RISE)", frame: "Crimson lattice (FRAME)", civic: "Black & cream (CIVIC)", artha: "Linen hexagon (ARTHA)",
};
export const STYLE_COLORS: Record<DirectorateStyle, { spine: string; spineText: string; paper: string; ink: string; accent: string }> = {
  tatwa: { spine: "#1b3d6d", spineText: "#f4efe4", paper: "#f3ede0", ink: "#1b3d6d", accent: "#e09f24" },
  neev: { spine: "#1f5c43", spineText: "#f4efe4", paper: "#edf0e6", ink: "#1f5c43", accent: "#b92b27" },
  rise: { spine: "#c98816", spineText: "#1c1917", paper: "#f5efe0", ink: "#8a5808", accent: "#1b3d6d" },
  frame: { spine: "#b92b27", spineText: "#f4efe4", paper: "#f5eae6", ink: "#b92b27", accent: "#e09f24" },
  civic: { spine: "#23201e", spineText: "#f4efe4", paper: "#efe9dc", ink: "#1c1917", accent: "#b92b27" },
  artha: { spine: "#e8e0cf", spineText: "#1c1917", paper: "#e8efe9", ink: "#1f5c43", accent: "#e09f24" },
};

export type Directorate = {
  id: string;
  code: string; // "01"
  name: string; // "TATWA"
  fullName: string; // what the letters stand for
  area: string; // "Research & Knowledge"
  summary: string; // what it does, in plain words
  focus: string[]; // up to 4 short lines
  style: DirectorateStyle;
  href: string;
  action: string; // button text
  hidden: boolean;
};

export const MAX_DIRECTORATES = 8;

export const DEFAULT_DIRECTORATES: Directorate[] = [
  { id: "tatwa", code: "01", name: "TATWA", fullName: "Transformative Advancement through Thought, Vision & Analysis", area: "Research & Knowledge", style: "tatwa", href: "/tatwa", action: "Open library", hidden: false,
    summary: "Studying issues, gathering facts, and sharing smart ideas to help everyone learn and grow.",
    focus: ["Doing careful research and finding clear facts", "Turning complex topics into easy-to-read guides", "Sharing fresh ideas to solve future problems"] },
  { id: "neev", code: "02", name: "NEEV", fullName: "Nurturing Engagement, Empowerment & Vision", area: "Community & Grassroots", style: "neev", href: "/get-involved", action: "Open", hidden: false,
    summary: "Working directly with local neighbourhoods to help everyday people connect, speak up, and thrive.",
    focus: ["Supporting local community groups and neighbours", "Giving everyday people tools and confidence to lead", "Building strong local teamwork from the ground up"] },
  { id: "rise", code: "03", name: "RISE", fullName: "Regional Investment, Sustainability & Enterprise", area: "Enterprise & Growth", style: "rise", href: "/programmes", action: "Open", hidden: false,
    summary: "Helping local businesses grow, creating jobs, and protecting nature for a healthy future.",
    focus: ["Helping local shops and small businesses succeed", "Bringing smart investments into the region", "Making sure growth stays clean, green, and eco-friendly"] },
  { id: "frame", code: "04", name: "FRAME", fullName: "Featuring Regional Art, Media & Expressions", area: "Art & Culture", style: "frame", href: "/frame", action: "Open FRAME", hidden: false,
    summary: "Capturing, celebrating, and sharing local art, videos, stories, and cultural traditions.",
    focus: ["Films, music and stories from the hills", "Documenting culture and heritage", "Giving local artists a stage"] },
  { id: "civic", code: "05", name: "CIVIC", fullName: "Centre for Institutional Vision, Integrity & Governance", area: "Policy & Governance", style: "civic", href: "/governance", action: "Open", hidden: false,
    summary: "Setting clear rules, keeping leadership honest and fair, and managing public affairs.",
    focus: ["Clear rules and fair decisions", "Honest, accountable leadership", "Working with public bodies"] },
  { id: "artha", code: "06", name: "ARTHA", fullName: "Administration, Resources, Treasury, Human Capital & Advancement", area: "Operations & Resources", style: "artha", href: "/transparency", action: "Open", hidden: false,
    summary: "Managing budgets, supplies, staff support, and smooth day-to-day operations.",
    focus: ["Careful, transparent budgets", "Supporting the people who do the work", "Smooth day-to-day running"] },
  { id: "soch", code: "07", name: "SOCH", fullName: "Shaping Our Community Happiness", area: "Volunteerism & Community Development", style: "neev", href: "/soch", action: "Join the Volunteer Reserve", hidden: false,
    summary: "Mobilising people and strengthening communities through the SOCH Volunteer Reserve.",
    focus: ["Registering and training volunteers", "Mobilising volunteers for programmes and emergencies", "Supporting partner organisations with volunteers"] },
];

/**
 * One-time: add the SOCH card to a home page whose directorate cards were already saved before SOCH existed.
 * Returns the new saved value, or null when nothing should change (SOCH already there, list full, or unreadable).
 */
export function addSochCard(saved: string): string | null {
  try {
    const list = JSON.parse(saved);
    if (!Array.isArray(list) || list.length >= MAX_DIRECTORATES) return null;
    if (list.some((d) => d && (d.id === "soch" || d.href === "/soch"))) return null;
    const soch = DEFAULT_DIRECTORATES.find((d) => d.id === "soch");
    return soch ? JSON.stringify([...list, soch]) : null;
  } catch {
    return null;
  }
}

export function sanitizeDirectorate(input: unknown): Directorate | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const id = text(r.id, 60);
  const name = text(r.name, 24);
  const href = cleanHref(r.href);
  if (!id || !name || !href) return null;
  return {
    id, name, href,
    code: text(r.code, 4),
    fullName: text(r.fullName, 120),
    area: text(r.area, 60),
    summary: text(r.summary, 300),
    focus: (Array.isArray(r.focus) ? r.focus : []).map((f) => text(f, 120)).filter(Boolean).slice(0, 4),
    style: oneOf(r.style, DIRECTORATE_STYLES, "tatwa"),
    action: text(r.action, 30) || "Open",
    hidden: r.hidden === true,
  };
}

export function parseDirectorates(value: string | undefined | null): Directorate[] {
  if (!value) return DEFAULT_DIRECTORATES;
  try {
    const list = JSON.parse(value);
    if (!Array.isArray(list)) return DEFAULT_DIRECTORATES;
    return list.map(sanitizeDirectorate).filter((s): s is Directorate => Boolean(s)).slice(0, MAX_DIRECTORATES);
  } catch {
    return DEFAULT_DIRECTORATES;
  }
}

// ------------------------------------------------------------------ categories heading
export type ExploreText = { kicker: string; title: string };
export const DEFAULT_EXPLORE: ExploreText = { kicker: "Where would you like to go?", title: "Explore PAHAD" };
export function parseExplore(value: string | undefined | null): ExploreText {
  try {
    const v = JSON.parse(value || "{}") as Record<string, unknown>;
    // This heading now sits above the categories. Wording saved back when it introduced the directorates
    // ("Six directorates", "Choose a directorate to explore") falls back to the categories heading.
    const keep = (s: string) => (/directorate/i.test(s) ? "" : s);
    return { kicker: keep(text(v.kicker, 80)) || DEFAULT_EXPLORE.kicker, title: keep(text(v.title, 100)) || DEFAULT_EXPLORE.title };
  } catch {
    return DEFAULT_EXPLORE;
  }
}

// ------------------------------------------------------------------ footer
export type FooterLink = { label: string; href: string };
export const DEFAULT_FOOTER_LINKS: FooterLink[] = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Membership", href: "/membership" },
  { label: "Get involved", href: "/get-involved" },
  { label: "Transparency", href: "/transparency" },
];

/** One link per line: "Label | /path" (or an https address). */
export function parseFooterLines(input: string): FooterLink[] {
  return input.split(/\r?\n/).map((line) => {
    const [label, href] = line.split("|").map((p) => p.trim());
    return { label: text(label, 40), href: cleanHref(href) };
  }).filter((l) => l.label && l.href).slice(0, 12);
}

export function parseFooter(value: string | undefined | null): FooterLink[] {
  if (!value) return DEFAULT_FOOTER_LINKS;
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list.map((l) => ({ label: text(l?.label, 40), href: cleanHref(l?.href) })).filter((l) => l.label && l.href).slice(0, 12) : DEFAULT_FOOTER_LINKS;
  } catch {
    return DEFAULT_FOOTER_LINKS;
  }
}

// ------------------------------------------------------------------ header asset (where the prayer flags were)
export const ASSET_SETTING = "landing:asset";
export type HeaderAsset = { mode: "none" | "image" | "html"; image: string; alt: string; href: string; height: number; html: string };
export const NO_ASSET: HeaderAsset = { mode: "none", image: "", alt: "", href: "", height: 72, html: "" };
export const MAX_ASSET_HTML = 20_000;

export function parseAsset(value: string | undefined | null): HeaderAsset {
  try {
    const v = JSON.parse(value || "null") as Record<string, unknown> | null;
    if (!v) return NO_ASSET;
    const mode = oneOf(v.mode, ["none", "image", "html"] as const, "none");
    const a: HeaderAsset = {
      mode,
      image: cleanImage(v.image),
      alt: text(v.alt, 120),
      href: cleanHref(v.href),
      height: Math.max(32, Math.min(160, Math.round(Number(v.height) || 72))),
      html: String(v.html ?? "").slice(0, MAX_ASSET_HTML),
    };
    if (mode === "image" && !a.image) return NO_ASSET;
    if (mode === "html" && !a.html.trim()) return NO_ASSET;
    return a;
  } catch {
    return NO_ASSET;
  }
}

// ------------------------------------------------------------------ landing categories (cards under the Hero)
export const CATEGORIES_SETTING = "landing:categories";
export const MAX_CATEGORIES = 12;
export type LandingCategory = { id: string; title: string; label: string; summary: string; image: string; href: string; action: string; hidden: boolean };

export const DEFAULT_CATEGORIES: LandingCategory[] = [
  { id: "organisation", title: "Organisation", label: "About PAHAD", summary: "Who we are, our vision, governance and the people of PAHAD.", image: "/images/hills-mural.jpg", href: "/about", action: "Visit", hidden: false },
  { id: "media", title: "Media", label: "FRAME · Films, news & photos", summary: "Films, music videos, documentaries, news and photos from the hills.", image: "/images/kanchenjunga-gaurav.jpg", href: "/frame", action: "Watch & read", hidden: false },
  { id: "events", title: "Events", label: "Gatherings & workshops", summary: "Meetings, workshops, cultural programmes and volunteer days.", image: "/images/naksha-2.jpg", href: "/events", action: "See events", hidden: false },
  { id: "tatwa", title: "TATWA", label: "Articles, poetry & research", summary: "Every article, poem, study and resource PAHAD publishes.", image: "/images/heritage-statue.png", href: "/tatwa", action: "Read", hidden: false },
  { id: "plus", title: "PAHAD+ App", label: "Community app", summary: "Events, places to roam, local businesses, alerts and jobs, on your phone.", image: "/images/naksha-3.jpg", href: "/plus", action: "Open the app", hidden: false },
  { id: "involved", title: "Get Involved", label: "Volunteer & join", summary: "Volunteer, share an idea, send news or become a member.", image: "/images/busking-old-age-home.jpg", href: "/get-involved", action: "Take part", hidden: false },
];

export function sanitizeCategory(input: unknown): LandingCategory | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const id = text(r.id, 60), title = text(r.title, 60), href = cleanHref(r.href);
  if (!id || !title || !href) return null;
  return { id, title, href, label: text(r.label, 60), summary: text(r.summary, 200), image: cleanImage(r.image), action: text(r.action, 30) || "Open", hidden: r.hidden === true };
}

export function parseCategories(value: string | undefined | null): LandingCategory[] {
  if (!value) return DEFAULT_CATEGORIES;
  try {
    const list = JSON.parse(value);
    return Array.isArray(list) ? list.map(sanitizeCategory).filter((c): c is LandingCategory => Boolean(c)).slice(0, MAX_CATEGORIES) : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}
