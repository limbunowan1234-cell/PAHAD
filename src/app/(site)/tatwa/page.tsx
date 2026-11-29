import type { Metadata } from "next";
import Link from "next/link";
import { Cormorant_Garamond } from "next/font/google";
import { Suspense } from "react";
import { PageFeatures } from "@/components/site/PageFeatures";
import { MembersOnlyGrid } from "@/components/site/posts";
import { TatwaCatalog, type Book } from "@/components/site/TatwaCatalog";
import { getModule, getPublishedPosts } from "@/lib/data";
import { visibleSections, type ModuleSection } from "@/lib/modules";
import { pageMetadata } from "@/lib/seo";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = pageMetadata({
  title: "TATWA Library · Articles, Poetry & Research",
  description: "TATWA is PAHAD's library of written content: articles, poetry, essays, research and resources from the Darjeeling and Kalimpong hills.",
  path: "/tatwa",
});

const CATALOG = new Set(["catalog", "pillars", "list"]);

/** TATWA: every piece of written content as a revolving book catalog. Arranged in Admin → TATWA. */
export default async function TatwaPage() {
  const [config, writings, resources] = await Promise.all([getModule("tatwa"), getPublishedPosts("writing"), getPublishedPosts("resource")]);
  const all = [...writings, ...resources].sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));
  const books: Book[] = all.map((p) => ({
    id: p.id, title: p.title, author: p.author_name, category: p.category, kind: p.type === "writing" ? "Articles & poetry" : "Research & resources",
    excerpt: p.excerpt, href: `${POST_TYPE_PATH[p.type]}/${p.slug}`, file: p.file_url, cover: p.cover, date: formatDate(p.published_at || p.created_at),
  }));
  const sections = visibleSections(config);
  const catalog = sections.filter((s) => CATALOG.has(s.key));

  const render = (s: ModuleSection) => {
    switch (s.key) {
      case "members":
        return (
          <Suspense key={s.key} fallback={null}>
            <section className="py-4"><div className="container-page"><MembersOnlyGrid type="resource" /><MembersOnlyGrid type="writing" /></div></section>
          </Suspense>
        );
      case "featured":
        return <PageFeatures key={s.key} page="tatwa" />;
      case "share":
        return (
          <section key={s.key} className="container-page py-16">
            <div className="rounded-[var(--radius-card)] bg-[#111] p-8 text-white sm:flex sm:items-center sm:justify-between">
              <div>
                {s.eyebrow && <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">{s.eyebrow}</p>}
                <h2 className="mt-1 text-2xl font-medium">{s.title}</h2>
                <p className="mt-2 text-white/75">Send PAHAD your article, poem, story or research. Community knowledge shapes what we publish.</p>
              </div>
              <Link href="/contact" className="btn mt-6 shrink-0 bg-white text-[#111] hover:bg-white/90 sm:mt-0">Send your work</Link>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className={cormorant.variable}>
      {!catalog.some((s) => s.key === "catalog") && <h1 className="sr-only">TATWA Library</h1>}
      {catalog.length > 0 && <TatwaCatalog books={books} sections={catalog} />}
      {sections.filter((s) => !CATALOG.has(s.key)).map(render)}
    </div>
  );
}
