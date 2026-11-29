import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LibraryBrowser } from "@/components/site/LibraryBrowser";
import { MembersOnlyGrid } from "@/components/site/posts";
import { PageHero } from "@/components/site/ui";
import { getPublishedPosts } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "TATWA Library · Research & Knowledge",
  description: "TATWA is PAHAD's research and knowledge library: reports, studies, documentation and learning resources from the Darjeeling and Kalimpong hills.",
  path: "/tatwa",
});

const SHELVES = [
  ["Research", "Studies that clarify local conditions, challenges and opportunities."],
  ["Documentation", "Records, stories and community memory, kept and shared."],
  ["Learning", "Guides and materials anyone can use in their own work."],
];

/** TATWA Library: the standalone page for the "Research & Knowledge" space on the home page. */
export default async function TatwaPage() {
  const resources = await getPublishedPosts("resource");
  const items = resources.map((p) => ({
    id: p.id, title: p.title, excerpt: p.excerpt, category: p.category,
    href: `${POST_TYPE_PATH.resource}/${p.slug}`, date: formatDate(p.published_at || p.created_at), file: Boolean(p.file_url),
  }));

  return (
    <>
      <PageHero page="tatwa" eyebrow="TATWA Library · Research & Knowledge" title="The essence of what we learn, kept for everyone."
        intro="Tatwa means essence. This library holds PAHAD's research, reports, documentation and learning materials, free to read and share." />
      <section className="container-page grid gap-6 py-14 md:grid-cols-3">
        {SHELVES.map(([t, d], i) => (
          <div key={t} className="rounded-[var(--radius-card)] border border-line p-6">
            <span className="text-sm font-bold text-coral-700">0{i + 1}</span>
            <h2 className="mt-2 text-2xl font-medium text-teal">{t}</h2>
            <p className="mt-2 leading-relaxed text-muted">{d}</p>
          </div>
        ))}
      </section>
      <section className="bg-sand py-16">
        <div className="container-page">
          <h2 className="mb-6 text-3xl font-medium text-teal">Browse the library</h2>
          <LibraryBrowser items={items} />
          <Suspense fallback={null}>
            <MembersOnlyGrid type="resource" />
          </Suspense>
          <div className="mt-12 rounded-[var(--radius-card)] bg-teal p-8 text-white sm:flex sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-medium">Have research or local knowledge to share?</h2>
              <p className="mt-2 text-white/85">Send it to PAHAD. Community knowledge shapes what we study and document.</p>
            </div>
            <Link href="/get-involved#share" className="btn btn-accent mt-6 sm:mt-0">Share your idea</Link>
          </div>
        </div>
      </section>
    </>
  );
}
