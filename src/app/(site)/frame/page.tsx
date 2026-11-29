import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { EmptyState, PageHero, PostCard, SectionHeading, TextLink } from "@/components/site/ui";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import { getFilmVideos, getMedia, getPublishedPosts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "FRAME · PAHAD Media",
  description: "FRAME is PAHAD's media space: news and stories, films and documentaries, photos and writing from the Darjeeling and Kalimpong hills.",
  path: "/frame",
});

const SECTIONS = [
  { href: "#news", label: "News & stories" },
  { href: "#films", label: "Films" },
  { href: "#photos", label: "Photos" },
  { href: "/writings", label: "Articles & poetry" },
  { href: "/events", label: "Events" },
];

/** FRAME: one standalone page for all of PAHAD's media (the "Media" space on the home page). */
export default async function FramePage() {
  const [news, films, media] = await Promise.all([getPublishedPosts("news", 6), getFilmVideos(), getMedia()]);
  const photos = media.slice(0, 12);

  return (
    <>
      <PageHero page="frame" eyebrow="FRAME · PAHAD Media" title="Our hills, in frame." intro="News, films, photos and stories from PAHAD and the communities of the Darjeeling and Kalimpong hills, the Terai and the Dooars.">
        {SECTIONS.map((s) => <Link key={s.href} href={s.href} className="btn btn-outline">{s.label}</Link>)}
      </PageHero>

      <section id="news" className="container-page scroll-mt-28 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Latest" title="News & stories" />
          <TextLink href="/news">All news</TextLink>
        </div>
        <div className="mt-10">
          {news.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{news.map((p) => <PostCard key={p.id} post={p} />)}</div>
          ) : (
            <EmptyState title="No news yet">Announcements and stories will appear here.</EmptyState>
          )}
        </div>
      </section>

      <section id="films" className="scroll-mt-28 bg-sand py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading eyebrow="Watch" title="Films & documentaries" />
            {films.length > 4 && <TextLink href="/films">All films</TextLink>}
          </div>
          <div className="mt-10">
            {films.length ? (
              <ul className="grid gap-10 md:grid-cols-2">
                {films.slice(0, 4).map((v) => (
                  <li key={v.id}>
                    <VideoPlayer id={v.youtube_id} title={v.title} />
                    <h3 className="mt-4 text-xl font-medium text-teal">{v.title}</h3>
                    {v.description && <p className="mt-1 line-clamp-2 text-muted">{v.description}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No films yet">Films and documentaries will appear here as they are added.</EmptyState>
            )}
          </div>
        </div>
      </section>

      <section id="photos" className="container-page scroll-mt-28 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Photos" title="Moments from our journey" />
          {media.length > photos.length && <TextLink href="/gallery">Full gallery</TextLink>}
        </div>
        <div className="mt-10">
          {photos.length ? <GalleryGrid items={photos} /> : <EmptyState title="No photos yet">Photos will appear here as they are added.</EmptyState>}
        </div>
      </section>

      <section className="container-page pb-20">
        <div className="grid gap-5 rounded-[var(--radius-card)] bg-sand p-6 sm:grid-cols-2 sm:p-8">
          <p className="eyebrow sm:col-span-2">Media partners</p>
          <a href="https://gorkhatv.site" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line hover:ring-teal">
            <span className="flex h-14 w-24 items-center justify-center rounded-xl bg-teal-950 p-2">
              <Image src="/partners/gorkhatv.png" alt="" width={90} height={17} className="h-auto w-full" />
            </span>
            <span>
              <span className="block font-display text-lg text-teal">Gorkha TV</span>
              <span className="text-sm text-muted">Video and creators from the hills</span>
            </span>
          </a>
          <a href="https://khabardarjeeling.in" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line hover:ring-teal">
            <Image src="/partners/khabar-darjeeling.jpg" alt="" width={56} height={56} className="h-14 w-14 rounded-full" />
            <span>
              <span className="block font-display text-lg text-teal">Khabar Darjeeling</span>
              <span className="text-sm text-muted">Regional news from Darjeeling and beyond</span>
            </span>
          </a>
        </div>
      </section>
    </>
  );
}
