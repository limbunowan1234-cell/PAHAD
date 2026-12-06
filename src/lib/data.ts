import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";
import { FILMS_DEFAULTS, FILMS_INTRO_SETTING, FILMS_TITLE_SETTING, type FilmsPage } from "./films";
import { heroTextId, heroVideoId, parseHeroText, parseHeroVideo, type HeroKey, type HeroOverride } from "./heroes";
import { LANGUAGE_SWITCH_SETTING } from "./i18n";
import { DEFAULT_MENU, MENU_SETTING, sanitizeMenu, type MenuGroup } from "./menu";
import { DEFAULT_MEMBERSHIP_INTERESTS, MEMBERSHIP_INTERESTS_SETTING, parseInterests } from "./membership";
import { onPage, todayInIndia } from "./placements";
import { phaseOf, tally, type Tally } from "./polls";
import type { CustomPage, CustomPageFormat, FeaturedKind, PagePlacementKey, Poll, Post, PostType, Video } from "./types";
import { POST_TYPE_LABEL, POST_TYPE_PATH } from "./utils";
import { youTubeThumb, youTubeWatchUrl } from "./youtube";
import { customPagePath } from "./menu";
import { moduleSetting, parseModule, type ModuleConfig, type ModuleKey } from "./modules";
import { DIRECTORATES_SETTING, parseDirectorates, type Directorate, ASSET_SETTING, CATEGORIES_SETTING, parseCategories, type LandingCategory, EXPLORE_SETTING, FOOTER_SETTING, parseAsset, parseExplore, parseFooter, parseSlides, SLIDES_SETTING, type ExploreText, type FooterLink, type HeaderAsset, type LandingSlide } from "./landing";

/** settings row: "off" turns the whole Featured section off; anything else is on. */
export const FEATURED_SWITCH = "featured:enabled";

/**
 * Only "public" (or "" on older posts) is public. Members Only posts never leave the server for signed-out
 * visitors, and Internal posts never reach the public site at all: every public list filters them out here.
 */
export const isPublicPost = (p: Pick<Post, "visibility">) => p.visibility === "public" || !p.visibility;
export const isMembersPost = (p: Pick<Post, "visibility">) => p.visibility === "members";

// Public, cached reads. Admin actions call updateTag(...) so changes show at once.

export async function getPublishedPosts(type?: PostType, limit?: number): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  const all = await db.all("posts");
  const rows = all
    .filter((p) => p.status === "published" && isPublicPost(p) && (!type || p.type === type))
    .sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));
  return limit ? rows.slice(0, limit) : rows;
}

export async function getUpcomingEvents(limit?: number): Promise<{ today: Post[]; upcoming: Post[]; past: Post[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  const events = (await db.all("posts")).filter((p) => p.type === "event" && p.status === "published" && isPublicPost(p));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD in India
  const upcoming = events.filter((e) => (e.event_date || "") >= today).sort((a, b) => a.event_date.localeCompare(b.event_date));
  const past = events.filter((e) => (e.event_date || "") < today).sort((a, b) => b.event_date.localeCompare(a.event_date));
  return { today: upcoming.filter((e) => e.event_date === today), upcoming: limit ? upcoming.slice(0, limit) : upcoming, past };
}

/**
 * Published Members Only posts open to every signed-in account. Training Material limited to
 * certain levels is left out (see getTrainingPosts). Only call this after checking the visitor is signed in.
 */
export async function getMembersOnlyPosts(type?: PostType): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return (await db.all("posts"))
    .filter((p) => p.status === "published" && isMembersPost(p) && (!type || p.type === type) && !p.audience)
    .sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));
}

/** All published Training Material. Callers must filter each item with canSeePost(user, post). */
export async function getTrainingPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  return (await db.all("posts"))
    .filter((p) => p.status === "published" && p.type === "training")
    .sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));
}

