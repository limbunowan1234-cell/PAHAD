"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Search, X } from "lucide-react";
import { FRAME_CATEGORIES, FRAME_CONTRIBUTORS, FRAME_ROWS } from "@/lib/frame";
import type { ModuleSection } from "@/lib/modules";
import { HomeMark } from "./HomeMark";
import s from "./frame.module.css";

export type FrameVideo = {
  id: string; youtubeId: string; title: string; description: string; category: string; contributor: string;
  credit: string; duration: string; year: string; poster: string; featured: boolean;
};

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const thumb = (v: FrameVideo, big = false) => v.poster || `https://i.ytimg.com/vi/${v.youtubeId}/${big ? "maxresdefault" : "hqdefault"}.jpg`;
/** maxresdefault doesn't exist for every video: fall back to hqdefault. */
const onThumbError = (v: FrameVideo) => (e: React.SyntheticEvent<HTMLImageElement>) => {
  const fallback = `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`;
  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
};
const meta = (v: FrameVideo) => [v.credit, v.year].filter(Boolean).join(" · ");

function Logo() {
  return (
    <span className={s.logo}>
      <svg viewBox="0 0 64 64" fill="none" aria-hidden>
        <rect x="10" y="10" width="32" height="32" rx="4" stroke="#fff" strokeWidth="4" />
        <rect x="22" y="22" width="32" height="32" rx="4" stroke="#D94E28" strokeWidth="4" />
        <circle cx="34.5" cy="34.5" r="4.5" fill="#fff" />
      </svg>
      <span>FRA<em>ME</em></span>
    </span>
  );
}

/**
 * FRAME: a streaming-style showcase of every PAHAD video. Hero player, featured posters, contributor filter
 * and category rows, all from Admin → Videos; section order and titles from Admin → FRAME.
 */
