import type { Metadata } from "next";
import { Suspense } from "react";
import { EventsCoverflow, type StageEvent } from "@/components/site/EventsCoverflow";
import { EventSuggestForm } from "@/components/site/forms";
import { GridSkeleton, MembersOnlyGrid } from "@/components/site/posts";
import { PageFeatures } from "@/components/site/PageFeatures";
import { PostCard, SectionHeading } from "@/components/site/ui";
import { getModule, getUpcomingEvents } from "@/lib/data";
import { limited, visibleSections, type ModuleSection } from "@/lib/modules";
import { getLivePlusPosts, isVerifiedPlus } from "@/lib/plus/posts";
import { pageMetadata } from "@/lib/seo";
import { POST_TYPE_PATH } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "Events",
  description: "Community conversations, learning sessions, public programmes and activities connected with PAHAD.",
  path: "/events",
});

const timeIst = (iso: string) => (iso.includes("T") ? new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }) : "");

/** The standalone Events page: a 3D event carousel, then past events and more. Arranged in Admin → Events Page. */
async function EventSections() {
  const [config, { today, upcoming, past }] = await Promise.all([getModule("events"), getUpcomingEvents()]);
  const sections = visibleSections(config);
  const withCommunity = sections.some((s) => s.key === "community");
  const plus = withCommunity ? (await getLivePlusPosts()).filter((p) => p.hub === "events" && isVerifiedPlus(p)) : [];

  const stage: StageEvent[] = [
    ...[...today, ...upcoming.filter((e) => !today.includes(e))].map((e): StageEvent => ({
      id: e.id, title: e.title, section: "pahad", category: e.category, location: e.location, date: e.event_date, time: "",
      summary: e.excerpt, image: e.cover, href: `${POST_TYPE_PATH.event}/${e.slug}`, fee: "",
    })),
    ...plus.map((p): StageEvent => ({
      id: `plus-${p.id}`, title: p.title, section: "community", category: p.kind || "Community", location: p.locality || p.region, date: p.starts_at.slice(0, 10),
      time: timeIst(p.starts_at), summary: p.summary, image: p.image, href: `/plus/${p.id}`, fee: p.price > 0 ? `₹${p.price}` : "Free",
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const pastShown = sections.some((s) => s.key === "past");

  const render = (s: ModuleSection) => {
    switch (s.key) {
      case "stage":
        return <EventsCoverflow key={s.key} events={stage} eyebrow={s.eyebrow} title={s.title} pastCount={pastShown ? past.length : 0} />;
      case "suggest":
        return (
          <section key={s.key} id="suggest" className="container-page scroll-mt-6 pt-16">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} />
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
              <div className="rounded-[var(--radius-card)] border border-line bg-white p-6 sm:p-8"><EventSuggestForm /></div>
              <aside className="rounded-[var(--radius-card)] bg-sand p-6 sm:p-8">
                <h3 className="font-display text-xl text-teal">What happens next</h3>
                <ol className="mt-4 space-y-4 text-sm">
                  {[
                    ["Send your idea", "A clean-up drive, a workshop, a cultural evening: anything that brings people together."],
                    ["PAHAD reviews it", "Our team reads every suggestion and may contact you to plan it together."],
                    ["It appears here", "Once dates, venue and organisers are confirmed, the event is announced on this page."],
                  ].map(([t, d], n) => (
                    <li key={t} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal text-xs font-bold text-white">{n + 1}</span>
                      <span><span className="block font-semibold text-ink">{t}</span><span className="text-muted">{d}</span></span>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>
          </section>
        );
      case "members":
        return <Suspense key={s.key} fallback={null}><div className="container-page pt-12 empty:hidden"><MembersOnlyGrid type="event" /></div></Suspense>;
      case "featured":
        return <div key={s.key} className="mt-12 empty:hidden"><PageFeatures page="events" /></div>;
      case "past":
        return past.length ? (
          <section key={s.key} id="past" className="container-page scroll-mt-6 pt-16">
            <SectionHeading eyebrow={s.eyebrow} title={s.title} />
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{limited(past, s).map((e) => <PostCard key={e.id} post={e} />)}</div>
          </section>
        ) : null;
      case "note":
        return <div key={s.key} className="container-page pt-12"><p className="rounded-2xl bg-sand p-5 text-sm text-muted">{s.title}</p></div>;
      default:
        return null;
    }
  };
  return <>{sections.map(render)}</>;
}

export default function EventsPage() {
  return (
    <div className="pb-16">
      <h1 className="sr-only">Events</h1>
      <Suspense fallback={<div className="container-page py-16"><GridSkeleton /></div>}>
        <EventSections />
      </Suspense>
    </div>
  );
}
