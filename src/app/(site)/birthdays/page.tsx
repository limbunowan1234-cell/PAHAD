import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { Cake } from "lucide-react";
import { EmptyState, PageHero } from "@/components/site/ui";
import { birthdayGroups, birthdayLabel } from "@/lib/birthdays";
import { getBirthdays } from "@/lib/data";
import { todayInIndia } from "@/lib/placements";
import { pageMetadata } from "@/lib/seo";
import type { Birthday } from "@/lib/types";

export const metadata: Metadata = pageMetadata({
  title: "Birthdays",
  description: "Birthdays of PAHAD members. Join us in sending warm wishes.",
  path: "/birthdays",
});

function Person({ b, big }: { b: Birthday & { inDays: number }; big?: boolean }) {
  return (
    <li className={big ? "rounded-[var(--radius-card)] border-2 border-coral bg-white p-6 text-center shadow-sm" : "flex items-center gap-4 rounded-2xl border border-line bg-white p-4"}>
      <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-sand font-display text-teal ${big ? "mx-auto h-28 w-28 text-4xl" : "h-14 w-14 text-xl"}`}>
        {b.photo ? <Image src={b.photo} alt="" fill sizes={big ? "112px" : "56px"} className="object-cover" /> : b.name.slice(0, 1).toUpperCase()}
      </span>
      <span className={big ? "mt-4 block" : "block"}>
        <span className={`block font-medium text-teal ${big ? "text-2xl" : "text-lg"}`}>{b.name}</span>
        {b.role && <span className="block text-sm text-muted">{b.role}</span>}
        <span className={`mt-1 flex items-center gap-1.5 text-sm font-semibold text-coral-700 ${big ? "justify-center" : ""}`}>
          <Cake className="h-4 w-4" aria-hidden /> {big ? "Today" : b.inDays === 1 ? `Tomorrow · ${birthdayLabel(b)}` : birthdayLabel(b)}
        </span>
        {big && b.note && <span className="mt-3 block text-muted">{b.note}</span>}
      </span>
    </li>
  );
}

/** Today's date is read per request (India time), so the page always shows the right birthdays. */
async function BirthdayList() {
  await connection();
  const { today, week, later } = birthdayGroups(await getBirthdays(), todayInIndia());
  if (!today.length && !week.length && !later.length) {
    return <EmptyState title="No birthdays in the next few weeks">Birthdays of PAHAD members appear here around the date.</EmptyState>;
  }
  return (
    <div className="space-y-14">
      {today.length > 0 && (
        <section aria-labelledby="bd-today">
          <h2 id="bd-today" className="text-3xl font-medium text-teal">Happy birthday!</h2>
          <p className="mt-2 text-muted">Celebrating today. Wishing you joy, health and many happy returns from all of us at PAHAD.</p>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{today.map((b) => <Person key={b.id} b={b} big />)}</ul>
        </section>
      )}
      {week.length > 0 && (
        <section aria-labelledby="bd-week">
          <h2 id="bd-week" className="text-2xl font-medium text-teal">This week</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{week.map((b) => <Person key={b.id} b={b} />)}</ul>
        </section>
      )}
      {later.length > 0 && (
        <section aria-labelledby="bd-later">
          <h2 id="bd-later" className="text-2xl font-medium text-teal">Coming up</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{later.map((b) => <Person key={b.id} b={b} />)}</ul>
        </section>
      )}
    </div>
  );
}

export default function BirthdaysPage() {
  return (
    <>
      <PageHero page="birthdays" eyebrow="Birthdays" title="Celebrating our people." intro="Birthdays of PAHAD members. Join us in sending them warm wishes." />
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[var(--radius-card)] bg-sand" />}>
          <BirthdayList />
        </Suspense>
      </section>
    </>
  );
}