export function FrameShowcase({ videos, sections }: { videos: FrameVideo[]; sections: ModuleSection[] }) {
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [who, setWho] = useState("All");
  const [playing, setPlaying] = useState<FrameVideo | null>(null);
  const heroList = useMemo(() => {
    const f = videos.filter((v) => v.featured);
    return (f.length ? f : videos).slice(0, 8);
  }, [videos]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroVideo, setHeroVideo] = useState<FrameVideo | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const hero = heroVideo ?? heroList[heroIdx % Math.max(1, heroList.length)];

  const show = useCallback((v: FrameVideo) => { setHeroVideo(v); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, []);
  const step = (d: number) => { setHeroVideo(null); setHeroIdx((i) => (i + d + heroList.length) % heroList.length); };

  // A link like /frame#film-<id> opens that film.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.replace(/^#film-/, ""));
    const v = id && id !== location.hash ? videos.find((x) => x.id === id) : undefined;
    if (v) { const t = setTimeout(() => { setHeroVideo(v); setPlaying(v); }, 0); return () => clearTimeout(t); }
  }, [videos]);

  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPlaying(null); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [playing]);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (v: FrameVideo) => words.every((w) => `${v.title} ${v.credit} ${v.category} ${v.description}`.toLowerCase().includes(w));
  const tabs = FRAME_CATEGORIES.filter((c) => videos.some((v) => v.category === c));
  const contributors = FRAME_CONTRIBUTORS.filter((c) => videos.some((v) => v.contributor === c));
  const filtering = tab !== "ALL" || words.length > 0;
  const filtered = videos.filter((v) => (tab === "ALL" || v.category === tab) && match(v));

  const card = (v: FrameVideo) => (
    <article key={v.id} className={s.card}>
      <button type="button" className={s.thumb} onClick={() => setPlaying(v)} aria-label={`Watch ${v.title}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- posters can come from any https address */}
        <img src={thumb(v)} alt="" loading="lazy" onError={onThumbError(v)} />
        {v.category && <span className={s.badge}>{v.category}</span>}
        <span className={cx(s.badge, s.yt)}>YouTube</span>
        {v.duration && <span className={s.duration}>{v.duration}</span>}
        <span className={s.playHover} aria-hidden><Play size={22} fill="currentColor" /></span>
      </button>
      <div className={s.cardBody}>
        {v.contributor && <p className={cx(s.who, v.contributor === "FRAME" && s.whoFrame)}>{v.contributor === "FRAME" ? "FRAME Original" : v.contributor}</p>}
        <h3 className={s.cardTitle}>{v.title}</h3>
        {meta(v) && <p className={s.cardMeta}>{meta(v)}</p>}
        <div className={s.cardActions}>
          <button type="button" onClick={() => setPlaying(v)}>Watch now</button>
          <button type="button" className={s.muted} onClick={() => show(v)}>Preview in hero</button>
        </div>
      </div>
    </article>
  );

  const head = (sec: string, title: string, eyebrow?: string, aside?: React.ReactNode) => (
    <div className={s.head}>
      <div>
        {eyebrow && <p className={s.eyebrow}>{eyebrow}</p>}
        <h2 id={`frame-${sec}`} className={s.h2}>{title}</h2>
      </div>
      {aside}
    </div>
  );

  const render = (sec: ModuleSection) => {
    switch (sec.key) {
      case "hero":
        return hero ? (
          <section key="hero" className={s.hero} aria-label="Featured video">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={hero.id} className={s.heroBg} src={thumb(hero, true)} alt="" onError={onThumbError(hero)} />
            <div className={s.heroShade} aria-hidden />
            <div className={s.heroCopy}>
              {(hero.category || hero.contributor) && (
                <p className={s.heroBadge}>{[hero.category, hero.contributor === "FRAME" ? sec.eyebrow || "FRAME Original" : hero.contributor].filter(Boolean).join(" · ")}</p>
              )}
              <h2 className={s.heroTitle}>{hero.title}</h2>
              <p className={s.heroMeta}>{[hero.credit, hero.year, hero.duration].filter(Boolean).join(" · ")}</p>
              {hero.description && <p className={s.heroDesc}>{hero.description}</p>}
              <button type="button" className={s.play} onClick={() => setPlaying(hero)}><Play size={18} fill="currentColor" aria-hidden /> Play</button>
              {heroList.length > 1 && !heroVideo && (
                <div className={s.heroNav}>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous featured video"><ChevronLeft size={18} /></button>
                  <span className={s.dots} aria-hidden>{heroList.map((v, i) => <i key={v.id} className={cx(i === heroIdx % heroList.length && s.on)} />)}</span>
                  <button type="button" onClick={() => step(1)} aria-label="Next featured video"><ChevronRight size={18} /></button>
                </div>
              )}
              {heroVideo && <button type="button" className={s.backToFeatured} onClick={() => setHeroVideo(null)}>Back to featured</button>}
            </div>
          </section>
        ) : null;
      case "showcase":
        return heroList.length > 1 ? (
          <section key="showcase" className={s.block} aria-labelledby="frame-showcase">
            {head("showcase", sec.title, sec.eyebrow)}
            <div className={s.posters}>
              {heroList.map((v) => (
                <button key={v.id} type="button" className={cx(s.poster, hero?.id === v.id && s.posterOn)} onClick={() => show(v)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb(v)} alt="" loading="lazy" onError={onThumbError(v)} />
                  {v.category && <span className={s.badge}>{v.category}</span>}
                  <span className={s.posterText}><strong>{v.title}</strong><span>{[v.duration, v.contributor].filter(Boolean).join(" · ")}</span></span>
                </button>
              ))}
            </div>
          </section>
        ) : null;
      case "contributors": {
        const list = videos.filter((v) => who === "All" || v.contributor === who);
        const shown = sec.limit > 0 ? list.slice(0, sec.limit) : list;
        return (
          <section key="contributors" className={s.block} aria-labelledby="frame-contributors">
            {head("contributors", sec.title, sec.eyebrow, <p className={s.aside}>Filter by who made it</p>)}
            {contributors.length > 0 && (
              <div className={s.chips} role="group" aria-label="Contributor">
                {["All", ...contributors].map((c) => (
                  <button key={c} type="button" aria-pressed={who === c} className={cx(s.chip, who === c && s.chipOn)} onClick={() => setWho(c)}>
                    {c === "All" ? "All contributors" : c}
                  </button>
                ))}
              </div>
            )}
            <div className={s.grid}>{shown.map(card)}</div>
          </section>
        );
      }
      case "rows": {
        const rows = [
          ...FRAME_ROWS.map((r) => ({ ...r, items: videos.filter((v) => (r.categories as readonly string[]).includes(v.category)) })),
          { key: "more", eyebrow: "", title: "More from FRAME", categories: [], items: videos.filter((v) => !v.category) },
        ].filter((r) => r.items.length);
        return rows.map((r) => (
          <section key={r.key} className={s.block} aria-labelledby={`frame-${r.key}`}>
            {head(r.key, r.title, r.eyebrow)}
            <div className={s.grid}>{r.items.map(card)}</div>
          </section>
        ));
      }
      default:
        return null;
    }
  };

  return (
    <div ref={top} id="films" className={s.frame}>
      <div className={s.bar}>
        <span className={s.homeGroup}><HomeMark dark /><span className={s.divider} aria-hidden /><Logo /></span>
        <nav className={s.tabs} aria-label="FRAME categories">
          {["ALL", ...tabs].map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} className={cx(s.tab, tab === t && s.tabOn)} onClick={() => setTab(t)}>{t === "ALL" ? "All" : t}</button>
          ))}
        </nav>
        <div className={cx(s.search, searchOpen && s.searchOpen)}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles…" aria-label="Search FRAME" />
          <button type="button" aria-label="Search" onClick={() => setSearchOpen((o) => !o)}><Search size={18} /></button>
        </div>
      </div>

      {videos.length === 0 ? (
        <div className={s.empty}><Logo /><p>Films, music videos and stories from the hills will appear here as they are added.</p></div>
      ) : filtering ? (
        <section className={s.block} aria-labelledby="frame-results">
          {head("results", tab === "ALL" ? "Search results" : tab, undefined, <p className={s.aside}>{filtered.length} {filtered.length === 1 ? "video" : "videos"}</p>)}
          {filtered.length ? <div className={s.grid}>{filtered.map(card)}</div> : <p className={s.none}>Nothing matches. Try another word or category.</p>}
        </section>
      ) : (
        sections.map(render)
      )}

      <p className={s.footLine}>{FRAME_CATEGORIES.join(" · ")}<span>Powered by PAHAD</span></p>

      {playing && (
        <div className={s.modal} role="dialog" aria-modal="true" aria-label={playing.title} onClick={(e) => { if (e.target === e.currentTarget) setPlaying(null); }}>
          <div className={s.modalCard}>
            <div className={s.modalHead}>
              <div><p className={s.eyebrow}>{playing.category || "FRAME"}</p><h2 className={s.modalTitle}>{playing.title}</h2></div>
              <button type="button" onClick={() => setPlaying(null)} aria-label="Close" autoFocus><X size={20} /></button>
            </div>
            <div className={s.player}>
              <iframe src={`https://www.youtube-nocookie.com/embed/${playing.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`} title={playing.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            </div>
            {meta(playing) && <p className={s.modalMeta}>{meta(playing)}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
