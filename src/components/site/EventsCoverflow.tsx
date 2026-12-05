"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { HomeMark } from "./HomeMark";
import s from "./events.module.css";

export type StageEvent = {
  id: string; title: string; section: "pahad" | "community"; category: string; location: string;
  date: string; // YYYY-MM-DD
  time: string; // "10:00 am" or ""
  summary: string; image: string; href: string; fee: string;
};

type Mode = "coverflow" | "fan" | "stack";
const MODES: [Mode, string][] = [["coverflow", "3D Coverflow"], ["fan", "Arc Fan"], ["stack", "Depth Stack"]];
const PALETTES = [
  ["#164d58", "#1f6b78", "#2c8a99", "#f2a93b"], ["#4a2d5c", "#6a3f85", "#8b5cab", "#f2a93b"], ["#2d4a2b", "#3f6b3c", "#5c8f52", "#f2c94c"],
  ["#1e3557", "#2c4f7c", "#3d6ea6", "#f6e3b4"], ["#5c3a1e", "#8a5a2c", "#b8803f", "#f2a93b"], ["#5c1e2c", "#8a2c44", "#b84560", "#f2a93b"],
  ["#134e4a", "#0f766e", "#14b8a6", "#fde68a"], ["#432818", "#6f1d1b", "#bb9457", "#ffe6a7"],
];
const SAVED_KEY = "pahad-saved-events";
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const palette = (id: string) => PALETTES[[...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 3) % PALETTES.length];

function Art({ p }: { p: string[] }) {
  return (
    <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="300" height="420" fill={p[0]} />
      <circle cx="215" cy="108" r="34" fill={p[3]} />
      <path d="M0 245 L72 155 L116 210 L176 118 L250 225 L300 185 V420 H0Z" fill={p[1]} />
      <path d="M0 305 L62 240 L122 290 L192 212 L300 298 V420 H0Z" fill={p[2]} />
      <path d="M0 365 L92 315 L172 355 L300 305 V420 H0Z" fill={p[0]} />
    </svg>
  );
}

const fmtDate = (d: string, long = false) => {
  if (!d) return "";
  const dt = new Date(`${d}T12:00:00+05:30`);
  return Number.isNaN(dt.getTime()) ? d : dt.toLocaleDateString("en-IN", long ? { weekday: "short", day: "numeric", month: "short" } : { weekday: "short", day: "numeric", month: "short" });
};

/**
 * The Events stage: a 3D carousel of today's and upcoming events (PAHAD's own and verified PAHAD+ community events),
 * with three layouts, filters and "saved" events kept in the visitor's browser. Arranged in Admin → Events Page.
 */
