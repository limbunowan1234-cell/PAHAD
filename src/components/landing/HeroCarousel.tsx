"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { HERO, isLive, videoFileUrl, type LandingSlide } from "@/lib/landing";
import s from "./hero.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduced(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return reduced;
}

/** One slide: background (photo or silent video), darkening overlay and the label, title, text and button. */
export function SlideView({ slide, playing, visible = true, reducedMotion, preview }: { slide: LandingSlide; playing: boolean; visible?: boolean; reducedMotion?: boolean; preview?: boolean }) {
  const [videoFailed, setVideoFailed] = useState(false);
  const v = slide.media === "video" ? slide.video : null;
  // The photo behind a video: shown while it loads, if it fails, and for visitors who prefer less motion.
  const still = v ? slide.fallback || slide.image || (v.source === "youtube" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : "") : slide.image;
  const showVideo = Boolean(v) && playing && !reducedMotion && !videoFailed;
  const pos = slide.focus === "center" ? "center" : slide.focus;

  return (
    <div className={cx(s.slide, preview && s.preview)} style={{ ["--overlay" as string]: String(slide.overlay / 100) }}>
      {still && (
        <picture>
          {slide.image_mobile && !v && <source media="(max-width: 640px)" srcSet={slide.image_mobile} />}
          <img src={still} alt="" className={s.bg} style={{ objectFit: slide.fit, objectPosition: pos }} draggable={false}
            onError={(e) => { if (slide.fallback && e.currentTarget.src !== slide.fallback) e.currentTarget.src = slide.fallback; }} />
        </picture>
      )}
      {showVideo && v?.source === "youtube" && (
        <iframe
          className={s.video}
          title={slide.title}
          tabIndex={-1}
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1${v.loop ? `&loop=1&playlist=${v.id}` : ""}`}
          allow="autoplay; encrypted-media"
        />
      )}
      {showVideo && v && v.source !== "youtube" && (
        <video className={s.videoFile} src={videoFileUrl(v)} autoPlay muted loop={v.loop} playsInline preload="metadata" poster={still || undefined}
          onError={() => setVideoFailed(true)} aria-hidden tabIndex={-1} />
      )}
      <div className={s.shade} aria-hidden />
      <div className={cx(s.content, s[`at-${slide.text_pos}`])}>
        <div className={s.copy}>
          {slide.label && <div className={s.label}>{slide.label}</div>}
          <h2 className={s.title}>{slide.title}</h2>
          {slide.desc && <p className={s.desc}>{slide.desc}</p>}
          {slide.button.text && slide.button.href && (
            preview ? <span className={s.button}>{slide.button.text}</span>
              : <Link href={slide.button.href} className={s.button} tabIndex={visible ? 0 : -1}>{slide.button.text}</Link>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The Hero: a horizontal carousel that moves to the next slide every 4 seconds. No arrows or dots.
 * It pauses while a visitor hovers or focuses it, and when the tab is in the background.
 * Scheduled slides appear and expire on their own (checked in the visitor's browser each minute).
 */
export function HeroCarousel({ slides, renderedAt }: { slides: LandingSlide[]; renderedAt: number }) {
  const [at, setAt] = useState(renderedAt);
  useEffect(() => {
    const tick = () => setAt(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 60_000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const live = slides.filter((sl) => isLive(sl, at));
  const n = live.length;

  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0); // 0..n (n = the copy of the first slide, for a seamless loop)
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // If the list shrinks (a slide expired), start over.
  const idx = index > n ? 0 : index;
  const current = n ? idx % n : 0;

  useEffect(() => {
    if (n < 2 || paused || hidden) return;
    const t = setTimeout(() => { setAnimate(!reduced); setIndex(reduced ? (idx + 1) % n : idx + 1); }, HERO.intervalMs);
    return () => clearTimeout(t);
  }, [idx, n, paused, hidden, reduced]);

  // After sliding onto the copy of the first slide, jump back to the real one without animation.
  const onEnd = useCallback(() => { if (idx >= n && n > 1) { setAnimate(false); setIndex(0); } }, [idx, n]);
  useEffect(() => {
    if (animate) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(r);
  }, [animate]);

  if (!n) return null;
  const track = n > 1 ? [...live, live[0]] : live;

  return (
    <section
      ref={root}
      className={s.hero}
      aria-roledescription="carousel"
      aria-label="Featured from PAHAD"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(root.current?.contains(document.activeElement) ?? false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false); }}
    >
      <div className={s.track} style={{ transform: `translateX(-${idx * 100}%)`, transition: animate && !reduced ? undefined : "none" }} onTransitionEnd={onEnd}>
        {track.map((sl, i) => {
          const real = i % n;
          const near = real === current || real === (current + 1) % n;
          return (
            <div key={`${sl.id}-${i}`} className={s.cell} role="group" aria-roledescription="slide" aria-label={`${real + 1} of ${n}`} aria-hidden={i !== idx}>
              <SlideView slide={sl} playing={near && i <= idx + 1} visible={i === idx} reducedMotion={reduced} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
