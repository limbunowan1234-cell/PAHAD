import type { Metadata } from "next";
import { Suspense } from "react";
import { Landing } from "@/components/landing/Landing";
import { MembersCorner } from "@/components/landing/MembersCorner";
import { getFilmsPage, getHeroOverride, getLandingConfig, getMenu, getPageVideos, getSiteImages } from "@/lib/data";
import { visibleMenu } from "@/lib/menu";
import { HERO_PAGES, heroSettingId, type HeroKey } from "@/lib/heroes";
import { HERO, isCandidate, type LandingSlide } from "@/lib/landing";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${site.name}: ${site.fullName}`, path: "/" }),
  // Keep the root layout's full "PAHAD | People. Knowledge. Action." title on the home page.
  title: { absolute: `${site.name} | ${site.tagline}` },
};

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

/** Home page: Hero slides, categories and footer links all come from Admin → Home Page. */
export default async function HomePage() {
  const [config, images, homeHero, homeVideos, menu, films] = await Promise.all([getLandingConfig(), getSiteImages(), getHeroOverride("home"), getPageVideos("home"), getMenu(), getFilmsPage()]);
  const videoIds = [homeHero.video, ...homeVideos.map((v) => v.youtube_id)].filter((v, i, a): v is string => Boolean(v) && a.indexOf(v) === i).slice(0, 2);
  const slides = (config.slides ?? builtInSlides(images, homeHero, videoIds)).filter((sl) => isCandidate(sl, config.at));

  return (
    <Landing
      corner={<Suspense fallback={null}><MembersCorner /></Suspense>}
      slides={slides}
      renderedAt={config.at}
      categories={config.categories.filter((c) => !c.hidden)}
      menu={visibleMenu(menu, films.title)}
      explore={config.explore}
      footerLinks={config.footer}
      asset={config.asset}
      fullName={site.fullName}
    />
  );
}
