import type { Metadata } from "next";
import { Landing, type Destination, type HeroSlide } from "@/components/landing/Landing";
import { getBirthdays, getFilmVideos, getHeroOverride, getPageVideos, getPublishedPosts, getSiteImages, getUpcomingEvents } from "@/lib/data";
import { HERO_PAGES, heroSettingId } from "@/lib/heroes";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${site.name}: ${site.fullName}`, path: "/" }),
  // Keep the root layout's full "PAHAD | People. Knowledge. Action." title on the home page.
  title: { absolute: `${site.name} | ${site.tagline}` },
};

const clip = (s: string, n = 120) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

/** Home page: the PAHAD landing design, filled with PAHAD's own photos, videos and content. */
export default async function HomePage() {
  const [images, homeHero, homeVideos, films, events, news, writings, birthdays] = await Promise.all([
    getSiteImages(), getHeroOverride("home"), getPageVideos("home"), getFilmVideos(), getUpcomingEvents(3), getPublishedPosts("news", 3), getPublishedPosts("writing", 3), getBirthdays(),
  ]);
  const homePhoto = images[heroSettingId("home")] || HERO_PAGES.home.fallback;

  // Hero: PAHAD's photos, with the home banner video and up to two home-page videos (silent, looping) in between.
  const videos = [homeHero.video, ...homeVideos.map((v) => v.youtube_id)].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i).slice(0, 2);
  const slides: HeroSlide[] = [
    {
      type: "image", src: homePhoto, eyebrow: homeHero.eyebrow || "Darjeeling & Kalimpong hills · Our home",
      title: homeHero.title || "People. Knowledge. Action.",
      desc: homeHero.intro || "Working with people across the Darjeeling and Kalimpong hills, the Terai, the Dooars and the wider Himalayan region, so communities can shape their own future.",
      primary: { text: "About PAHAD", href: "/about" }, secondary: { text: "Get involved", href: "/get-involved" },
    },
    ...(videos[0] ? [{
      type: "youtube" as const, videoId: videos[0], poster: images[heroSettingId("films")] || "/images/kanchenjunga-gaurav.jpg", eyebrow: "Video · From the hills",
      title: "Stories told by our communities", desc: "Films and documentaries from the Darjeeling hills, the Terai, the Dooars and the wider Himalaya.",
      primary: { text: "Watch films", href: "/films" }, secondary: { text: "News & stories", href: "/news" },
    }] : []),
    {
      type: "image", src: images[heroSettingId("our-work")] || "/images/cloth-donation.jpg", eyebrow: "Our work · Community care",
      title: "Five connected areas. One shared purpose.", desc: "Human development, livelihoods, community development, research and Himalayan sustainability and heritage.",
      primary: { text: "See our work", href: "/our-work" }, secondary: { text: "Programmes", href: "/programmes" },
    },
    ...(videos[1] ? [{
      type: "youtube" as const, videoId: videos[1], poster: "/images/hills-mural.jpg", eyebrow: "Video · Shared heritage",
      title: "Culture, heritage and memory", desc: "Honouring the languages, traditions and knowledge carried across generations in the hills.",
      primary: { text: "Watch films", href: "/films" }, secondary: { text: "Articles & poetry", href: "/writings" },
    }] : []),
    {
      type: "image", src: images[heroSettingId("events")] || "/images/naksha-2.jpg", eyebrow: "Live events · Join in",
      title: "Where neighbours and young leaders meet", desc: "Meetings, workshops, cultural programmes and community conversations across the hills.",
      primary: { text: "Live events", href: "/events" }, secondary: { text: "Become a member", href: "/membership" },
    },
  ];

  const upcoming = [...events.today, ...events.upcoming].slice(0, 3);
  const latestFilm = films[0];
  const destinations: Destination[] = [
    {
      key: "about", title: "About Organization", badge: "Our story & mission", image: images[heroSettingId("about")] || "/images/hills-mural.jpg",
      summary: "Who we are, how we work with communities across the hills, and what guides us.", action: "Visit space", href: "/about",
      lead: site.description,
      items: [
        { heading: "Vision & Mission", text: "A self-reliant, knowledgeable, inclusive and thriving society.", action: "Read", href: "/vision-mission" },
        { heading: "Areas of work", text: "Five connected areas: people, opportunity, participation, knowledge and place.", action: "See our work", href: "/our-work" },
        { heading: "Governance & transparency", text: "How PAHAD is organised and held accountable.", action: "Governance", href: "/governance" },
        { heading: "Our team", text: "The people of PAHAD.", action: "Meet the team", href: "/team" },
      ],
    },
    {
      key: "media", title: "Media", badge: "News, films & photos", image: images[heroSettingId("gallery")] || "/images/naksha-3.jpg",
      summary: "News and stories, films and documentaries, and moments from our journey.", action: "Explore media", href: "/news",
      lead: "Announcements, community stories, films and photos from PAHAD and our partners.",
      items: [
        ...news.map((p) => ({ heading: p.title, text: clip(p.excerpt || formatDate(p.published_at || p.created_at)), action: "Read", href: `${POST_TYPE_PATH.news}/${p.slug}` })),
        ...(latestFilm ? [{ heading: `▶ ${latestFilm.title}`, text: clip(latestFilm.description || "A film from the hills."), action: "Watch", href: `/films#film-${latestFilm.id}` }] : []),
        { heading: "Gallery", text: "Photos from our programmes, events and community work.", action: "View photos", href: "/gallery" },
      ],
    },
    {
      key: "events", title: "Events", badge: "Gatherings & workshops", image: images[heroSettingId("events")] || "/images/naksha-2.jpg",
      summary: "Meetings, workshops, cultural programmes and volunteer days.", action: "See events", href: "/events",
      lead: upcoming.length ? "What's on now and coming up." : "No upcoming events have been announced yet. Event details are published once dates and venues are confirmed.",
      items: upcoming.length
        ? upcoming.map((e) => ({ heading: e.title, text: [e.event_date ? formatDate(e.event_date) : "", e.location].filter(Boolean).join(" · ") || clip(e.excerpt), action: "Event details", href: `${POST_TYPE_PATH.event}/${e.slug}` }))
        : [{ heading: "All events", text: "See past events and check back for new ones.", action: "Open events", href: "/events" }],
    },
    {
      key: "birthdays", title: "Birthdays", badge: "Milestones & wishes", image: images[heroSettingId("birthdays")] || "/images/general-meeting.jpg",
      summary: "Celebrate the birthdays of PAHAD members with warm wishes.", action: "Send wishes", href: "/birthdays",
      lead: "Celebrating the people who make PAHAD.", items: [],
    },
    {
      key: "pahadplus", title: "PAHAD+ App", badge: "Community app", image: "/images/kanchenjunga-gaurav.jpg",
      summary: "Events, places to roam, local businesses, alerts and jobs from the hills, on your phone.", action: "Open the app", href: "/plus",
      lead: "PAHAD+ is the community app for Darjeeling, Kalimpong, Siliguri and Sikkim. Anyone can post; PAHAD's verifiers check posts, so contact and booking details show only for genuine listings.",
      items: [
        { heading: "Events & E-Passes", text: "Find what's on and get free or paid E-Passes.", action: "Open PAHAD+", href: "/plus?hub=events" },
        { heading: "Roam & local business", text: "Viewpoints, trails, homestays, cafés and artisan shops.", action: "Discover", href: "/plus/discover" },
        { heading: "Alerts, jobs & opportunities", text: "Road alerts, jobs, grants and local tips.", action: "See briefs", href: "/plus?hub=briefs" },
      ],
    },
    {
      key: "writings", title: "Articles & Poetry", badge: "Articles, essays & verse", image: "/images/heritage-statue.png",
      summary: "Articles, essays, stories and poems from the hills.", action: "Read writings", href: "/writings",
      lead: writings.length ? "The latest writing published by PAHAD." : "Articles and poems will appear here as PAHAD publishes them.",
      items: writings.length
        ? writings.map((p) => ({ heading: p.title, text: clip(p.excerpt || p.category || ""), action: "Read", href: `${POST_TYPE_PATH.writing}/${p.slug}` }))
        : [{ heading: "Share your writing", text: "Send PAHAD your article, story or poem.", action: "Contact PAHAD", href: "/contact" }],
    },
  ];

  return (
    <Landing
      slides={slides}
      destinations={destinations}
      birthdays={birthdays.map((b) => ({ id: b.id, name: b.name, role: b.role, month: b.month, day: b.day }))}
      fullName={site.fullName}
    />
  );
}
