// Home page (landing) content managed by the President from Admin → Home Page:
// the Hero carousel slides, the "Choose a space to explore" cards and the footer links.
// Everything is stored as JSON in the settings table and checked by the sanitizers below.

import { driveFileId } from "./drive";
import { cleanHref } from "./menu";
import { parseYouTubeId } from "./youtube";

export const SLIDES_SETTING = "landing:slides";
export const SPACES_SETTING = "landing:spaces";
export const EXPLORE_SETTING = "landing:explore";
export const FOOTER_SETTING = "landing:footer";

/** The Hero carousel: horizontal, a new slide every 4 seconds, no arrows or dots, at most 5 slides (drafts and scheduled ones count). */
export const HERO = { maxSlides: 5, intervalMs: 4000 } as const;

/** Hero labels follow the website's categories (the Explore spaces). */
export const SLIDE_LABELS = ["About the Organisation", "Media", "Events", "Articles & Poetry", "Research & Knowledge", "PAHAD+", "News", "Announcement"] as const;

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

// ------------------------------------------------------------------ Explore spaces
/** Built-in spaces get live content (news, events, writings…) in their window; "link" spaces just open their page. */
export const SPACE_KINDS = ["about", "media", "events", "writings", "knowledge", "pahadplus", "birthdays", "link"] as const;
export type SpaceKind = (typeof SPACE_KINDS)[number];
export const SPACE_KIND_LABEL: Record<SpaceKind, string> = {
  about: "About the Organisation", media: "Media (news, films, photos)", events: "Events", writings: "Articles & Poetry",
  knowledge: "Research & Knowledge", pahadplus: "PAHAD+ app", birthdays: "Birthdays", link: "Any page (just a link)",
};

export type LandingSpace = {
  id: string;
  kind: SpaceKind;
  title: string;
  badge: string;
  summary: string;
  image: string; // "" = the page's banner photo
  action: string;
  href: string;
  hidden: boolean;
};

export const MAX_SPACES = 12;

export const DEFAULT_SPACES: LandingSpace[] = [
  { id: "about", kind: "about", title: "About the Organisation", badge: "Our story & mission", image: "", summary: "Who we are, how we work with communities across the hills, and what guides us.", action: "Visit space", href: "/about", hidden: false },
  { id: "media", kind: "media", title: "Media", badge: "FRAME · News, films & photos", image: "", summary: "News and stories, films and documentaries, and moments from our journey.", action: "Explore media", href: "/frame", hidden: false },
  { id: "events", kind: "events", title: "Events", badge: "Gatherings & workshops", image: "", summary: "Meetings, workshops, cultural programmes and volunteer days.", action: "See events", href: "/events", hidden: false },
  { id: "writings", kind: "writings", title: "Articles & Poetry", badge: "Articles, essays & verse", image: "/images/heritage-statue.png", summary: "Articles, essays, stories and poems from the hills.", action: "Read in TATWA", href: "/tatwa", hidden: false },
  { id: "knowledge", kind: "knowledge", title: "Research & Knowledge", badge: "TATWA Library", image: "", summary: "Research, reports and knowledge resources from PAHAD.", action: "Open the library", href: "/tatwa", hidden: false },
  { id: "pahadplus", kind: "pahadplus", title: "PAHAD+ App", badge: "Community app", image: "/images/kanchenjunga-gaurav.jpg", summary: "Events, places to roam, local businesses, alerts and jobs from the hills, on your phone.", action: "Open the app", href: "/plus", hidden: false },
  { id: "birthdays", kind: "birthdays", title: "Birthdays", badge: "Milestones & wishes", image: "", summary: "Celebrate the birthdays of PAHAD members with warm wishes.", action: "Send wishes", href: "/birthdays", hidden: true },
];

export function sanitizeSpace(input: unknown): LandingSpace | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const id = text(r.id, 60);
  const title = text(r.title, 60);
  const href = cleanHref(r.href);
  if (!id || !title || !href) return null;
  return {
    id, title, href,
    kind: oneOf(r.kind, SPACE_KINDS, "link"),
    badge: text(r.badge, 60),
    summary: text(r.summary, 200),
    image: cleanImage(r.image),
    action: text(r.action, 30) || "Visit space",
    hidden: r.hidden === true,
  };
}

export function parseSpaces(value: string | undefined | null): LandingSpace[] {
  if (!value) return DEFAULT_SPACES;
  try {
    const list = JSON.parse(value);
    if (!Array.isArray(list)) return DEFAULT_SPACES;
    return list.map(sanitizeSpace).filter((s): s is LandingSpace => Boolean(s)).slice(0, MAX_SPACES);
  } catch {
    return DEFAULT_SPACES;
  }
}

export type ExploreText = { kicker: string; title: string };
export const DEFAULT_EXPLORE: ExploreText = { kicker: "Where would you like to go?", title: "Choose a space to explore" };
export function parseExplore(value: string | undefined | null): ExploreText {
  try {
    const v = JSON.parse(value || "{}") as Record<string, unknown>;
    return { kicker: text(v.kicker, 80) || DEFAULT_EXPLORE.kicker, title: text(v.title, 100) || DEFAULT_EXPLORE.title };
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
