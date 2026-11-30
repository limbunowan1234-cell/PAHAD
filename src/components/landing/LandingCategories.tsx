import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LandingCategory } from "@/lib/landing";
import s from "./categories.module.css";

/** next/image only optimises hosts listed in next.config; other images load as they are. */
const optimisable = (src: string) => src.startsWith("/") || /^https:\/\/(lh3\.googleusercontent\.com|i\.ytimg\.com|[^/]+\.public\.blob\.vercel-storage\.com)\//.test(src);

/** Home page categories (Events, FRAME, TATWA…): added, edited, removed and reordered in Admin → Home Page. */
export function LandingCategories({ items }: { items: LandingCategory[] }) {
  if (!items.length) return null;
  return (
    <section className={s.section} aria-labelledby="categories-heading">
      <div className={s.inner}>
        <h2 id="categories-heading" className={s.heading}>Explore PAHAD</h2>
        <ul className={s.row}>
          {items.map((c) => {
            const external = /^https?:/.test(c.href);
            const body = (
              <>
                {c.image && <Image src={c.image} alt="" fill sizes="(max-width:640px) 78vw, 300px" className={s.bg} unoptimized={!optimisable(c.image)} />}
                <span className={s.shade} aria-hidden />
                <span className={s.body}>
                  {c.label && <span className={s.label}>{c.label}</span>}
                  <span className={s.title}>{c.title}</span>
                  {c.summary && <span className={s.summary}>{c.summary}</span>}
                  <span className={s.action}>{c.action} <ArrowRight size={14} strokeWidth={2.5} aria-hidden /></span>
                </span>
              </>
            );
            return (
              <li key={c.id}>
                {external
                  ? <a href={c.href} target="_blank" rel="noopener noreferrer" className={s.card}>{body}</a>
                  : <Link href={c.href} className={s.card}>{body}</Link>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
