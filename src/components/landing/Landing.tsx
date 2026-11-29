"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { birthdayGroups, birthdayLabel } from "@/lib/birthdays";
import type { Birthday } from "@/lib/types";
import { HeroCarousel } from "./HeroCarousel";
import type { ExploreText, FooterLink, LandingSlide, SpaceKind } from "@/lib/landing";
import s from "./landing.module.css";

export type Destination = {
  key: string;
  kind: SpaceKind;
  title: string;
  badge: string;
  image: string;
  summary: string;
  action: string;
  href: string;
  lead: string;
  items: { heading: string; text: string; action: string; href: string }[];
};
type BirthdayLite = Pick<Birthday, "id" | "name" | "role" | "month" | "day">;

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

const FLAGS = [
  { cls: "flag-blue", letter: "ॐ", blessing: "Sky · Peace and clear horizons for every valley in the hills." },
  { cls: "flag-white", letter: "म", blessing: "Cloud · Clean water and fresh mountain air for all." },
  { cls: "flag-red", letter: "णि", blessing: "Fire · Warmth, courage and thriving livelihoods." },
  { cls: "flag-green", letter: "प", blessing: "Water · Living forests, fertile terraces and clean springs." },
  { cls: "flag-yellow", letter: "द्मे", blessing: "Earth · Shared wisdom and lasting community harmony." },
];

