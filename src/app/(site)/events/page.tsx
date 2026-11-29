import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getModule, getUpcomingEvents } from "@/lib/data";
import { limited, visibleSections, type ModuleSection } from "@/lib/modules";
import { site } from "@/lib/site";
import { GridSkeleton, MembersOnlyGrid } from "@/components/site/posts";
import { EmptyState, PageHero, PostCard, SectionHeading } from "@/components/site/ui";
import { pageMetadata } from "@/lib/seo";
import { PageFeatures } from "@/components/site/PageFeatures";

export const metadata: Metadata = pageMetadata({
  title: "Events",
  description: "Community conversations, learning sessions, public programmes and activities connected with PAHAD.",
  path: "/events",
});

/** The standalone Events page. Sections are arranged in Admin → Events Page; events are added in Content → Event. */
async function EventSections() {
  const [config, { today, upcoming: all, past }] = await Promise.all([getModule("events"), getUpcomingEvents()]);
  const upcoming = all.filter((e) => !today.includes(e));
  const grid = (posts: typeof all) => <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{posts.map((e) => <PostCard key={e.id} post={e} />)}</div>;

  const render = (s: ModuleSection) => {
    switch (s.key) {
      case "today":
        return today.length ? (
          <section key={s.key} className="container-page pt-16">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} />
            {grid(today)}
          </section>
        ) : null;
      case "upcoming":
        return (
          <section key={s.key} className="container-page pt-16">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} />
            {upcoming.length ? grid(limited(upcoming, s)) : (
              <div className="mt-8">
                <EmptyState title="No upcoming events announced yet">
                  Event details are published once dates, venues and organisers are confirmed.{" "}
                  <a href={site.whatsappChannel} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal underline">Follow the WhatsApp channel</a> to hear first.
                </EmptyState>
              </div>
            )}
          </section>
        );
      case "members":
        return <Suspense key={s.key} fallback={null}><div className="container-page"><MembersOnlyGrid type="event" /></div></Suspense>;
      case "featured":
        return <div key={s.key} className="mt-16"><PageFeatures page="events" /></div>;
      case "past":
        return past.length ? (
          <section key={s.key} className="container-page pt-16">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} />
            {grid(limited(past, s))}
          </section>
        ) : null;
      case "note":
        return <div key={s.key} className="container-page pt-12"><p className="rounded-2xl bg-sand p-5 text-sm text-muted">{s.title}</p></div>;
      default:
        return null;
    }
  };
  return <>{visibleSections(config).map(render)}</>;
}

export default function EventsPage() {
  return (
    <>
      <PageHero eyebrow="Events" title="Meet, learn and take part." page="events"
        intro="A shared calendar for community conversations, learning sessions, workshops and public programmes connected with PAHAD.">
        <Link href="/get-involved" className="btn btn-accent">Propose an event</Link>
      </PageHero>
      <div className="pb-16">
        <Suspense fallback={<div className="container-page py-16"><GridSkeleton /></div>}>
          <EventSections />
        </Suspense>
      </div>
    </>
  );
}
