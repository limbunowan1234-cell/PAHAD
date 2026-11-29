"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type LibraryItem = { id: string; title: string; excerpt: string; category: string; kind: string; href: string; date: string; file: boolean };

/** TATWA Library: search PAHAD's written content and filter it by type and topic. */
export function LibraryBrowser({ items }: { items: LibraryItem[] }) {
  const topics = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category).filter(Boolean))).sort()], [items]);
  const kinds = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.kind)))], [items]);
  const [kind, setKind] = useState("All");
  const [topic, setTopic] = useState("All");
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter((i) => (kind === "All" || i.kind === kind) && (topic === "All" || i.category === topic)
    && words.every((w) => `${i.title} ${i.excerpt} ${i.category}`.toLowerCase().includes(w)));

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search the library</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles, poems, research…" className="field pl-11" />
        </label>
        <p className="text-sm text-muted" aria-live="polite">{shown.length} of {items.length}</p>
      </div>
      {kinds.length > 2 && <Chips label="Type" list={kinds} value={kind} onChange={setKind} />}
      {topics.length > 2 && <Chips label="Topic" list={topics} value={topic} onChange={setTopic} subtle />}
      {shown.length ? (
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
          {shown.map((i) => (
            <li key={i.id}>
              <Link href={i.href} className="flex gap-4 p-5 hover:bg-sand/60 sm:p-6">
                <FileText className="mt-1 h-5 w-5 shrink-0 text-coral-700" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-lg font-medium text-teal">{i.title}</span>
                  {i.excerpt && <span className="mt-1 line-clamp-2 block text-[15px] text-muted">{i.excerpt}</span>}
                  <span className="mt-2 block text-xs font-semibold uppercase tracking-wide text-muted">{[i.kind, i.category, i.date, i.file ? "Download available" : ""].filter(Boolean).join(" · ")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-[var(--radius-card)] border border-dashed border-sage bg-sand/60 p-8 text-center text-muted">
          {items.length ? "Nothing matches your search. Try other words or another topic." : "Articles, poems, research and resources will appear here as PAHAD publishes them."}
        </p>
      )}
    </div>
  );
}

function Chips({ label, list, value, onChange, subtle }: { label: string; list: string[]; value: string; onChange: (v: string) => void; subtle?: boolean }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="mr-1 text-xs font-bold uppercase tracking-[0.14em] text-muted">{label}</span>
      {list.map((t) => (
        <button key={t} type="button" onClick={() => onChange(t)} aria-pressed={value === t}
          className={cn("rounded-full px-4 py-1.5 text-sm font-semibold ring-1 transition-colors", value === t ? "bg-teal text-white ring-teal" : "bg-white text-teal ring-line hover:ring-teal", subtle && value !== t && "text-muted")}>
          {t}
        </button>
      ))}
    </div>
  );
}
