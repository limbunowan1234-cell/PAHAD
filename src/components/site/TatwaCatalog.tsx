"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Download, Pause, Play, Search, X } from "lucide-react";
import type { ModuleSection } from "@/lib/modules";
import { BOOK_COVERS } from "./book-covers";
import { HomeMark } from "./HomeMark";
import s from "./tatwa.module.css";

export type Book = {
  id: string; title: string; author: string; category: string; kind: string; excerpt: string;
  href: string; file: string; cover: string; date: string;
};

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const hash = (str: string) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const art = (b: Book) => BOOK_COVERS[hash(b.id) % BOOK_COVERS.length];
const SCOPES = [["all", "All fields"], ["title", "Title"], ["author", "Author"], ["category", "Topic"]] as const;
type Scope = (typeof SCOPES)[number][0];

function Cover({ b, vol }: { b: Book; vol: string }) {
  const a = art(b);
  return (
    <span className={s.coverInner} style={{ background: a.bg, color: a.text }}>
      {b.cover
        // eslint-disable-next-line @next/next/no-img-element -- covers can come from any https address
        ? <img src={b.cover} alt="" className={s.coverImg} />
        : <span className={s.coverArt} dangerouslySetInnerHTML={{ __html: a.svg }} />}
      <span className={cx(s.coverText, b.cover && s.coverOnPhoto)}>
        <span className={s.coverTop}><span className={s.vol}>{vol}</span><span className={s.genre}>{b.category || b.kind}</span></span>
        <span className={s.coverBottom}><span className={s.coverTitle}>{b.title}</span>{b.author && <span className={s.coverAuthor}>{b.author}</span>}</span>
      </span>
    </span>
  );
}

/**
 * TATWA: every article, poem, study and resource as a revolving shelf of books, with search, topic filters
 * and a preview window. Content comes from Content (Article, Poem, Research / Resource); sections from Admin → TATWA.
 */