export function EventsCoverflow({ events, title, pastCount = 0 }: { events: StageEvent[]; eyebrow?: string; title: string; pastCount?: number }) {
  const [today, setToday] = useState("");
  const [mode, setMode] = useState<Mode>("coverflow");
  const [section, setSection] = useState<"all" | "pahad" | "community">("all");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [idx, setIdx] = useState(0);
  const [wide, setWide] = useState(true);
  const swipe = useRef({ x: 0, on: false });

  useEffect(() => {
    let stored: string[] = [];
    try { stored = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"); } catch { /* storage may be blocked */ }
    const onResize = () => setWide(window.innerWidth >= 720);
    const t = setTimeout(() => { setSaved(new Set(Array.isArray(stored) ? stored : [])); onResize(); setToday(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })); }, 0);
    window.addEventListener("resize", onResize);
    return () => { clearTimeout(t); window.removeEventListener("resize", onResize); };
  }, []);

  const toggleSave = (id: string) => setSaved((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify([...next])); } catch { /* ignore */ }
    return next;
  });

  const categories = useMemo(() => Array.from(new Set(events.map((e) => e.category).filter(Boolean))).sort(), [events]);
  const locations = useMemo(() => Array.from(new Set(events.map((e) => e.location).filter(Boolean))).sort(), [events]);
  const count = (sec: "pahad" | "community") => events.filter((e) => e.section === sec).length;
  const list = events.filter((e) => (section === "all" || e.section === section) && (!category || e.category === category) && (!location || e.location === location) && (!savedOnly || saved.has(e.id)));
  const n = list.length;
  const cur = n ? Math.min(idx, n - 1) : 0;
  const active = list[cur];
  const go = (i: number) => n && setIdx((i + n) % n);
  const reset = () => { setSection("all"); setCategory(""); setLocation(""); setSavedOnly(false); setIdx(0); };
  const hasCommunity = count("community") > 0;

  const place = (o: number): React.CSSProperties => {
    const a = Math.abs(o);
    const maxVisible = wide ? 3 : 2;
    let transform: string, opacity: number, filter: string;
    if (mode === "coverflow") {
      const step = wide ? 64 : 56;
      transform = `translate(-50%,-50%) translateX(${o * step}%) translateZ(${-a * 65}px) scale(${Math.max(0.55, 1 - a * 0.14)}) rotateY(${Math.max(-42, Math.min(42, -o * 18))}deg)`;
      opacity = a > maxVisible ? 0 : Math.max(0.18, 1 - a * 0.24);
      filter = a === 0 ? "none" : `brightness(${Math.max(0.58, 1 - a * 0.14)})`;
    } else if (mode === "fan") {
      const step = wide ? 58 : 48;
      transform = `translate(-50%,-50%) translateX(${o * step}%) translateY(${a * a * (wide ? 14 : 11)}px) rotate(${o * (wide ? 11 : 10)}deg) scale(${Math.max(0.62, 1 - a * 0.11)})`;
      opacity = a > maxVisible ? 0 : Math.max(0.22, 1 - a * 0.22);
      filter = a === 0 ? "none" : `brightness(${Math.max(0.62, 1 - a * 0.12)})`;
    } else {
      transform = `translate(-50%,-50%) translateX(${o * (wide ? 26 : 18)}%) translateY(${a * 8}px) scale(${Math.max(0.7, 1 - a * 0.08)})`;
      opacity = a > 3 ? 0 : Math.max(0.2, 1 - a * 0.25);
      filter = a === 0 ? "none" : `brightness(${Math.max(0.55, 1 - a * 0.15)})`;
    }
    return { transform, opacity, filter, zIndex: 20 - a, pointerEvents: a > maxVisible ? "none" : "auto" };
  };

  const glow = active ? palette(active.id) : PALETTES[0];
  const when = (e: StageEvent) => (e.date === today ? "Today" : fmtDate(e.date));

  return (
    <section className={s.events} aria-labelledby="events-stage-title">
      <div className={s.glow} style={{ background: `radial-gradient(circle at 50% 42%, ${glow[1]} 0%, ${glow[0]} 38%, transparent 68%)` }} aria-hidden />
      <div className={s.inner}>
        <div className={s.top}>
          <span className={s.brandGroup}><HomeMark dark /><span className={s.divider} aria-hidden />
          <span className={s.brand}>
            <span className={s.brandIcon} aria-hidden><CalendarDays size={20} /></span>
            <strong className={s.brandTitle}>{title || "Events"}</strong>
          </span></span>
          <a href="#suggest" className={s.propose}><span className={s.long}>Suggest an event</span><span className={s.short}>Suggest</span></a>
        </div>

        {events.length === 0 ? (
          <div className={s.none}>
            <span className={s.noneIcon} aria-hidden><CalendarDays size={26} /></span>
            <h3>No upcoming events right now</h3>
            <p>New PAHAD and community events appear here as soon as dates, venues and organisers are confirmed. Have an idea? Tell us.</p>
            <div className={s.noneActions}>
              <a href="#suggest" className={s.cta}>Suggest an event <ArrowRight size={16} aria-hidden /></a>
              {pastCount > 0 && <a href="#past" className={s.ghost}>See past events ({pastCount})</a>}
            </div>
          </div>
        ) : (<>
        <div className={s.controls}>
          <div className={s.segment} role="tablist" aria-label="Layout">
            {MODES.map(([m, label]) => <button key={m} type="button" role="tab" aria-selected={mode === m} className={cx(mode === m && s.on)} onClick={() => setMode(m)}>{label}</button>)}
          </div>
          {hasCommunity && (
            <div className={s.chips} role="group" aria-label="Who runs it">
              {([["all", "All", events.length], ["pahad", "PAHAD Events", count("pahad")], ["community", "Community", count("community")]] as const).map(([k, label, c]) => (
                <button key={k} type="button" aria-pressed={section === k} className={cx(s.chip, section === k && s.chipOn)} onClick={() => { setSection(k); setIdx(0); }}>
                  {label} <span>{c}</span>
                </button>
              ))}
            </div>
          )}
          <div className={s.chips}>
            {categories.length > 1 && (
              <label className={s.select}><span className="sr-only">Category</span>
                <select value={category} onChange={(e) => { setCategory(e.target.value); setIdx(0); }}><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            )}
            {locations.length > 1 && (
              <label className={s.select}><span className="sr-only">Location</span>
                <select value={location} onChange={(e) => { setLocation(e.target.value); setIdx(0); }}><option value="">All locations</option>{locations.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
            )}
            <button type="button" aria-pressed={savedOnly} className={cx(s.chip, savedOnly && s.chipOn)} onClick={() => { setSavedOnly((v) => !v); setIdx(0); }}>
              <Star size={13} aria-hidden fill={savedOnly ? "currentColor" : "none"} /> Saved <span>{saved.size}</span>
            </button>
          </div>
        </div>

        <div className={s.stageWrap}>
          {n > 1 && <button type="button" className={cx(s.arrow, s.prev)} onClick={() => go(cur - 1)} aria-label="Previous event"><ChevronLeft size={20} /></button>}
          <div
            className={s.stage}
            onPointerDown={(e) => { swipe.current = { x: e.clientX, on: true }; }}
            onPointerUp={(e) => { if (!swipe.current.on) return; swipe.current.on = false; const dx = e.clientX - swipe.current.x; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); }}
            onKeyDown={(e) => { if (e.key === "ArrowRight") go(cur + 1); if (e.key === "ArrowLeft") go(cur - 1); }}
          >
            {n === 0 ? (
              <div className={s.empty}>
                <h3>{events.length ? "No events match these filters" : "No upcoming events announced yet"}</h3>
                <p>{events.length ? "Try another category or location." : "Event details are published once dates, venues and organisers are confirmed."}</p>
                {events.length > 0 && <button type="button" className={s.cta} onClick={reset}>Show all events</button>}
              </div>
            ) : list.map((e, i) => {
              const p = palette(e.id);
              const isSaved = saved.has(e.id);
              return (
                <div key={e.id} className={cx(s.card, i === cur && s.cardOn)} style={place(i - cur)} onClick={() => (i === cur ? null : go(i))}
                  role="group" aria-roledescription="event" aria-label={`${e.title}, ${when(e)}`} aria-hidden={i !== cur}>
                  {e.image
                    // eslint-disable-next-line @next/next/no-img-element -- images can come from any https address
                    ? <img src={e.image} alt="" className={s.cover} draggable={false} />
                    : <Art p={p} />}
                  {e.category && <span className={s.tag}>{e.category}</span>}
                  {e.section === "pahad" && <span className={s.pahad}>PAHAD</span>}
                  <button type="button" className={cx(s.save, isSaved && s.saved)} tabIndex={i === cur ? 0 : -1}
                    onPointerUp={(ev) => ev.stopPropagation()} onClick={(ev) => { ev.stopPropagation(); toggleSave(e.id); }} aria-label={isSaved ? "Remove from saved" : "Save event"} aria-pressed={isSaved}>
                    <Star size={14} fill={isSaved ? "currentColor" : "none"} aria-hidden />
                  </button>
                  <div className={s.caption}><span className={s.cardTitle}>{e.title}</span><span className={s.cardSub}><span>{e.location}</span><span>{when(e)}</span></span></div>
                </div>
              );
            })}
          </div>
          {n > 1 && <button type="button" className={cx(s.arrow, s.next)} onClick={() => go(cur + 1)} aria-label="Next event"><ChevronRight size={20} /></button>}
        </div>

        {active && (
          <div className={s.info} aria-live="polite">
            <h2 id="events-stage-title" className={s.title}>{active.title}</h2>
            <p className={s.meta}>{[active.location, active.date === today ? "Today" : fmtDate(active.date, true), active.time].filter(Boolean).join(" · ")}</p>
            <div className={s.specs}>
              {active.category && <span>{active.category}</span>}
              <span>{active.section === "pahad" ? "PAHAD event" : "Community event"}</span>
              {active.fee && <span className={s.accent}>{active.fee}</span>}
            </div>
            {n > 1 && <div className={s.dots}>{list.map((e, i) => <button key={e.id} type="button" className={cx(i === cur && s.dotOn)} onClick={() => go(i)} aria-label={`Show event ${i + 1}`} />)}</div>}
            <Link href={active.href} className={s.cta}>Event details &amp; register <ArrowRight size={16} aria-hidden /></Link>
          </div>
        )}
        </>)}
        {!active && <h2 id="events-stage-title" className="sr-only">{title}</h2>}
      </div>
    </section>
  );
}
