"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search, UserRound, X } from "lucide-react";
import type { NavGroup } from "@/lib/site";
import type { Directorate, LandingCategory, ExploreText, FooterLink, HeaderAsset, LandingSlide } from "@/lib/landing";
import { DirectorateShowcase } from "./DirectorateShowcase";
import { LandingCategories } from "./LandingCategories";
import { HeroCarousel } from "./HeroCarousel";
import s from "./landing.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type Props = {
  slides: LandingSlide[];
  renderedAt: number;
  directorates: Directorate[];
  categories: LandingCategory[];
  menu: NavGroup[];
  explore: ExploreText;
  footerLinks: FooterLink[];
  asset: HeaderAsset;
  fullName: string;
};

/** The home page: crest banner, menu, Hero carousel, the directorate showcase and the footer. All managed in Admin → Home Page. */
export function Landing({ slides, renderedAt, directorates, categories, menu, explore, footerLinks, asset, fullName }: Props) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Escape closes the menu; the page doesn't scroll behind it.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [menuOpen]);

  const search = () => {
    if (!searchOpen) { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 50); return; }
    const q = query.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
    else setSearchOpen(false);
  };

  return (
    <div className={s.landing}>
      <div className={s["dhaka-ribbon"]} aria-hidden />

      {/* Crest banner: PAHAD emblem and name, with an optional asset chosen in Admin → Home Page */}
      <header className={s["sacred-banner"]}>
        <div className={s["sacred-inner"]}>
          <Link href="/" className={s["crest-lockup"]} aria-label="PAHAD home">
            <Image src="/images/emblem.png" alt="" width={68} height={68} className={s["crest-emblem"]} priority />
            <span className={s["crest-titles"]}>
              <span className={s["crest-main-title"]}>PAHAD</span>
              <span className={s["crest-acronym"]}>{fullName}</span>
            </span>
          </Link>
          {asset.mode !== "none" && <HeaderAssetView asset={asset} />}
        </div>
      </header>

      {/* Sticky menu: spaces to explore, search and sign-in */}
      <nav className={s["site-header"]} aria-label="Main">
        <div className={s["nav-shell"]}>
          <button type="button" className={s["mobile-nav-toggle"]} aria-expanded={menuOpen} aria-controls="landing-nav" onClick={() => setMenuOpen((v) => !v)}>
            <span className={s["hamburger-lines"]} aria-hidden><span /><span /><span /></span>
            <span>Menu</span>
          </button>
          <div className={s["nav-tools"]}>
            <form className={cx(s["search-box"], searchOpen && s.open)} role="search" action="/search" onSubmit={(e) => { e.preventDefault(); search(); }}>
              <input ref={searchRef} type="search" name="q" className={s["search-input"]} value={query} onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }} placeholder="Search PAHAD..." aria-label="Search PAHAD" />
              <button type="submit" className={s["search-toggle-btn"]} aria-label="Search"><Search size={16} strokeWidth={2.25} aria-hidden /><span>Search</span></button>
            </form>
            <Link href="/admin/login" className={s["dashboard-login-btn"]}><UserRound size={16} strokeWidth={2.25} aria-hidden /><span>User Login</span></Link>
          </div>
        </div>
      </nav>

      {/* The menu (Admin → Pages), the same on phones, tablets and computers: a drawer, so the header stays clean. */}
      {menuOpen && (
        <div className={s["drawer-backdrop"]} onClick={(e) => { if (e.target === e.currentTarget) setMenuOpen(false); }}>
          <nav id="landing-nav" className={s.drawer} aria-label="Menu">
            <div className={s["drawer-head"]}>
              <span>Menu</span>
              <button type="button" className={s["drawer-close"]} onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
            </div>
            <ul className={s["drawer-list"]}>
              {menu.map((g) => (
                <li key={g.label}>
                  {g.items?.length ? (
                    <>
                      <button type="button" className={s["drawer-group"]} aria-expanded={openGroup === g.label} onClick={() => setOpenGroup(openGroup === g.label ? null : g.label)}>
                        {g.label}<ChevronDown size={18} className={cx(s.chev, openGroup === g.label && s["chev-open"])} aria-hidden />
                      </button>
                      {openGroup === g.label && (
                        <ul className={s["drawer-items"]}>
                          {g.items.map((it) => <li key={it.href + it.label}><Link href={it.href} onClick={() => setMenuOpen(false)}>{it.label}</Link></li>)}
                        </ul>
                      )}
                    </>
                  ) : (
                    <Link href={g.href} className={s["drawer-group"]} onClick={() => setMenuOpen(false)}>{g.label}</Link>
                  )}
                </li>
              ))}
            </ul>
            <Link href="/admin/login" className={s["drawer-login"]} onClick={() => setMenuOpen(false)}><UserRound size={16} aria-hidden /> Dashboard login</Link>
          </nav>
        </div>
      )}

      <main id="main">
        <h1 className={s["sr-only"]}>PAHAD: {fullName}</h1>
        {/* Hero: Super Admin slides (Admin → Home Page), a new one every 4 seconds */}
        <HeroCarousel slides={slides} renderedAt={renderedAt} />
        {/* Categories (Admin → Home Page): Events, FRAME, TATWA… */}
        <LandingCategories items={categories} />
        {/* The directorates (Admin → Home Page) */}
        <DirectorateShowcase items={directorates} explore={explore} />
      </main>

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
    </div>
  );
}

/** The asset in the crest banner: an image (optionally linked) or custom HTML in an isolated frame. */
function HeaderAssetView({ asset }: { asset: HeaderAsset }) {
  if (asset.mode === "html") {
    return (
      <iframe className={s["header-asset-frame"]} style={{ height: asset.height }} title={asset.alt || "Header artwork"}
        sandbox="allow-scripts" referrerPolicy="no-referrer" loading="lazy"
        srcDoc={`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent;overflow:hidden}</style>${asset.html}`} />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- the image can come from any https address
  const img = <img src={asset.image} alt={asset.alt} style={{ height: asset.height }} className={s["header-asset-img"]} />;
  if (!asset.href) return <div className={s["header-asset"]}>{img}</div>;
  return /^https?:/.test(asset.href)
    ? <a href={asset.href} target="_blank" rel="noopener noreferrer" className={s["header-asset"]}>{img}</a>
    : <Link href={asset.href} className={s["header-asset"]}>{img}</Link>;
}
