import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GridSkeleton, MembersOnlyGrid, PostGrid } from "@/components/site/posts";
import { PageHero } from "@/components/site/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Articles & Poetry",
  description: "Articles, essays, stories and poems by PAHAD members and writers from the Darjeeling and Kalimpong hills.",
  path: "/writings",
});

export default function WritingsPage() {
  return (
    <>
      <PageHero
        page="writings"
        eyebrow="Articles & poetry"
        title="Writing from the hills."
        intro="Articles, essays, stories and poems by PAHAD members and writers from our communities."
      />
      <section className="container-page py-16">
        <Suspense fallback={<GridSkeleton />}>
          <PostGrid type="writing" emptyTitle="Nothing published yet" emptyText="Articles and poems will appear here as PAHAD publishes them." />
        </Suspense>
        <Suspense fallback={null}>
          <MembersOnlyGrid type="writing" />
        </Suspense>
        <div className="mt-14 rounded-[var(--radius-card)] bg-sand p-8 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-medium text-teal">Have something to share?</h2>
            <p className="mt-2 text-muted">Send PAHAD your article, story or poem. Writing is reviewed before it is published.</p>
          </div>
          <Link href="/contact" className="btn btn-primary mt-6 sm:mt-0">Send your writing</Link>
        </div>
      </section>
    </>
  );
}