/** A published public or Members Only post (never Internal). Callers must gate Members Only content (see PostDetail). */
export async function getPostBySlug(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  const rows = await db.findBy("posts", "slug", slug);
  return rows.find((p) => p.status === "published" && p.visibility !== "internal") ?? null;
}

export async function getPartners() {
  "use cache";
  cacheLife("hours");
  cacheTag("partners");
  return (await db.all("partners")).sort((a, b) => a.sort - b.sort);
}

/** Directorates that are switched ON in Admin → Structure. */
export async function getActiveDirectorates(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("units");
  return (await db.all("units")).filter((u) => u.kind === "directorate" && u.active).sort((a, b) => a.sort - b.sort).map((u) => u.name);
}

/** Hero image chosen by a Super Admin for each page, keyed by setting id ("hero:about"). */
export async function getSiteImages(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return Object.fromEntries((await db.all("settings")).filter((s) => s.id.startsWith("hero:") && s.value).map((s) => [s.id, s.value]));
}

/** Banner wording and video overrides for a page (Admin → Page Images). */
export async function getHeroOverride(key: HeroKey): Promise<HeroOverride> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  const [text, video] = await Promise.all([db.get("settings", heroTextId(key)), db.get("settings", heroVideoId(key))]);
  const v = parseHeroVideo(video?.value);
  return { ...parseHeroText(text?.value), video: v?.on ? v.id : undefined };
}

/** Active birthdays (day and month only), for the Birthdays page and the home page. */
export async function getBirthdays() {
  "use cache";
  cacheLife("hours");
  cacheTag("birthdays");
  return (await db.all("birthdays")).filter((b) => b.active);
}

export async function getTeam() {
  "use cache";
  cacheLife("hours");
  cacheTag("team");
  return (await db.all("team")).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
}

export async function getMedia() {
  "use cache";
  cacheLife("minutes");
  cacheTag("media");
  return db.all("media");
}

// ------------------------------------------------------------------ videos and featured content
/** Approved videos switched ON for a page. Admin changes call updateTag("videos"). */
export async function getPageVideos(page: PagePlacementKey): Promise<Video[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");
  return (await db.all("videos"))
    .filter((v) => v.status === "approved" && v.visible && onPage(v.pages, page))
    .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at));
}

/** Title and intro of the films page (/films), editable from Admin → Videos. */
export async function getFilmsPage(): Promise<FilmsPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  const [title, intro] = await Promise.all([db.get("settings", FILMS_TITLE_SETTING), db.get("settings", FILMS_INTRO_SETTING)]);
  return { title: title?.value.trim() || FILMS_DEFAULTS.title, intro: intro?.value.trim() || FILMS_DEFAULTS.intro };
}

/** "Areas you'd like to contribute to" on the membership form (Admin → Members). Defaults if unset or invalid. */
export async function getMembershipInterests(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return parseInterests((await db.get("settings", MEMBERSHIP_INTERESTS_SETTING))?.value) ?? DEFAULT_MEMBERSHIP_INTERESTS;
}

/** Every approved video that is switched ON, whatever pages it is placed on: the films page shows them all. */
export async function getFilmVideos(): Promise<Video[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");
  return (await db.all("videos"))
    .filter((v) => v.status === "approved" && v.visible)
    .sort((a, b) => a.sort - b.sort || b.created_at.localeCompare(a.created_at));
}

/** All approved, visible videos (for search). */
export async function getPublishedVideos(): Promise<Video[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");
  return (await db.all("videos")).filter((v) => v.status === "approved" && v.visible);
}

export type FeaturedCard = { id: string; kind: FeaturedKind; label: string; title: string; text: string; image: string; href: string; external: boolean; youtubeId: string };

/**
 * Featured items for a page, resolved to cards. Only approved / published content is used.
 * Members Only posts come back in `members` and must only be rendered inside <MembersOnly>.
 */
