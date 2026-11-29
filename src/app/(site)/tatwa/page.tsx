import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LibraryBrowser, type LibraryItem } from "@/components/site/LibraryBrowser";
import { PageFeatures } from "@/components/site/PageFeatures";
import { MembersOnlyGrid } from "@/components/site/posts";
import { PageHero, SectionHeading } from "@/components/site/ui";
import { getModule, getPublishedPosts } from "@/lib/data";
import { limited, visibleSections, type ModuleSection } from "@/lib/modules";
import { pageMetadata } from "@/lib/seo";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "TATWA Library · Articles, Poetry & Research",
  description: "TATWA is PAHAD's library of written content: articles, poetry, essays, research and resources from the Darjeeling and Kalimpong hills.",
  path: "/tatwa",
});

const SHELVES = [
  ["Articles & poetry", "Essays, stories and poems by PAHAD members and writers from the hills."],
  ["Research", "Studies and reports that clarify local conditions, challenges and opportunities."],
  ["Resources", "Documentation and learning materials anyone can use in their own work."],
];

/** TATWA: every piece of written content in one searchable library. Sections are arranged in Admin → TATWA. */
export default async function TatwaPage() {
  const [config, writings, resources] = await Promise.all([getModule("tatwa"), getPublishedPosts("writing"), getPublishedPosts("resource")]);
  const all = [...writings, ...resources].sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));

  const render = (s: ModuleSection, i: number) => {
    const tinted = i % 2 === 1 ? "bg-sand" : "";
    switch (s.key) {
      case "shelves":
        return (
          <section key={s.key} className={`py-14 ${tinted}`}>
            <div className="container-page">
              <SectionHeading eyebrow={s.eyebrow} title={s.title} />
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {SHELVES.map(([t, d], n) => (
                  <div key={t} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
                    <span className="text-sm font-bold text-coral-700">0{n + 1}</span>
                    <h3 className="mt-2 text-2xl font-medium text-teal">{t}</h3>
                    <p className="mt-2 leading-relaxed text-muted">{d}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      case "library": {
        const items: LibraryItem[] = limited(all, s).map((p) => ({
          id: p.id, title: p.title, excerpt: p.excerpt, category: p.category, kind: p.type === "writing" ? "Articles & poetry" : "Research & resources",
          href: `${POST_TYPE_PATH[p.type]}/${p.slug}`, date: formatDate(p.published_at || p.created_at), file: Boolean(p.file_url),
        }));
        return (
          <section key={s.key} id="library" className={`scroll-mt-28 py-16 ${tinted}`}>
            <div className="container-page">
              <SectionHeading eyebrow={s.eyebrow} title={s.title} />
              <div className="mt-8"><LibraryBrowser items={items} /></div>
            </div>
          </section>
        );
      }
      case "members":
        return (
          <Suspense key={s.key} fallback={null}>
            <section className={`py-4 ${tinted}`}><div className="container-page"><MembersOnlyGrid type="resource" /><MembersOnlyGrid type="writing" /></div></section>
          </Suspense>
        );
      case "featured":
        return <PageFeatures key={s.key} page="tatwa" />;
      case "share":
        return (
          <section key={s.key} className="container-page py-16">
            <div className="rounded-[var(--radius-card)] bg-teal p-8 text-white sm:flex sm:items-center sm:justify-between">
              <div>
                {s.eyebrow && <p className="text-xs font-bold uppercase tracking-[0.18em] text-cream">{s.eyebrow}</p>}
                <h2 className="mt-1 text-2xl font-medium">{s.title}</h2>
                <p className="mt-2 text-white/85">Send PAHAD your article, poem, story or research. Community knowledge shapes what we publish.</p>
              </div>
              <Link href="/contact" className="btn btn-accent mt-6 shrink-0 sm:mt-0">Send your work</Link>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <PageHero page="tatwa" eyebrow="TATWA Library" title="The essence of what we write and learn."
        intro="Tatwa means essence. Every article, poem, essay, study and resource PAHAD publishes is kept here, free to read and share." />
      {visibleSections(config).map(render)}
    </>
  );
}
