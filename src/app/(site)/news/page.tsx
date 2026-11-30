import type { Metadata } from "next";
import { Suspense } from "react";
import { GridSkeleton, PostGrid, MembersOnlyGrid } from "@/components/site/posts";
import { PageHero } from "@/components/site/ui";
import { pageMetadata } from "@/lib/seo";
import { PageFeatures } from "@/components/site/PageFeatures";
import { KhabarNews, KhabarNewsSkeleton } from "@/components/site/KhabarNews";

export const metadata: Metadata = pageMetadata({
  title: "News & Stories",
  description:
    "PAHAD announcements, programme updates and community stories.",
  path: "/news",
});

export default function NewsPage() {
  return (
    <>
      <PageHero
        page="news"
        eyebrow="News & media"
        title="Stories, announcements and updates."
        intro="Official PAHAD announcements, programme updates and community stories. Only verified information is published as an official update."
      />
      <section className="container-page py-16">
        <Suspense fallback={<GridSkeleton />}>
          <PostGrid type="news" emptyTitle="No news yet" emptyText="Announcements and stories will appear here." />
        </Suspense>
        <Suspense fallback={null}>
          <MembersOnlyGrid type="news" />
        </Suspense>
      </section>
      <Suspense fallback={<KhabarNewsSkeleton />}>
        <KhabarNews limit={24} />
      </Suspense>
      <PageFeatures page="news" />
    </>
  );
}