export async function getPageFeatured(page: PagePlacementKey): Promise<{ public: FeaturedCard[]; members: FeaturedCard[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("featured");
  cacheTag("posts");
  cacheTag("videos");
  cacheTag("team");
  cacheTag("settings");
  const empty = { public: [], members: [] };
  if ((await db.get("settings", FEATURED_SWITCH))?.value === "off") return empty;
  const today = todayInIndia();
  const items = (await db.all("featured"))
    .filter((f) => f.active && onPage(f.pages, page) && (!f.starts_on || f.starts_on <= today) && (!f.ends_on || f.ends_on >= today))
    .sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at));
  if (items.length === 0) return empty;

  const [posts, videos, team] = await Promise.all([db.all("posts"), db.all("videos"), db.all("team")]);
  const out = { public: [] as FeaturedCard[], members: [] as FeaturedCard[] };
  for (const f of items) {
    const base = { id: f.id, kind: f.kind, external: false, youtubeId: "" };
    if (f.kind === "post") {
      const p = posts.find((x) => x.id === f.ref_id && x.status === "published");
      if (!p || p.type === "document" || p.audience) continue;
      const card = { ...base, label: POST_TYPE_LABEL[p.type], title: f.title || p.title, text: f.text || p.excerpt, image: p.cover, href: `${POST_TYPE_PATH[p.type]}/${p.slug}` };
      if (isPublicPost(p)) out.public.push(card);
      else if (isMembersPost(p)) out.members.push(card); // Internal posts are never featured on the website
    } else if (f.kind === "video") {
      const v = videos.find((x) => x.id === f.ref_id && x.status === "approved" && x.visible);
      if (!v) continue;
      out.public.push({ ...base, label: "Video", title: f.title || v.title, text: f.text || v.description, image: youTubeThumb(v.youtube_id), href: youTubeWatchUrl(v.youtube_id), external: true, youtubeId: v.youtube_id });
    } else if (f.kind === "person") {
      const t = team.find((x) => x.id === f.ref_id);
      if (!t) continue;
      out.public.push({ ...base, label: t.designation || "Our team", title: f.title || t.name, text: f.text || [t.section, t.department].filter(Boolean).join(" · "), image: t.photo_url, href: f.link || "/team" });
    } else {
      out.public.push({ ...base, label: "Announcement", title: f.title, text: f.text, image: f.image, href: f.link, external: /^https?:\/\//.test(f.link) });
    }
  }
  return out;
}

// ------------------------------------------------------------------ voting
/** Closed polls whose results the President has authorised for the website. Admin changes call updateTag("polls"). */
export async function getPublicPollResults(): Promise<{ poll: Poll; tally: Tally }[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("polls");
  const polls = (await db.all("polls")).filter(
    (p) => p.results_visibility === "public" && p.public_authorized && !p.archived && phaseOf(p) === "closed",
  );
  return Promise.all(
    polls.map(async (poll) => {
      const [voters, receipts, ballots] = await Promise.all([db.findBy("poll_voters", "poll_id", poll.id), db.findBy("poll_receipts", "poll_id", poll.id), db.findBy("ballots", "poll_id", poll.id)]);
      const t = tally(poll, voters, receipts, ballots);
      // The public page never needs names of who did or didn't vote.
      return { poll, tally: { ...t, notVoted: [] } };
    }),
  );
}

// ------------------------------------------------------------------ menu and custom pages
/** The website menu: the saved one (Admin → Pages), or the built-in default. */
export async function getMenu(): Promise<MenuGroup[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  cacheTag("pages");
  const row = await db.get("settings", MENU_SETTING);
  let menu: MenuGroup[];
  if (!row) return DEFAULT_MENU;
  try {
    menu = sanitizeMenu(JSON.parse(row.value)) ?? DEFAULT_MENU;
  } catch {
    menu = DEFAULT_MENU;
  }
  const paths = new Map((await db.all("pages")).map((page) => [`/pages/${page.slug}`, customPagePath(page.slug, page.format === "html" ? "html" : "standard")]));
  const currentPath = (href: string) => paths.get(href) ?? href;
  return menu.map((group) => ({
    ...group,
    href: currentPath(group.href),
    items: group.items?.map((item) => ({ ...item, href: currentPath(item.href) })),
  }));
}

/** A published dashboard-made page in either format, or null. */
export async function getCustomPage(slug: string): Promise<CustomPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("pages");
  const rows = await db.findBy("pages", "slug", slug);
  return rows.find((p) => p.status === "published") ?? null;
}