export function TatwaCatalog({ books, sections }: { books: Book[]; sections: ModuleSection[] }) {
  const [scope, setScope] = useState<Scope>("all");
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("All");
  const [dropdown, setDropdown] = useState(false);
  const [open, setOpen] = useState<number | null>(null); // index into `shown`
  const [revolving, setRevolving] = useState(true);

  const topics = useMemo(() => ["All", ...Array.from(new Set(books.map((b) => b.category || b.kind).filter(Boolean))).sort()], [books]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const field = (b: Book) => (scope === "title" ? b.title : scope === "author" ? b.author : scope === "category" ? `${b.category} ${b.kind}` : `${b.title} ${b.author} ${b.category} ${b.kind} ${b.excerpt}`).toLowerCase();
  const shown = books.filter((b) => (topic === "All" || (b.category || b.kind) === topic) && words.every((w) => field(b).includes(w)));

  const sec = (key: string) => sections.find((x) => x.key === key);
  const catalog = sec("catalog");
  const shelf = catalog && catalog.limit > 0 ? shown.slice(0, catalog.limit) : shown;

  // ---- the revolving wheel (positions are written straight to the DOM each frame)
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const angle = useRef(-Math.PI / 2);
  const hover = useRef(false);
  const drag = useRef({ on: false, moved: false, x: 0, start: 0 });
  // A few books look lonely on a big wheel: repeat them so the ring is full.
  const slots = useMemo(() => {
    if (!shelf.length) return [];
    const count = Math.max(shelf.length, Math.min(16, shelf.length * 4), 12);
    return Array.from({ length: count }, (_, i) => i % shelf.length);
  }, [shelf.length]);

  useEffect(() => {
    cards.current.length = slots.length;
    let raf = 0;
    let last = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (revolving && !reduced && !hover.current && !drag.current.on && open === null) angle.current += dt * 0.08;
      const el = stage.current;
      if (el) {
        const w = el.offsetWidth;
        const mobile = w < 640, tablet = w >= 640 && w < 1024;
        const cw = mobile ? 124 : tablet ? 172 : 212, ch = mobile ? 166 : tablet ? 228 : 280;
        const rx = mobile ? Math.max(w * 0.95, 420) : tablet ? Math.max(w * 0.88, 760) : Math.max(w * 0.82, 1080);
        const ry = mobile ? 380 : tablet ? 520 : 620;
        const cx0 = w / 2, cy0 = (mobile ? 16 : 22) + ch / 2 + ry;
        const n = cards.current.length;
        cards.current.forEach((card, i) => {
          if (!card) return;
          const th = angle.current + (i * Math.PI * 2) / n;
          const vis = Math.max(0, Math.min(1, (-Math.sin(th) - 0.12) / 0.45));
          card.style.width = `${cw}px`;
          card.style.height = `${ch}px`;
          card.style.left = `${cx0 + rx * Math.cos(th) - cw / 2}px`;
          card.style.top = `${cy0 + ry * Math.sin(th) - ch / 2}px`;
          card.style.transform = `rotate(${(th + Math.PI / 2) * (180 / Math.PI)}deg) scale(${0.92 + vis * 0.08})`;
          card.style.opacity = vis.toFixed(3);
          card.style.pointerEvents = vis > 0.25 ? "auto" : "none";
          card.tabIndex = vis > 0.6 ? 0 : -1;
          card.style.zIndex = String(Math.round(vis * 30));
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [revolving, open, slots.length]);

  const nudge = (d: number) => { angle.current += d; };
  const openBook = useCallback((b: Book) => { const i = shown.findIndex((x) => x.id === b.id); setOpen(i < 0 ? null : i); setDropdown(false); }, [shown]);
  /** The book nearest the top of the wheel: the "featured publication". */
  const featured = () => {
    const n = cards.current.length;
    if (!n) return;
    let best = 0, bestDiff = Infinity;
    for (let i = 0; i < n; i++) {
      const th = angle.current + (i * Math.PI * 2) / n + Math.PI / 2;
      const diff = Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    openBook(shelf[slots[best]]);
  };

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % shown.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + shown.length) % shown.length));
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, shown.length]);

  const book = open !== null ? shown[open] : undefined;
  const vol = (b: Book) => `${b.kind === "Articles & poetry" ? "Vol." : "No."} ${String(books.indexOf(b) + 1).padStart(2, "0")}`;

  const render = (x: ModuleSection) => {
    switch (x.key) {
      case "catalog":
        return (
          <div key="catalog">
            <div className={s.bar}>
              <span className={s.brandGroup}><HomeMark /><span className={s.divider} aria-hidden />
              <span className={s.brand}><span className={s.brandIcon}><BookOpen size={14} aria-hidden /></span>TATWA<span>.catalog</span></span></span>
              <div className={s.barTools}>
                <button type="button" className={s.pill} onClick={() => setRevolving((r) => !r)} aria-pressed={revolving}>
                  {revolving ? <Pause size={11} className={s.green} aria-hidden /> : <Play size={11} aria-hidden />} Revolving: {revolving ? "on" : "off"}
                </button>
                <button type="button" className={s.round} onClick={() => nudge(-0.28)} aria-label="Turn the shelf left"><ChevronLeft size={14} /></button>
                <button type="button" className={s.round} onClick={() => nudge(0.28)} aria-label="Turn the shelf right"><ChevronRight size={14} /></button>
                <Link href="/contact" className={s.dark}>Send your work</Link>
              </div>
            </div>

            <div
              ref={stage}
              className={s.stage}
              onPointerDown={(e) => { drag.current = { on: true, moved: false, x: e.clientX, start: angle.current }; }}
              onPointerMove={(e) => { const d = drag.current; if (!d.on) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 5) d.moved = true; angle.current = d.start + dx * (e.pointerType === "touch" ? 0.003 : 0.0022); }}
              onPointerUp={() => { drag.current.on = false; setTimeout(() => { drag.current.moved = false; }, 50); }}
              onPointerLeave={() => { drag.current.on = false; }}
              aria-label="Revolving shelf of books"
            >
              {slots.length === 0 && <p className={s.emptyShelf}>{books.length ? "No books match. Try other words or another topic." : "Articles, poems, research and resources will appear on this shelf as PAHAD publishes them."}</p>}
              {slots.map((bi, i) => {
                const b = shelf[bi];
                return (
                  <button key={`${b.id}-${i}`} ref={(el) => { cards.current[i] = el; }} type="button" className={s.book}
                    onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}
                    onFocus={() => { hover.current = true; }} onBlur={() => { hover.current = false; }}
                    onClick={(e) => { if (drag.current.moved) { e.preventDefault(); return; } openBook(b); }}
                    aria-label={`${b.title}${b.author ? ` by ${b.author}` : ""}`}>
                    <Cover b={b} vol={vol(b)} />
                  </button>
                );
              })}
            </div>

            <div className={s.intro}>
              {x.eyebrow && <p className={s.badge}><span className={s.dot} aria-hidden />{x.eyebrow}</p>}
              <h1 className={s.h1}>{x.title}</h1>
              <p className={s.lead}>Every article, poem, essay, study and resource PAHAD publishes, free to read and share. <em>Tatwa</em> means essence.</p>

              <div className={s.searchRow}>
                <label className={s.scope}>
                  <span className="sr-only">Search in</span>
                  <select value={scope} onChange={(e) => setScope(e.target.value as Scope)}>{SCOPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                </label>
                <div className={s.searchBox}>
                  <Search size={14} className={s.searchIcon} aria-hidden />
                  <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setDropdown(true); }} onFocus={() => setDropdown(true)}
                    onBlur={() => setTimeout(() => setDropdown(false), 150)} placeholder="Search by title, author or topic" aria-label="Search the library" />
                  {dropdown && words.length > 0 && (
                    <div className={s.results} role="listbox" aria-label="Matching books">
                      {shown.length ? shown.slice(0, 6).map((b) => (
                        <button key={b.id} type="button" role="option" aria-selected="false" className={s.result} onMouseDown={(e) => e.preventDefault()} onClick={() => openBook(b)}>
                          <span className={s.resultSwatch} style={{ background: art(b).bg }} aria-hidden />
                          <span><strong>{b.title}</strong><span>{[b.author, b.category || b.kind].filter(Boolean).join(" · ")}</span></span>
                        </button>
                      )) : <p className={s.noResult}>No matches for “{q}”.</p>}
                    </div>
                  )}
                </div>
              </div>
              {topics.length > 2 && (
                <div className={s.chips} role="group" aria-label="Topics">
                  {topics.map((t) => <button key={t} type="button" aria-pressed={topic === t} className={cx(s.chip, topic === t && s.chipOn)} onClick={() => setTopic(t)}>{t === "All" ? "All books" : t}</button>)}
                </div>
              )}
              {shelf.length > 0 && <button type="button" className={s.cta} onClick={featured}>Open featured publication <ArrowRight size={14} aria-hidden /></button>}
            </div>
          </div>
        );
      case "pillars":
        return (
          <div key="pillars" className={s.pillars}>
            {x.title && <h2 className="sr-only">{x.title}</h2>}
            {[["Articles & Poetry", "Essays, stories and poems by PAHAD members and writers from the hills."],
              ["Research & Reports", "Studies and reports that clarify local conditions, challenges and opportunities."],
              ["Resources", "Documentation and learning materials anyone can use in their own work."]].map(([t, d]) => (
              <div key={t}><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        );
      case "list":
        return (
          <section key="list" className={s.list} aria-labelledby="tatwa-list">
            {x.eyebrow && <p className={s.listEyebrow}>{x.eyebrow}</p>}
            <h2 id="tatwa-list" className={s.h2}>{x.title} <span>{shown.length}</span></h2>
            {shown.length ? (
              <ul className={s.rows}>
                {shown.map((b) => (
                  <li key={b.id}>
                    <button type="button" className={s.row} onClick={() => openBook(b)}>
                      <span className={s.rowSwatch} style={{ background: art(b).bg }} aria-hidden />
                      <span className={s.rowText}><strong>{b.title}</strong>{b.excerpt && <span>{b.excerpt}</span>}</span>
                      <span className={s.rowMeta}>{[b.category || b.kind, b.date].filter(Boolean).join(" · ")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className={s.none}>{books.length ? "Nothing matches your search. Try other words or another topic." : "Articles, poems, research and resources will appear here as PAHAD publishes them."}</p>}
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className={s.tatwa}>
      {sections.map(render)}

      {book && (
        <div className={s.modal} role="dialog" aria-modal="true" aria-label={book.title} onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}>
          <div className={s.modalCard}>
            <button type="button" className={s.close} onClick={() => setOpen(null)} aria-label="Close" autoFocus><X size={18} /></button>
            <div className={s.modalCover}><Cover b={book} vol={vol(book)} /></div>
            <div className={s.modalBody}>
              <p className={s.modalKind}>{[book.kind, book.category].filter(Boolean).join(" · ")}</p>
              <h2 className={s.modalTitle}>{book.title}</h2>
              <p className={s.modalBy}>{[book.author && `By ${book.author}`, book.date].filter(Boolean).join(" · ")}</p>
              {book.excerpt && <p className={s.dropCap}>{book.excerpt}</p>}
              <div className={s.modalActions}>
                <Link href={book.href} className={s.dark}>Read in full <ArrowRight size={14} aria-hidden /></Link>
                {book.file && <a href={book.file} target="_blank" rel="noopener noreferrer" className={s.pill}><Download size={13} aria-hidden /> Download</a>}
              </div>
              {shown.length > 1 && (
                <div className={s.modalNav}>
                  <button type="button" onClick={() => setOpen((i) => (i === null ? i : (i - 1 + shown.length) % shown.length))}><ChevronLeft size={14} aria-hidden /> Previous</button>
                  <span>{(open ?? 0) + 1} / {shown.length}</span>
                  <button type="button" onClick={() => setOpen((i) => (i === null ? i : (i + 1) % shown.length))}>Next <ChevronRight size={14} aria-hidden /></button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
