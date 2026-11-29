import type { Metadata } from "next";
import { Landing, type Destination } from "@/components/landing/Landing";
import { getBirthdays, getFilmVideos, getHeroOverride, getLandingConfig, getPageVideos, getPublishedPosts, getSiteImages, getUpcomingEvents } from "@/lib/data";
import { HERO_PAGES, heroSettingId, type HeroKey } from "@/lib/heroes";
import { HERO, isCandidate, type LandingSlide, type SpaceKind } from "@/lib/landing";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${site.name}: ${site.fullName}`, path: "/" }),
  // Keep the root layout's full "PAHAD | People. Knowledge. Action." title on the home page.
  title: { absolute: `${site.name} | ${site.tagline}` },
};

const clip = (s: string, n = 120) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

const base = { image_mobile: "", fit: "cover", focus: "center", fallback: "", overlay: 40, text_pos: "left", status: "published", enabled: true, publish_at: "", expire_at: "" } as const;

/** Until the President adds slides in Admin → Home Page, the Hero shows PAHAD's photos and home-page videos. */
function builtInSlides(images: Record<string, string>, home: Awaited<ReturnType<typeof getHeroOverride>>, videoIds: string[]): LandingSlide[] {
  const img = (key: HeroKey, fallback: string) => images[heroSettingId(key)] || fallback;
  const video = (id: string | undefined, poster: string): Pick<LandingSlide, "media" | "video" | "image"> =>
    id ? { media: "video", video: { source: "youtube", id, loop: true }, image: poster } : { media: "image", video: null, image: poster };
  return [
    { ...base, id: "built-in-1", ...video(undefined, img("home", HERO_PAGES.home.fallback)), label: home.eyebrow || "Darjeeling & Kalimpong hills · Our home", title: home.title || "People. Knowledge. Action.",
      desc: home.intro || "Working with people across the Darjeeling and Kalimpong hills, the Terai, the Dooars and the wider Himalayan region, so communities can shape their own future.", button: { text: "About PAHAD", href: "/about" } },
    ...(videoIds[0] ? [{ ...base, id: "built-in-2", ...video(videoIds[0], img("films", "/images/kanchenjunga-gaurav.jpg")), label: "Media", title: "Stories told by our communities",
      desc: "Films and documentaries from the Darjeeling hills, the Terai, the Dooars and the wider Himalaya.", button: { text: "Explore FRAME", href: "/frame" } }] : []),
    { ...base, id: "built-in-3", ...video(undefined, img("our-work", "/images/cloth-donation.jpg")), label: "About the Organisation", title: "Five connected areas. One shared purpose.",
      desc: "Human development, livelihoods, community development, research and Himalayan sustainability and heritage.", button: { text: "See our work", href: "/our-work" } },
    ...(videoIds[1] ? [{ ...base, id: "built-in-4", ...video(videoIds[1], "/images/hills-mural.jpg"), label: "Articles & Poetry", title: "Culture, heritage and memory",
      desc: "Honouring the languages, traditions and knowledge carried across generations in the hills.", button: { text: "Open TATWA", href: "/tatwa" } }] : []),
    { ...base, id: "built-in-5", ...video(undefined, img("events", "/images/naksha-2.jpg")), label: "Events", title: "Where neighbours and young leaders meet",
      desc: "Meetings, workshops, cultural programmes and community conversations across the hills.", button: { text: "Live events", href: "/events" } },
  ].slice(0, HERO.maxSlides);
}

/** Home page: Hero slides, spaces to explore and footer links all come from Admin → Home Page. */
export default async function HomePage() {
  const [config, images, homeHero, homeVideos, films, events, news, writings, research, birthdays] = await Promise.all([
    getLandingConfig(), getSiteImages(), getHeroOverride("home"), getPageVideos("home"), getFilmVideos(), getUpcomingEvents(3),
    getPublishedPosts("news", 3), getPublishedPosts("writing", 3), getPublishedPosts("resource", 3), getBirthdays(),
  ]);

  const videoIds = [homeHero.video, ...homeVideos.map((v) => v.youtube_id)].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i).slice(0, 2);
  const slides = (config.slides ?? builtInSlides(images, homeHero, videoIds)).filter((sl) => isCandidate(sl, config.at));

  const upcoming = [...events.today, ...events.upcoming].slice(0, 3);
  const latestFilm = films[0];
  const KIND_IMAGE: Partial<Record<SpaceKind, string>> = {
    about: images[heroSettingId("about")] || "/images/hills-mural.jpg",
    media: images[heroSettingId("frame")] || images[heroSettingId("gallery")] || "/images/naksha-3.jpg",
    events: images[heroSettingId("events")] || "/images/naksha-2.jpg",
    writings: images[heroSettingId("writings")] || "/images/heritage-statue.png",
    knowledge: images[heroSettingId("tatwa")] || images[heroSettingId("knowledge")] || "/images/general-meeting.jpg",
    pahadplus: "/images/kanchenjunga-gaurav.jpg",
    birthdays: images[heroSettingId("birthdays")] || "/images/general-meeting.jpg",
    link: "/images/hero.jpg",
  };

  // Live content shown in each built-in space's window.
  const content: Record<SpaceKind, Pick<Destination, "lead" | "items">> = {
    about: {
      lead: site.description,
      items: [
        { heading: "Vision & Mission", text: "A self-reliant, knowledgeable, inclusive and thriving society.", action: "Read", href: "/vision-mission" },
        { heading: "Areas of work", text: "Five connected areas: people, opportunity, participation, knowledge and place.", action: "See our work", href: "/our-work" },
        { heading: "Governance & transparency", text: "How PAHAD is organised and held accountable.", action: "Governance", href: "/governance" },
        { heading: "Our team", text: "The people of PAHAD.", action: "Meet the team", href: "/team" },
      ],
    },
    media: {
      lead: "Announcements, community stories, films and photos from PAHAD and our partners.",
      items: [
        ...news.map((p) => ({ heading: p.title, text: clip(p.excerpt || formatDate(p.published_at || p.created_at)), action: "Read", href: `${POST_TYPE_PATH.news}/${p.slug}` })),
        ...(latestFilm ? [{ heading: latestFilm.title, text: clip(latestFilm.description || "A film from the hills."), action: "Watch the film", href: `/frame#film-${latestFilm.id}` }] : []),
        { heading: "Gallery", text: "Photos from our programmes, events and community work.", action: "View photos", href: "/gallery" },
      ],
    },
    events: {
      lead: upcoming.length ? "What's on now and coming up." : "No upcoming events have been announced yet. Event details are published once dates and venues are confirmed.",
      items: upcoming.length
        ? upcoming.map((e) => ({ heading: e.title, text: [e.event_date ? formatDate(e.event_date) : "", e.location].filter(Boolean).join(" · ") || clip(e.excerpt), action: "Event details", href: `${POST_TYPE_PATH.event}/${e.slug}` }))
        : [{ heading: "All events", text: "See past events and check back for new ones.", action: "Open events", href: "/events" }],
    },
    writings: {
      lead: writings.length ? "The latest writing published by PAHAD." : "Articles and poems will appear here as PAHAD publishes them.",
      items: writings.length
        ? writings.map((p) => ({ heading: p.title, text: clip(p.excerpt || p.category || ""), action: "Read", href: `${POST_TYPE_PATH.writing}/${p.slug}` }))
        : [{ heading: "Share your writing", text: "Send PAHAD your article, story or poem.", action: "Contact PAHAD", href: "/contact" }],
    },
    knowledge: {
      lead: research.length ? "The latest research and resources from PAHAD." : "Research, reports and resources will appear here as PAHAD publishes them.",
      items: research.length
        ? research.map((p) => ({ heading: p.title, text: clip(p.excerpt || p.category || ""), action: "Read", href: `${POST_TYPE_PATH.resource}/${p.slug}` }))
        : [{ heading: "Knowledge & Research", text: "Studies, reports and learning materials.", action: "Open the library", href: "/tatwa" }],
    },
    pahadplus: {
      lead: "PAHAD+ is the community app for Darjeeling, Kalimpong, Siliguri and Sikkim. Anyone can post; PAHAD's verifiers check posts, so contact and booking details show only for genuine listings.",
      items: [
        { heading: "Events & E-Passes", text: "Find what's on and get free or paid E-Passes.", action: "Open PAHAD+", href: "/plus?hub=events" },
        { heading: "Roam & local business", text: "Viewpoints, trails, homestays, cafés and artisan shops.", action: "Discover", href: "/plus/discover" },
        { heading: "Alerts, jobs & opportunities", text: "Road alerts, jobs, grants and local tips.", action: "See briefs", href: "/plus?hub=briefs" },
      ],
    },
    birthdays: { lead: "Celebrating the people who make PAHAD.", items: [] },
    link: { lead: "", items: [] },
  };

  const destinations: Destination[] = config.spaces.filter((sp) => !sp.hidden).map((sp) => ({
    key: sp.id, kind: sp.kind, title: sp.title, badge: sp.badge, summary: sp.summary, action: sp.action, href: sp.href,
    image: sp.image || KIND_IMAGE[sp.kind] || "/images/hero.jpg",
    lead: sp.kind === "link" ? sp.summary : content[sp.kind].lead,
    items: content[sp.kind].items,
  }));

  return (
    <Landing
      slides={slides}
      renderedAt={config.at}
      destinations={destinations}
      explore={config.explore}
      footerLinks={config.footer}
      asset={config.asset}
      birthdays={birthdays.map((b) => ({ id: b.id, name: b.name, role: b.role, month: b.month, day: b.day }))}
      fullName={site.fullName}
    />
  );
}
