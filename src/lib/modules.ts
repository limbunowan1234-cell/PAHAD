// Page modules: FRAME (media), TATWA (written content) and Events. Each page is a list of sections the
// dashboard can reorder, rename, show or hide, and limit (Admin → FRAME / TATWA / Events).
// Banner photo and wording stay in Admin → Page Banners; featured posts and videos in Admin → Featured / Videos.

export const MODULE_KEYS = ["frame", "tatwa", "events"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export type ModuleSection = { key: string; eyebrow: string; title: string; hidden: boolean; limit: number };
export type ModuleConfig = { sections: ModuleSection[] };

type SectionDef = { key: string; eyebrow: string; title: string; help: string; limit?: number; hidden?: boolean };

export const MODULES: Record<ModuleKey, { label: string; path: string; about: string; sections: SectionDef[] }> = {
  frame: {
    label: "FRAME",
    path: "/frame",
    about: "FRAME is PAHAD's media page: a streaming-style showcase of every film and video, plus news and photos, at pahad.org/frame. Set each video's category, maker and poster in Videos.",
    sections: [
      { key: "hero", eyebrow: "FRAME Original", title: "Featured", help: "The big player at the top. Shows videos ticked \"Feature in the FRAME hero\" in Videos (or the newest ones)." },
      { key: "showcase", eyebrow: "", title: "Featured showcase", help: "A strip of posters under the hero. Click one to show it in the hero." },
      { key: "contributors", eyebrow: "Creator ecosystem", title: "Browse by contributor", help: "Every video, filterable by who made it (FRAME, producers, creators, individuals, companies, students). 0 = show all.", limit: 0 },
      { key: "rows", eyebrow: "", title: "Rows by category", help: "Webseries & short films, documentaries & teasers, music videos / slam poetry / comedy. The title here is not shown; each row has its own." },
      { key: "news", eyebrow: "Latest", title: "News & stories", help: "Published news posts (Content → News).", limit: 6 },
      { key: "photos", eyebrow: "Photos", title: "Moments from our journey", help: "Photos from the Gallery module.", limit: 12 },
      { key: "featured", eyebrow: "Featured", title: "Highlights", help: "Posts and videos placed on FRAME in Featured or Videos." },
    ],
  },
  tatwa: {
    label: "TATWA",
    path: "/tatwa",
    about: "TATWA is PAHAD's library of written content: articles, poetry, essays, research and resources, searchable at pahad.org/tatwa.",
    sections: [
      { key: "catalog", eyebrow: "P · A · H · A · D — TATWA Research & Knowledge Archive", title: "TATWA Research & Knowledge Catalog", help: "The revolving shelf of book covers, the heading, search and topic filters. Every published Article, Poem and Research / Resource post. 0 = all on the shelf.", limit: 0 },
      { key: "pillars", eyebrow: "", title: "What you'll find", help: "Three short columns: articles & poetry, research, resources." },
      { key: "list", eyebrow: "Browse", title: "Everything in the library", help: "A plain list of every item, following the search and filters above." },
      { key: "members", eyebrow: "Members", title: "For members", help: "Members Only resources, shown to signed-in members." },
      { key: "featured", eyebrow: "Featured", title: "Highlights", help: "Posts placed on TATWA in Featured." },
      { key: "share", eyebrow: "Contribute", title: "Have writing or research to share?", help: "A box inviting people to send their work." },
    ],
  },
  events: {
    label: "Events",
    path: "/events",
    about: "The standalone Events page at pahad.org/events: a 3D carousel of today's and upcoming events, with filters. PAHAD events are added in Content → Event; community events come from verified PAHAD+ posts.",
    sections: [
      { key: "stage", eyebrow: "", title: "Community Events", help: "The title is shown at the top of the page next to the PAHAD logo. The 3D event carousel (coverflow, arc fan or depth stack) with filters. Shows today's and upcoming events." },
      { key: "community", eyebrow: "", title: "Include PAHAD+ community events", help: "Tick Show to add verified PAHAD+ events to the carousel under \"Community\". This section has nothing of its own to show." },
      { key: "suggest", eyebrow: "Visitors", title: "Suggest an event or activity", help: "A short form anyone can use to suggest an event. Suggestions arrive in Messages as \"Event suggestion\"." },
      { key: "members", eyebrow: "Members", title: "Members' events", help: "Members Only events, shown to signed-in members." },
      { key: "featured", eyebrow: "Featured", title: "Highlights", help: "Posts and videos placed on Events in Featured or Videos." },
      { key: "past", eyebrow: "Archive", title: "Past events", help: "Earlier events. 0 = show all.", limit: 12 },
      { key: "note", eyebrow: "", title: "Check each event announcement for eligibility, venue, timing and registration instructions.", help: "A short note at the bottom (the title is the note's text)." },
    ],
  },
};

export const moduleSetting = (key: ModuleKey) => `module:${key}`;
export const isModuleKey = (k: string): k is ModuleKey => (MODULE_KEYS as readonly string[]).includes(k);
export const sectionHelp = (key: ModuleKey, section: string) => MODULES[key].sections.find((s) => s.key === section)?.help ?? "";
export const hasLimit = (key: ModuleKey, section: string) => MODULES[key].sections.find((s) => s.key === section)?.limit !== undefined;

const text = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const defaults = (key: ModuleKey): ModuleSection[] =>
  MODULES[key].sections.map((d) => ({ key: d.key, eyebrow: d.eyebrow, title: d.title, hidden: Boolean(d.hidden), limit: d.limit ?? 0 }));

/** Saved order and wording, with unknown sections dropped and new built-in sections added at the end. */
export function parseModule(key: ModuleKey, value: string | undefined | null): ModuleConfig {
  const base = defaults(key);
  let saved: unknown;
  try {
    saved = JSON.parse(value || "null");
  } catch {
    saved = null;
  }
  const list = Array.isArray((saved as ModuleConfig | null)?.sections) ? (saved as ModuleConfig).sections : [];
  const out: ModuleSection[] = [];
  for (const raw of list) {
    const d = base.find((b) => b.key === (raw as ModuleSection)?.key);
    if (!d || out.some((o) => o.key === d.key)) continue;
    const r = raw as Partial<ModuleSection>;
    out.push({
      key: d.key,
      eyebrow: r.eyebrow === undefined ? d.eyebrow : text(r.eyebrow, 60),
      title: text(r.title, 200) || d.title,
      hidden: r.hidden === true,
      limit: Math.max(0, Math.min(200, Math.round(Number(r.limit) || 0))),
    });
  }
  for (const d of base) if (!out.some((o) => o.key === d.key)) out.push(d);
  return { sections: out };
}

/** Visible sections, in order. */
export const visibleSections = (c: ModuleConfig) => c.sections.filter((s) => !s.hidden);
/** Apply a section's limit (0 = all). */
export const limited = <T,>(items: T[], s: ModuleSection) => (s.limit > 0 ? items.slice(0, s.limit) : items);
