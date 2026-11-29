import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { PageFeatures } from "@/components/site/PageFeatures";
import { EmptyState, PageHero, PostCard, SectionHeading, TextLink } from "@/components/site/ui";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import { WatchOnYouTube } from "@/components/site/WatchOnYouTube";
import { getFilmVideos, getMedia, getModule, getPublishedPosts } from "@/lib/data";
import { limited, visibleSections, type ModuleSection } from "@/lib/modules";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "FRAME · PAHAD Media",
  description: "FRAME is PAHAD's media space: news and stories, films and documentaries, photos and writing from the Darjeeling and Kalimpong hills.",
  path: "/frame",
});

const ANCHOR: Record<string, string> = { news: "news", films: "films", photos: "photos" };

/** FRAME: the one page for all of PAHAD's media and videos. Sections are arranged in Admin → FRAME. */
export default async function FramePage() {
  const [config, news, films, media] = await Promise.all([getModule("frame"), getPublishedPosts("news"), getFilmVideos(), getMedia()]);
  const sections = visibleSections(config);
  const jump = sections.filter((s) => ANCHOR[s.key]);

  const render = (s: ModuleSection, i: number) => {
    const tinted = i % 2 === 1;
    const head = (more?: { href: string; label: string }) => (
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading eyebrow={s.eyebrow} title={s.title} />
        {more && <TextLink href={more.href}>{more.label}</TextLink>}
      </div>
    );
    const wrap = (body: React.ReactNode) => (
      <section key={s.key} id={ANCHOR[s.key]} className={`scroll-mt-28 py-16 ${tinted ? "bg-sand" : ""}`}>
        <div className="container-page">{body}</div>
      </section>
    );
    switch (s.key) {
      case "news": {
        const items = limited(news, s);
        return wrap(<>
          {head(news.length > items.length ? { href: "/news", label: "All news" } : undefined)}
          <div className="mt-10">
            {items.length ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PostCard key={p.id} post={p} />)}</div>
              : <EmptyState title="No news yet">Announcements and stories will appear here.</EmptyState>}
          </div>
        </>);
      }
      case "films": {
        const items = limited(films, s);
        return wrap(<>
          {head()}
          <div className="mt-10">
            {items.length ? (
              <ul className="grid gap-10 md:grid-cols-2">
                {items.map((v) => (
                  <li key={v.id} id={`film-${v.id}`} className="scroll-mt-28">
                    <VideoPlayer id={v.youtube_id} title={v.title} />
                    <h3 className="mt-4 text-xl font-medium text-teal">{v.title}</h3>
                    {v.description && <p className="mt-1 text-muted">{v.description}</p>}
                    <WatchOnYouTube id={v.youtube_id} title={v.title} />
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No films yet">Films and documentaries will appear here as they are added.</EmptyState>}
          </div>
        </>);
      }
      case "photos": {
        const items = limited(media, s);
        return wrap(<>
          {head(media.length > items.length ? { href: "/gallery", label: "Full gallery" } : undefined)}
          <div className="mt-10">{items.length ? <GalleryGrid items={items} /> : <EmptyState title="No photos yet">Photos will appear here as they are added.</EmptyState>}</div>
        </>);
      }
      case "featured":
        return <PageFeatures key={s.key} page="frame" />;
      case "partners":
        return wrap(<>
          {head()}
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            <a href="https://gorkhatv.site" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line hover:ring-teal">
              <span className="flex h-14 w-24 items-center justify-center rounded-xl bg-teal-950 p-2">
                <Image src="/partners/gorkhatv.png" alt="" width={90} height={17} className="h-auto w-full" />
              </span>
              <span><span className="block font-display text-lg text-teal">Gorkha TV</span><span className="text-sm text-muted">Video and creators from the hills</span></span>
            </a>
            <a href="https://khabardarjeeling.in" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line hover:ring-teal">
              <Image src="/partners/khabar-darjeeling.jpg" alt="" width={56} height={56} className="h-14 w-14 rounded-full" />
              <span><span className="block font-display text-lg text-teal">Khabar Darjeeling</span><span className="text-sm text-muted">Regional news from Darjeeling and beyond</span></span>
            </a>
          </div>
        </>);
      default:
        return null;
    }
  };

  return (
    <>
      <PageHero page="frame" eyebrow="FRAME · PAHAD Media" title="Our hills, in frame." intro="News, films, photos and stories from PAHAD and the communities of the Darjeeling and Kalimpong hills, the Terai and the Dooars.">
        {jump.map((s) => <Link key={s.key} href={`#${ANCHOR[s.key]}`} className="btn btn-outline">{s.title}</Link>)}
      </PageHero>
      {sections.map(render)}
    </>
  );
}