export async function getStandardCustomPage(slug: string): Promise<CustomPage | null> {
  const page = await getCustomPage(slug);
  return page && page.format !== "html" ? page : null;
}

/** Published public posts whose category / label matches (case-insensitive). */
export async function getPostsByLabel(label: string): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("posts");
  const want = label.trim().toLowerCase();
  if (!want) return [];
  return (await getPublishedPosts()).filter((p) => p.type !== "document" && p.category.trim().toLowerCase() === want);
}

export async function getPublishedPageSlugs(format: CustomPageFormat = "standard"): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("pages");
  return (await db.all("pages")).filter((p) => p.status === "published" && (format === "html" ? p.format === "html" : p.format !== "html")).map((p) => p.slug);
}

export async function getPublishedCustomPages(): Promise<CustomPage[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("pages");
  return (await db.all("pages")).filter((p) => p.status === "published");
}

// ------------------------------------------------------------------ Nepali version
/** English phrase → Nepali, for the website's language switch. Phrases marked "keep" stay English. */
export async function getNepaliDictionary(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  cacheTag("translations");
  return Object.fromEntries((await db.all("translations")).filter((t) => t.ne.trim() && t.source !== "keep").map((t) => [t.en, t.ne.trim()]));
}

/** Is the EN / नेपाली switch shown on the website? */
export async function getLanguageSwitchOn(): Promise<boolean> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return (await db.get("settings", LANGUAGE_SWITCH_SETTING))?.value === "on";
}

/** Home page content from Admin → Home Page. `slides` is null until the President saves the first slide. */
export async function getLandingConfig(): Promise<{ slides: LandingSlide[] | null; categories: LandingCategory[]; explore: ExploreText; footer: FooterLink[]; asset: HeaderAsset; at: number }> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  const [slides, explore, footer, asset, categories] = await Promise.all([SLIDES_SETTING, EXPLORE_SETTING, FOOTER_SETTING, ASSET_SETTING, CATEGORIES_SETTING].map((id) => db.get("settings", id)));
  return { slides: parseSlides(slides?.value), categories: parseCategories(categories?.value), explore: parseExplore(explore?.value), footer: parseFooter(footer?.value), asset: parseAsset(asset?.value), at: Date.now() };
}

/** Section order and wording for the FRAME, TATWA and Events pages (Admin → FRAME / TATWA / Events). */
export async function getModule(key: ModuleKey): Promise<ModuleConfig> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return parseModule(key, (await db.get("settings", moduleSetting(key)))?.value);
}

/** The six directorates for the book on the About PAHAD page (Admin → Home Page → Directorates book). */
export async function getDirectorates(): Promise<Directorate[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return parseDirectorates((await db.get("settings", DIRECTORATES_SETTING))?.value);
}

// ------------------------------------------------------------------ SOCH Volunteer Reserve (public page: counts and listed partners only)
export async function getSochPublic() {
  "use cache";
  cacheLife("minutes");
  cacheTag("soch");
  const [volunteers, orgs, intake] = await Promise.all([db.all("vr_volunteers"), db.all("vr_organisations"), db.get("settings", "vr:intake")]);
  const active = volunteers.filter((v) => v.status === "active");
  const approved = orgs.filter((o) => o.status === "approved");
  return {
    volunteers: active.length,
    organisations: approved.length,
    districts: new Set(active.map((v) => v.district)).size,
    intakeOpen: intake?.value !== "off",
    partners: approved.filter((o) => o.public_listing).map((o) => ({ id: o.id, name: o.name, category: o.category, district: o.district, focus: o.focus, website: o.website })),
  };
}
