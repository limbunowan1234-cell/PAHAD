"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { STYLE_COLORS, type Directorate, type ExploreText } from "@/lib/landing";
import { DIRECTORATE_ART } from "./directorate-art";
import s from "./directorates.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const COUNT = ["one", "two", "three", "four", "five", "six", "seven", "eight"];

function Go({ d, className, children }: { d: Directorate; className: string; children: React.ReactNode }) {
  return /^https?:/.test(d.href)
    ? <a href={d.href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={d.href} className={className}>{children}</Link>;
}

/**
 * The home page "Choose a directorate" showcase: the selected directorate as a tilted book cover,
 * the others as woven spines on a shelf, a detail panel and a grid of all of them. Managed in Admin → Home Page.
 */
export function DirectorateShowcase({ items, explore }: { items: Directorate[]; explore: ExploreText }) {
  const [sel, setSel] = useState(0);
  if (!items.length) return null;
  const n = items.length;
  const cur = items[Math.min(sel, n - 1)];
  const c = STYLE_COLORS[cur.style];
  const pick = (i: number) => setSel((i + n) % n);
  const label = (i: number) => `Directorate ${WORDS[i] ?? i + 1}`;

  return (
    <section className={s.showcase} aria-labelledby="directorates-heading">
      <div className={s["dhaka-border"]} aria-hidden />
      <div className={s.inner}>
        <div className={s.head}>
          <span className={s.counter}>{items[0].code || "01"}—{items[n - 1].code || String(n).padStart(2, "0")}</span>
          <div>
            <p className={s.kicker}>{explore.kicker}</p>
            <h2 id="directorates-heading" className={s.heading}>{explore.title}</h2>
          </div>
          <span className={s.counter} aria-hidden>{String(sel + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
        </div>

        {/* The shelf: selected cover and the other spines */}
        <div className={s.stage}>
          <svg className={s.ridge} viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden>
            <path d="M0 220 L0 150 L140 90 L260 140 L420 60 L560 130 L700 70 L860 140 L1000 80 L1200 150 L1200 220 Z" fill="#c9ccd6" opacity=".55" />
            <path d="M0 220 L0 175 L180 125 L330 170 L500 115 L680 168 L840 120 L1010 170 L1200 130 L1200 220 Z" fill="#b9cbb4" opacity=".7" />
          </svg>
          <div className={s.shelf}>
            <Go d={cur} className={s.cover}>
              <span className={s["cover-paper"]} style={{ background: c.paper, color: c.ink, borderColor: c.ink }}>
                <span className={cx(s["cover-loom"])} aria-hidden />
                <span className={s["cover-diamonds"]} aria-hidden />
                <span className={s["cover-meta"]}><span>PAHAD</span><span>{label(sel)}</span></span>
                <span className={s["cover-name"]}>{cur.name}</span>
                <span className={s["cover-rule"]} style={{ background: c.accent }} aria-hidden />
                <span className={s["cover-art"]} dangerouslySetInnerHTML={{ __html: DIRECTORATE_ART[cur.style] ?? "" }} aria-hidden />
                <span className={s["cover-foot"]} style={{ borderColor: c.ink }}>
                  <span>{cur.area}</span>
                  <ArrowUpRight size={16} aria-hidden />
                </span>
              </span>
            </Go>
            <div className={s.spines} role="group" aria-label="Directorates">
              {items.map((d, i) => i === sel ? null : (
                <button key={d.id} type="button" onClick={() => pick(i)} aria-label={`Show ${d.name}`}
                  className={cx(s.spine, s[`weave-${d.style}`])} style={{ color: STYLE_COLORS[d.style].spineText }}>
                  <span className={s["spine-mark"]} aria-hidden />
                  <span className={s["spine-name"]}>{d.name}</span>
                  <span className={s["spine-code"]}>{d.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Detail panel */}
        <div className={s.detail}>
          <button type="button" className={s.arrow} onClick={() => pick(sel - 1)} aria-label="Previous directorate"><ArrowLeft size={18} aria-hidden /></button>
          <div className={s.card} aria-live="polite">
            <span className={s["diamond-row"]} aria-hidden />
            <h3 className={s["detail-name"]}>{cur.name}</h3>
            {cur.fullName && <p className={s["detail-full"]}>{cur.fullName}</p>}
            <p className={s["detail-area"]}>{label(sel)} of {COUNT[n - 1] ?? n}{cur.area ? ` · ${cur.area}` : ""}</p>
            {cur.summary && <p className={s["detail-summary"]}>{cur.summary}</p>}
            {cur.focus.length > 0 && <ul className={s.focus}>{cur.focus.map((f) => <li key={f}>{f}</li>)}</ul>}
            <Go d={cur} className={s.open}>{cur.action} <ArrowUpRight size={16} aria-hidden /></Go>
          </div>
          <button type="button" className={s.arrow} onClick={() => pick(sel + 1)} aria-label="Next directorate"><ArrowRight size={18} aria-hidden /></button>
        </div>

        {/* All directorates */}
        <div className={s["grid-head"]}>
          <p>All {COUNT[n - 1] ?? n} directorates</p>
          <p className={s.hint}>Select to preview · Open to visit</p>
        </div>
        <ul className={s.grid}>
          {items.map((d, i) => (
            <li key={d.id}>
              <div className={cx(s.tile, i === sel && s.active)}>
                <button type="button" className={s["tile-pick"]} onClick={() => pick(i)} aria-pressed={i === sel}>
                  <span className={s["tile-title"]}>
                    <span className={s.code} style={{ background: STYLE_COLORS[d.style].spine, color: STYLE_COLORS[d.style].spineText }}>{d.code}</span>
                    {d.name}
                  </span>
                  {d.fullName && <span className={s["tile-full"]}>{d.fullName}</span>}
                  <span className={s["tile-area"]}>{label(i)}{d.area ? ` · ${d.area}` : ""}</span>
                </button>
                <Go d={d} className={s["tile-open"]}>Open <ArrowUpRight size={13} aria-hidden /></Go>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className={s["dhaka-border"]} aria-hidden />
    </section>
  );
}
