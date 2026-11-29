"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type LibraryItem = { id: string; title: string; excerpt: string; category: string; href: string; date: string; file: boolean };

/** TATWA Library: search and filter PAHAD's research and resources by topic. */
export function LibraryBrowser({ items }: { items: LibraryItem[] }) {
  const topics = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean))).sort()], [items]);
  const [topic, setTopic] = useState("All");
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter((i) => (topic === "All" || i.category === topic)
    && words.every((w) => `${i.title} ${i.excerpt} ${i.category}`.toLowerCase().includes(w)));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search the library</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reports, studies and resources…" className="field pl-11" />
        </label>
        <p className="text-sm text-muted" aria-live="polite">{shown.length} of {items.length}</p>
      </div>
      {topics.length > 2 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Topics">
          {topics.map((t) => (
            <button key={t} type="button" onClick={() => setTopic(t)} aria-pressed={topic === t}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition-colors", topic === t ? "bg-teal text-white ring-teal" : "bg-white text-teal ring-line hover:ring-teal")}>
              {t}
            </button>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {shown.map((i) => (
            <li key={i.id}>
              <Link href={i.href} className="flex gap-4 p-5 hover:bg-sand/60 sm:p-6">
                <FileText className="mt-1 h-5 w-5 shrink-0 text-coral-700" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-lg font-medium text-teal">{i.title}</span>
                  {i.excerpt && <span className="mt-1 line-clamp-2 block text-[15px] text-muted">{i.excerpt}</span>}
                  <span className="mt-2 block text-xs font-semibold uppercase tracking-wide text-muted">{[i.category, i.date, i.file ? "Download available" : ""].filter(Boolean).join(" · ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-[var(--radius-card)] border border-dashed border-sage bg-sand/60 p-8 text-center text-muted">
          {items.length ? "Nothing matches your search. Try other words or another topic." : "Reports, publications and learning resources will be added here as they are prepared and approved."}
        </p>
      )}
    </div>
  );
}