/** Today in India (YYYY-MM-DD), read in the visitor's browser so the page itself can stay cached. */
const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export function Landing({ slides, renderedAt, destinations, explore, footerLinks, birthdays, fullName }: { slides: LandingSlide[]; renderedAt: number; destinations: Destination[]; explore: ExploreText; footerLinks: FooterLink[]; birthdays: BirthdayLite[]; fullName: string }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [caption, setCaption] = useState("Tap any prayer flag for a Himalayan blessing");
  const [gust, setGust] = useState(-1);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ on: false, moved: false, x: 0, left: 0 });

  const showToast = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }, []);

  // Close the window with Escape; lock page scroll while it's open.
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setModal(null); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [modal]);

  const open = (key: string) => { setMenuOpen(false); setModal(key); };
  const flag = (i: number) => { setGust(i); setTimeout(() => setGust(-1), 700); setCaption(FLAGS[i].blessing); showToast(FLAGS[i].blessing); };
  const search = () => {
    if (!searchOpen) { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 50); return; }
    const q = query.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
    else setSearchOpen(false);
  };

  const byKey = new Map(destinations.map((d) => [d.key, d]));
  const active = modal ? byKey.get(modal) : undefined;
  const bdays = active?.kind === "birthdays" ? birthdayGroups(birthdays.map((b) => ({ ...b, photo: "", note: "", active: true, created_at: "" })), todayIst()) : null;

  return (
    <div className={s.landing}>
      <div className={s["dhaka-ribbon"]} aria-hidden />

      {/* Crest banner: PAHAD emblem, name and the five-element prayer flags */}
      <header className={s["sacred-banner"]}>
        <div className={s["sacred-inner"]}>
          <Link href="/" className={s["crest-lockup"]} aria-label="PAHAD home">
            <Image src="/images/emblem.png" alt="" width={68} height={68} className={s["crest-emblem"]} priority />
            <span className={s["crest-titles"]}>
              <span className={s["crest-main-title"]}>PAHAD</span>
              <span className={s["crest-acronym"]}>{fullName}</span>
            </span>
          </Link>
          <div className={s["prayer-flags-wrap"]}>
            <div className={s["prayer-cord"]} role="group" aria-label="Himalayan five-element prayer flags">
              {FLAGS.map((f, i) => (
                <button key={f.cls} type="button" onClick={() => flag(i)} aria-label={f.blessing}
                  className={cx(s["flag-item"], s[f.cls], gust >= 0 && s.gust)} style={gust >= 0 ? { animationDelay: `${Math.abs(i - gust) * 70}ms` } : undefined}>
                  {f.letter}
                </button>
              ))}
            </div>
            <div className={s["flag-blessing-caption"]} aria-live="polite">{caption}</div>
          </div>
        </div>
      </header>

      {/* Sticky menu: spaces to explore, search and sign-in */}
      <nav className={s["site-header"]} aria-label="Main">
        <div className={s["nav-shell"]}>
          <button type="button" className={s["mobile-nav-toggle"]} aria-expanded={menuOpen} aria-controls="landing-nav" onClick={() => setMenuOpen((v) => !v)}>
            <span className={s["hamburger-lines"]} aria-hidden><span /><span /><span /></span>
            <span>Menu</span>
          </button>
          <div className={cx(s["nav-categories"], menuOpen && s["mobile-open"])} id="landing-nav">
            {destinations.map((d) => (
              <button key={d.key} type="button" className={cx(s["nav-cat-btn"], modal === d.key && s.active)} onClick={() => open(d.key)}>{d.title}</button>
            ))}
            <Link href="/admin/login" className={s["nav-cat-btn"]}>User Dashboard</Link>
          </div>
          <div className={s["nav-tools"]}>
            <form className={cx(s["search-box"], searchOpen && s.open)} role="search" action="/search" onSubmit={(e) => { e.preventDefault(); search(); }}>
              <input ref={searchRef} type="search" name="q" className={s["search-input"]} value={query} onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }} placeholder="Search PAHAD..." aria-label="Search PAHAD" />
              <button type="submit" className={s["search-toggle-btn"]} aria-label="Search"><span aria-hidden>🔍</span><span>Search</span></button>
            </form>
            <Link href="/admin/login" className={s["dashboard-login-btn"]}><span aria-hidden>🏔️</span><span>User Login</span></Link>
          </div>
        </div>
      </nav>

      <main id="main">
        <h1 className={s["sr-only"]}>PAHAD: {fullName}</h1>
        {/* Hero: Super Admin slides (Admin → Home Page), a new one every 4 seconds */}
        <HeroCarousel slides={slides} renderedAt={renderedAt} />

        <div className={s["ridge-divider"]} aria-hidden>
          <svg viewBox="0 0 1440 42" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,42 L0,26 L180,10 L360,28 L560,6 L780,25 L990,8 L1210,27 L1440,12 L1440,42 Z" fill="#0b1f19" />
          </svg>
        </div>

        {/* Spaces to explore */}
        <section className={s["destinations-section"]} aria-labelledby="spaces-heading">
          <div className={s["destinations-inner"]}>
            <div className={s["section-heading-row"]}>
              <div className={s["section-kicker"]}>{explore.kicker}</div>
              <h2 id="spaces-heading" className={s["section-heading"]}>{explore.title}</h2>
            </div>
            <div
              ref={rowRef}
              className={s["destinations-row"]}
              onPointerDown={(e) => { if (e.pointerType === "touch" || !rowRef.current) return; drag.current = { on: true, moved: false, x: e.clientX, left: rowRef.current.scrollLeft }; rowRef.current.classList.add(s.dragging); }}
              onPointerMove={(e) => { const d = drag.current; if (!d.on || !rowRef.current) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 6) d.moved = true; rowRef.current.scrollLeft = d.left - dx; }}
              onPointerUp={() => { drag.current.on = false; rowRef.current?.classList.remove(s.dragging); setTimeout(() => { drag.current.moved = false; }, 50); }}
              onPointerLeave={() => { drag.current.on = false; rowRef.current?.classList.remove(s.dragging); }}
            >
              {destinations.map((d) => {
                return (
                  <button key={d.key} type="button" className={s["dest-card"]} onClick={(e) => { if (drag.current.moved) { e.preventDefault(); return; } open(d.key); }}>
                    <Image src={d.image} alt="" fill sizes="(max-width:640px) 76vw, 310px" className={s["dest-card-bg"]} draggable={false} unoptimized={/^https?:/.test(d.image)} />
                    <span className={s["dest-card-shade"]} />
                    <span className={s["dest-card-body"]}>
                      <span className={s["dest-badge"]}>{d.badge}</span>
                      <span className={s["dest-title"]}>{d.title}</span>
                      <span className={s["dest-summary"]}>{d.summary}</span>
                      <span className={s["dest-action"]}>{d.action} →</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <div className={s["dhaka-ribbon"]} aria-hidden />
      <footer className={s["site-footer"]}>
        <p className={s["footer-links"]}>
          {footerLinks.map((l) => <Link key={l.href + l.label} href={l.href}>{l.label}</Link>)}
          <Link href="/terms">Terms and conditions</Link>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/admin/login">Admin login</Link>
        </p>
        <p style={{ margin: "10px 0 0" }}>All rights reserved © PAHAD {new Date(renderedAt).getFullYear()}</p>
        <p style={{ margin: "4px 0 0", opacity: 0.7 }}><a href="https://adharlimbu.online" target="_blank" rel="noopener">Website by Darjeeling Web Studio</a></p>
      </footer>

      {/* Explore window: real content from each space, with links to the full pages */}
      {active && (
        <div className={cx(s["dest-modal-backdrop"], s.open)} role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
          <div className={s["dest-modal-card"]}>
            <div className={s["modal-top-bar"]}>
              <div className={s["modal-tabs"]}>
                {destinations.map((d) => (
                  <button key={d.key} type="button" className={cx(s["modal-tab-btn"], d.key === active.key && s.active)} onClick={() => setModal(d.key)}>{d.title}</button>
                ))}
              </div>
              <button type="button" className={s["modal-close-btn"]} onClick={() => setModal(null)} aria-label="Close">✕</button>
            </div>
            <h2 className={s["modal-body-title"]} id="modal-title">{active.title}</h2>
            <p className={s["modal-body-lead"]}>{active.lead}</p>
            <div className={s["modal-items-grid"]}>
              {bdays ? (
                [...bdays.today, ...bdays.week, ...bdays.later].length ? (
                  [...bdays.today, ...bdays.week, ...bdays.later].slice(0, 6).map((b) => (
                    <div key={b.id} className={s["modal-item-box"]}>
                      <h4>🎂 {b.name}</h4>
                      <p>{b.inDays === 0 ? "Celebrating today! Happy birthday from all of us at PAHAD." : b.inDays === 1 ? `Tomorrow · ${birthdayLabel(b)}` : birthdayLabel(b)}{b.role ? ` · ${b.role}` : ""}</p>
                      <button type="button" className={cx(s["mini-action-btn"], s.done)} onClick={() => showToast(`Warm birthday wishes to ${b.name}!`)}>Send wishes</button>
                    </div>
                  ))
                ) : (
                  <div className={s["modal-item-box"]}><h4>No birthdays this month</h4><p>Birthdays of PAHAD members appear here around the date.</p></div>
                )
              ) : (
                active.items.map((it) => (
                  <div key={it.href + it.heading} className={s["modal-item-box"]}>
                    <h4>{it.heading}</h4>
                    {it.text && <p>{it.text}</p>}
                    <Link href={it.href} className={s["mini-action-btn"]} onClick={() => setModal(null)}>{it.action}</Link>
                  </div>
                ))
              )}
            </div>
            <div style={{ marginTop: 20 }}>
              <Link href={active.href} className={cx(s.btn, s["btn-gold"])} onClick={() => setModal(null)}>Open {active.title} →</Link>
            </div>
          </div>
        </div>
      )}

      <div className={cx(s.toast, toast && s.show)} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
