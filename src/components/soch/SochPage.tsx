"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { registerOrganisation, registerVolunteer, requestVolunteers, type SochFormState } from "@/app/actions/soch";
import { SOCH } from "@/lib/soch";

type Partner = { id: string; name: string; category: string; district: string; focus: string; website: string };
type Data = { volunteers: number; organisations: number; districts: number; intakeOpen: boolean; partners: Partner[] };
type Options = {
  districts: string[]; skills: [string, string][]; interests: [string, string][]; availability: [string, string][];
  languages: string[]; ageGroups: string[]; orgCategories: string[];
};
type ModalKey = "volunteer" | "organisation" | "request" | "about" | null;

const cream = "#f5f3e9", green = "#0ea34a", teal = "#204e54", tealDark = "#173b40", blue = "#00449e";
const topo = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg width='180' height='180' viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 45 C 45 25, 75 65, 120 45 C 150 32, 165 52, 180 45 M0 95 C 50 75, 85 115, 135 90 C 158 78, 170 98, 180 95 M0 145 C 40 128, 90 162, 140 140 C 160 131, 172 148, 180 145' fill='none' stroke='%23204e54' stroke-width='0.8' stroke-opacity='0.055'/%3E%3C/svg%3E\")",
};
const wordmark = { fontFamily: "var(--font-soch), Georgia, serif" };
const input = "w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm text-neutral-900 focus:border-[#0ea34a] focus:outline-none focus:ring-2 focus:ring-[#0ea34a]/20";

function Field({ label, error, children, hint }: { label: string; error?: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-neutral-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-neutral-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-semibold text-red-700">{error}</span>}
    </label>
  );
}

function Checks({ name, items, error, cols = 2 }: { name: string; items: [string, string][]; error?: string; cols?: number }) {
  return (
    <div>
      <div className={`grid gap-1.5 ${cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
        {items.map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs text-neutral-800 has-[:checked]:border-[#0ea34a] has-[:checked]:bg-[#0ea34a]/5">
            <input type="checkbox" name={name} value={value} className="h-4 w-4 accent-[#0ea34a]" /> {label}
          </label>
        ))}
      </div>
      {error && <span className="mt-1 block text-xs font-semibold text-red-700">{error}</span>}
    </div>
  );
}

function Modal({ title, kicker, color, onClose, children }: { title: string; kicker: string; color: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="soch-modal-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5" style={{ background: cream }}>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{kicker}</span>
            <h2 id="soch-modal-title" className="mt-0.5 text-xl font-bold text-neutral-900">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-neutral-500 hover:bg-black/5 hover:text-neutral-900" aria-label="Close">✕</button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function Result({ state }: { state: SochFormState }) {
  if (!state) return null;
  return <p role={state.ok ? "status" : "alert"} className={`rounded-xl p-3 text-sm ${state.ok ? "bg-[#0ea34a]/10 text-[#0b5f2c]" : "bg-red-50 text-red-800"}`}>{state.message}</p>;
}

function VolunteerForm({ o, open }: { o: Options; open: boolean }) {
  const [state, action, pending] = useActionState(registerVolunteer, null);
  const e = state?.errors ?? {};
  if (state?.ok) return <Result state={state} />;
  if (!open) return <p className="text-sm text-neutral-700">The Volunteer Reserve isn&apos;t taking new applications right now. Please check back soon.</p>;
  return (
    <form action={action} className="space-y-4">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Result state={state} />
      <Field label="Full name *" error={e.name}><input name="name" required autoComplete="name" className={input} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email *" error={e.email}><input name="email" type="email" required autoComplete="email" className={input} /></Field>
        <Field label="Mobile number *" error={e.phone}><input name="phone" type="tel" required autoComplete="tel" className={input} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="District / region *" error={e.district}>
          <select name="district" required defaultValue="" className={input}><option value="" disabled>Choose…</option>{o.districts.map((d) => <option key={d}>{d}</option>)}</select>
        </Field>
        <Field label="Town, village or ward"><input name="locality" className={input} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Age group"><select name="age_group" defaultValue="" className={input}><option value="">Prefer not to say</option>{o.ageGroups.map((a) => <option key={a}>{a}</option>)}</select></Field>
        <Field label="Gender (optional)"><input name="gender" className={input} /></Field>
        <Field label="Occupation"><input name="occupation" className={input} placeholder="e.g. Student, Teacher" /></Field>
      </div>
      <Field label="Areas you'd like to help with *" error={e.interests}><Checks name="interests" items={o.interests} /></Field>
      <Field label="Skills"><Checks name="skills" items={o.skills} cols={3} /></Field>
      <Field label="Qualifications or training (optional)" hint="e.g. First-aid certificate, NSS, nursing, driving licence"><input name="qualifications" className={input} /></Field>
      <Field label="Languages"><Checks name="languages" items={o.languages.map((l) => [l, l])} cols={3} /></Field>
      <Field label="When are you usually free? *" error={e.availability}><Checks name="availability" items={o.availability} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Emergency contact name"><input name="emergency_name" className={input} /></Field>
        <Field label="Emergency contact phone"><input name="emergency_phone" type="tel" className={input} /></Field>
      </div>
      <Field label="PAHAD member number (if you are one)" hint="Optional. The Volunteer Reserve and PAHAD membership are separate; this only helps SOCH know you."><input name="member_no" className={input} /></Field>
      <Field label="Why would you like to volunteer? (optional)"><textarea name="motivation" rows={3} className={input} /></Field>
      <label className="flex items-start gap-2 text-sm text-neutral-800"><input type="checkbox" name="consent_share" className="mt-0.5 h-4 w-4 accent-[#0ea34a]" /> SOCH may share my name and phone number with a partner organisation <strong>only</strong> for a programme I agree to join.</label>
      <label className="flex items-start gap-2 text-sm text-neutral-800"><input type="checkbox" name="adult" className="mt-0.5 h-4 w-4 accent-[#0ea34a]" /> I am 18 or older. *</label>
      {e.adult && <span className="block text-xs font-semibold text-red-700">{e.adult}</span>}
      <label className="flex items-start gap-2 text-sm text-neutral-800"><input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-[#0ea34a]" /> <span>I agree to the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy notice</Link>, and that SOCH keeps my details to coordinate volunteering. *</span></label>
      {e.terms && <span className="block text-xs font-semibold text-red-700">{e.terms}</span>}
      <div className="flex justify-end pt-2">
        <button disabled={pending} className="rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60" style={{ background: green }}>{pending ? "Sending…" : "Complete registration"}</button>
      </div>
    </form>
  );
}

function OrganisationForm({ o }: { o: Options }) {
  const [state, action, pending] = useActionState(registerOrganisation, null);
  const e = state?.errors ?? {};
  if (state?.ok) return <Result state={state} />;
  return (
    <form action={action} className="space-y-4">
      <input type="text" name="website_url_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Result state={state} />
      <Field label="Organisation / agency name *" error={e.name}><input name="name" required className={input} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact person *" error={e.contact_person}><input name="contact_person" required className={input} /></Field>
        <Field label="Official email *" error={e.email}><input name="email" type="email" required className={input} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone"><input name="phone" type="tel" className={input} /></Field>
        <Field label="Website"><input name="website" className={input} placeholder="https://" /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="District / region *" error={e.district}><select name="district" required defaultValue="" className={input}><option value="" disabled>Choose…</option>{o.districts.map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Category *" error={e.category}><select name="category" required defaultValue="" className={input}><option value="" disabled>Choose…</option>{o.orgCategories.map((c) => <option key={c}>{c}</option>)}</select></Field>
      </div>
      <Field label="Registration number (optional)" hint="e.g. NGO DARPAN ID, society or trust registration"><input name="registration_no" className={input} /></Field>
      <Field label="Address"><input name="address" className={input} /></Field>
      <Field label="What does your organisation do?"><textarea name="focus" rows={3} className={input} /></Field>
      <label className="flex items-start gap-2 text-sm text-neutral-800"><input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-[#204e54]" /> These details are correct and I may act for this organisation. I understand SOCH reviews every registration. *</label>
      {e.terms && <span className="block text-xs font-semibold text-red-700">{e.terms}</span>}
      <div className="flex justify-end pt-2">
        <button disabled={pending} className="rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60" style={{ background: teal }}>{pending ? "Sending…" : "Submit organisation"}</button>
      </div>
    </form>
  );
}

function RequestForm({ o }: { o: Options }) {
  const [state, action, pending] = useActionState(requestVolunteers, null);
  const e = state?.errors ?? {};
  if (state?.ok && state.ref) {
    return (
      <div className="space-y-3 text-sm text-neutral-800">
        <p className="rounded-xl bg-[#0ea34a]/10 p-3 text-[#0b5f2c]">Your request has reached SOCH. We&apos;ve also emailed you these details.</p>
        <p>Reference: <strong className="font-mono">{state.ref}</strong></p>
        <p>Tracking code: <strong className="font-mono">{state.code}</strong></p>
        <p>Keep both to <Link href="/soch/status" className="font-semibold underline">check the status</Link>. SOCH reviews every request and chooses the volunteers itself.</p>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="text" name="website_url_hp" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <Result state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation *" error={e.org_name}><input name="org_name" required className={input} /></Field>
        <Field label="Contact person *" error={e.contact_name}><input name="contact_name" required className={input} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email *" error={e.email}><input name="email" type="email" required className={input} /></Field>
        <Field label="Phone"><input name="phone" type="tel" className={input} /></Field>
      </div>
      <Field label="Programme or activity *" error={e.title}><input name="title" required className={input} placeholder="e.g. Spring clean-up drive at Chowrasta" /></Field>
      <Field label="What would volunteers do? *" error={e.description}><textarea name="description" rows={4} required className={input} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Volunteers needed *" error={e.volunteers_needed}><input name="volunteers_needed" type="number" min={1} max={500} required className={input} /></Field>
        <Field label="Start date *" error={e.start_date}><input name="start_date" type="date" required className={input} /></Field>
        <Field label="End date" error={e.end_date}><input name="end_date" type="date" className={input} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="District / region *" error={e.district}><select name="district" required defaultValue="" className={input}><option value="" disabled>Choose…</option>{o.districts.map((d) => <option key={d}>{d}</option>)}</select></Field>
        <Field label="Venue / location"><input name="location" className={input} /></Field>
      </div>
      <Field label="Skills that would help"><Checks name="skills" items={o.skills} cols={3} /></Field>
      <label className="flex items-start gap-2 text-sm text-neutral-800"><input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-[#00449e]" /> I understand SOCH reviews this request and chooses and deploys the volunteers. Organisations don&apos;t get access to the volunteer list. *</label>
      {e.terms && <span className="block text-xs font-semibold text-red-700">{e.terms}</span>}
      <div className="flex justify-end pt-2">
        <button disabled={pending} className="rounded-full px-6 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-60" style={{ background: blue }}>{pending ? "Sending…" : "Send request"}</button>
      </div>
    </form>
  );
}

/** The SOCH Volunteer Reserve page (/soch), from the SOCH design, with real counts and approved partners only. */
export function SochPage({ data, options }: { data: Data; options: Options }) {
  const [modal, setModal] = useState<ModalKey>(null);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState("all");
  const close = () => setModal(null);
  const open = (m: ModalKey) => { setMenu(false); setModal(m); };
  const categories = [...new Set(data.partners.map((p) => p.category))];
  const shown = data.partners.filter((p) => filter === "all" || p.category === filter);
  const stats = [
    { n: data.volunteers ? data.volunteers.toLocaleString("en-IN") : "Open", l: data.volunteers ? "Registered volunteers" : "Volunteer registration", c: green },
    { n: data.organisations ? String(data.organisations) : "Open", l: data.organisations ? "Partner organisations" : "Organisation registration", c: blue },
    { n: "3 Regions", l: "Darjeeling, Kalimpong & Sikkim", c: teal },
    { n: "SOCH-VR", l: "Your permanent volunteer ID", c: teal },
  ];

  return (
    <div className="flex flex-col bg-[#f5f3e9] text-neutral-900 selection:bg-[#0ea34a] selection:text-white">
      <header className="relative flex w-full flex-col overflow-hidden px-5 pb-14 pt-5 sm:px-10 sm:pb-20 sm:pt-7 lg:px-14" style={{ ...topo, background: cream }}>
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-[260px] w-[540px] -translate-x-1/2 rounded-full bg-[#0ea34a]/[0.04] blur-3xl" />
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between">
          <Link href="/" className="group inline-flex items-center gap-3 rounded-full transition-transform hover:scale-[1.03]" aria-label="PAHAD home">
            <Image src="/images/emblem.png" alt="" width={64} height={64} className="h-14 w-14 sm:h-16 sm:w-16" />
            <span className="hidden flex-col text-left md:flex">
              <span className="text-xs font-extrabold uppercase tracking-widest" style={{ color: teal }}>PAHAD</span>
              <span className="text-[11px] font-medium text-neutral-600">Darjeeling • Kalimpong • Sikkim</span>
            </span>
          </Link>
          <div className="flex items-center gap-3 rounded-full border border-black/[0.06] bg-white/75 px-3 py-1.5 backdrop-blur-sm sm:gap-5">
            <Link href="/soch/status" className="rounded-full px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-[#f5f3e9]">Track a request</Link>
            <span aria-hidden className="h-5 w-px bg-neutral-200" />
            <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="rounded-full p-2 hover:bg-[#f5f3e9]" style={{ color: teal }}>
              <svg className="h-6 w-7" viewBox="0 0 44 34" fill="currentColor" aria-hidden><rect x="2" y="3" width="40" height="4.2" rx="2.1" /><rect x="2" y="14.9" width="40" height="4.2" rx="2.1" /><rect x="2" y="26.8" width="40" height="4.2" rx="2.1" /></svg>
            </button>
          </div>
        </div>
        <div className="relative z-10 mx-auto mb-2 mt-8 w-full max-w-3xl px-2 text-center sm:mt-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-white/80 px-3.5 py-1" style={{ borderColor: "rgba(32,78,84,.15)" }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: green }} />
            <span className="text-[11px] font-bold uppercase tracking-wider sm:text-xs" style={{ color: teal }}>A Directorate of PAHAD</span>
          </div>
          <p className="text-sm font-semibold tracking-tight text-neutral-900 sm:text-base md:text-[18px]">{SOCH.directorate}</p>
          <h1 className="mb-2.5 mt-3 select-none text-6xl italic leading-[1.03] sm:mt-4 sm:text-7xl md:text-[92px]" style={{ ...wordmark, color: green }}>Soch</h1>
          <p className="text-sm font-medium text-neutral-700 sm:text-base md:text-[17.5px]">Shaping our community happiness</p>
          <div aria-hidden className="mx-auto mt-5 flex items-center justify-center gap-1.5">
            <span className="h-0.5 w-8 rounded-full bg-[#204e54]/30" /><span className="h-2 w-2 rounded-full" style={{ background: green }} /><span className="h-0.5 w-8 rounded-full bg-[#204e54]/30" />
          </div>
        </div>
      </header>

      <section className="w-full border-y border-black/[0.05] bg-white px-5 py-12 sm:px-8 sm:py-16 md:py-[72px]">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-4xl font-bold italic tracking-tight sm:text-5xl md:text-[62px]" style={{ color: blue }}>Volunteer Reserve</h2>
          <p className="mx-auto mt-3 max-w-2xl text-xs font-semibold leading-relaxed text-neutral-800 sm:mt-4 sm:text-sm md:text-[16px]">{SOCH.tagline} Building communities through collective responsibility and voluntary action.</p>
          <div className="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-4 border-t border-neutral-100 pt-7 sm:mt-10 sm:grid-cols-4 sm:gap-6">
            {stats.map((s) => (
              <div key={s.l} className="px-2">
                <p className="text-xl font-extrabold tracking-tight sm:text-2xl" style={{ color: s.c }}>{s.n}</p>
                <p className="mt-0.5 text-[11px] font-medium text-neutral-500 sm:text-xs">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Join or request volunteers" className="flex w-full flex-col items-center justify-center px-5 py-12 sm:px-8 sm:py-16" style={topo}>
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap sm:gap-5">
          <button type="button" onClick={() => open("volunteer")} className="inline-flex w-full min-w-[225px] items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-md transition hover:shadow-lg active:scale-[0.98] sm:w-auto sm:text-[15px]" style={{ background: green }}>Register as Volunteer →</button>
          <button type="button" onClick={() => open("organisation")} className="inline-flex w-full min-w-[235px] items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-md transition hover:shadow-lg active:scale-[0.98] sm:w-auto sm:text-[15px]" style={{ background: teal }}>Register as Organisation →</button>
          <button type="button" onClick={() => open("request")} className="inline-flex w-full min-w-[225px] items-center justify-center gap-2.5 rounded-full border-2 bg-white px-7 py-3 text-sm font-bold tracking-wide shadow-sm transition hover:shadow-md active:scale-[0.98] sm:w-auto sm:text-[15px]" style={{ borderColor: blue, color: blue }}>Request Volunteers →</button>
        </div>
        <p className="mt-4 text-center text-xs text-neutral-500">Open to citizens, youth collectives, SHGs, NGOs &amp; institutions across Darjeeling, Kalimpong &amp; Sikkim. Volunteers must be 18 or older.</p>
      </section>

      <section id="partners" aria-labelledby="partners-h" className="w-full border-t border-black/[0.05] bg-white px-5 py-16 sm:px-10 lg:px-14">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider" style={{ background: cream, borderColor: "rgba(32,78,84,.15)", color: teal }}>PAHAD Collaborative Network</span>
            <h2 id="partners-h" className="mt-3 text-3xl font-bold italic tracking-tight sm:text-4xl md:text-[46px]" style={{ color: blue }}>Partner Organisations</h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-[15.5px]">Organisations registered with SOCH. They request volunteers for their programmes; SOCH reviews every request and deploys the volunteers.</p>
          </div>
          {data.partners.length > 0 ? (
            <>
              {categories.length > 1 && (
                <div role="tablist" aria-label="Filter partners" className="mt-8 flex flex-wrap items-center justify-center gap-2">
                  {["all", ...categories].map((c) => (
                    <button key={c} type="button" role="tab" aria-selected={filter === c} onClick={() => setFilter(c)}
                      className={`rounded-full px-4 py-2 text-xs transition ${filter === c ? "font-bold text-white" : "font-semibold text-neutral-700 hover:bg-neutral-200/70"}`} style={{ background: filter === c ? teal : cream }}>
                      {c === "all" ? `All partners (${data.partners.length})` : c}
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((p, i) => (
                  <article key={p.id} className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200/90 bg-[#f5f3e9]/60 p-6 transition hover:-translate-y-1 hover:bg-white hover:shadow-xl">
                    <div className="absolute inset-x-0 top-0 h-1" style={{ background: [teal, green, blue][i % 3] }} />
                    <div>
                      <span className="inline-flex rounded-full border border-neutral-200/80 bg-white px-3 py-1 text-[11px] font-semibold" style={{ color: teal }}>📍 {p.district}</span>
                      <h3 className="mt-4 text-lg font-bold text-neutral-900">{p.name}</h3>
                      {p.focus && <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 sm:text-sm">{p.focus}</p>}
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-neutral-200/70 pt-3.5 text-xs">
                      <span className="font-semibold text-neutral-700">{p.category}</span>
                      {p.website && /^https?:\/\//.test(p.website) && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="font-bold" style={{ color: green }}>Website ↗</a>}
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <p className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">Partner organisations will be listed here once SOCH approves them. Is your organisation working in the hills? Register it below.</p>
          )}
          <div className="relative mt-12 flex flex-col items-center justify-between gap-6 overflow-hidden rounded-3xl px-6 py-7 text-center text-white shadow-lg sm:px-10 sm:py-9 md:flex-row md:text-left" style={{ background: `linear-gradient(135deg, ${teal}, ${tealDark})` }}>
            <div className="relative z-10 max-w-2xl">
              <span className="mb-1.5 inline-block text-[11px] font-bold uppercase tracking-widest text-emerald-300">Institutional empanelment</span>
              <h3 className="text-lg font-bold text-white sm:text-xl">Represent an NGO, SHG, educational institution or civic agency?</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80 sm:text-sm">Register with SOCH to request trained volunteers for your programmes across Darjeeling, Kalimpong &amp; Sikkim.</p>
            </div>
            <button type="button" onClick={() => open("organisation")} className="relative z-10 w-full shrink-0 rounded-full px-7 py-3.5 text-xs font-bold tracking-wide text-white shadow-md md:w-auto sm:text-sm" style={{ background: green }}>Partner with us →</button>
          </div>
        </div>
      </section>

      <section className="w-full px-5 pb-10 pt-12 text-white/85 sm:px-10 lg:px-14" style={{ background: tealDark }}>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3"><span className="text-4xl italic leading-none text-emerald-400" style={wordmark}>Soch</span><span className="h-6 w-px bg-white/20" /><span className="text-xs font-bold uppercase tracking-widest text-white">PAHAD • {SOCH.code}</span></div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-white/75 sm:text-sm">{SOCH.directorate}: shaping our community happiness across Darjeeling, Kalimpong &amp; Sikkim.</p>
          </div>
          <div className="md:col-span-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Quick access</h2>
            <ul className="space-y-2 text-xs text-white/75 sm:text-sm">
              <li><button type="button" onClick={() => open("volunteer")} className="hover:text-white">Register as volunteer</button></li>
              <li><button type="button" onClick={() => open("organisation")} className="hover:text-white">Register as organisation</button></li>
              <li><button type="button" onClick={() => open("request")} className="hover:text-white">Request volunteers</button></li>
              <li><Link href="/soch/status" className="hover:text-white">Track a request</Link></li>
            </ul>
          </div>
          <div className="md:col-span-3">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">Parent institution</h2>
            <p className="text-xs leading-relaxed text-white/75 sm:text-sm">A directorate of <strong className="text-white">PAHAD</strong>. The Volunteer Reserve is separate from PAHAD membership.</p>
            <button type="button" onClick={() => open("about")} className="mt-3 text-xs font-bold text-emerald-300 hover:text-emerald-200">Learn about the directorate →</button>
          </div>
        </div>
      </section>

      {menu && (
        <div className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
          <div className="ml-auto flex h-full w-full max-w-sm flex-col justify-between overflow-y-auto p-6 shadow-2xl sm:p-8" style={{ background: cream }}>
            <div>
              <div className="flex items-center justify-between border-b border-neutral-200 pb-6">
                <div><p className="text-3xl italic leading-none" style={{ ...wordmark, color: green }}>Soch</p><p className="mt-1 text-xs text-neutral-600">Darjeeling • Kalimpong • Sikkim</p></div>
                <button type="button" onClick={() => setMenu(false)} className="rounded-full p-2.5 hover:bg-black/5" style={{ color: teal }} aria-label="Close menu">✕</button>
              </div>
              <nav className="mt-6 space-y-2">
                <a href="#partners" onClick={() => setMenu(false)} className="block rounded-xl px-4 py-3 font-semibold text-neutral-900 hover:bg-white">Partner organisations</a>
                <button type="button" onClick={() => open("volunteer")} className="w-full rounded-xl px-4 py-3 text-left font-semibold text-neutral-900 hover:bg-white">Volunteer registration</button>
                <button type="button" onClick={() => open("organisation")} className="w-full rounded-xl px-4 py-3 text-left font-semibold text-neutral-900 hover:bg-white">Organisation registration</button>
                <button type="button" onClick={() => open("request")} className="w-full rounded-xl px-4 py-3 text-left font-semibold text-neutral-900 hover:bg-white">Request volunteers</button>
                <Link href="/soch/status" className="block rounded-xl px-4 py-3 font-semibold text-neutral-900 hover:bg-white">Track a request</Link>
                <button type="button" onClick={() => open("about")} className="w-full rounded-xl px-4 py-3 text-left font-semibold text-neutral-900 hover:bg-white">About the directorate</button>
                <Link href="/" className="block rounded-xl px-4 py-3 font-semibold text-neutral-900 hover:bg-white">PAHAD home</Link>
              </nav>
            </div>
            <div className="border-t border-neutral-200 pt-6 text-xs"><p className="font-semibold text-neutral-800">{SOCH.directorate}</p><p className="mt-0.5 font-medium" style={{ color: teal }}>A Directorate of PAHAD</p><p className="mt-1 text-neutral-500">{SOCH.tagline}</p></div>
          </div>
        </div>
      )}

      {modal === "volunteer" && <Modal title="Register as volunteer" kicker={`PAHAD • ${SOCH.module}`} color={green} onClose={close}><VolunteerForm o={options} open={data.intakeOpen} /></Modal>}
      {modal === "organisation" && <Modal title="Register as organisation" kicker="PAHAD partner network" color={teal} onClose={close}><OrganisationForm o={options} /></Modal>}
      {modal === "request" && <Modal title="Request volunteers" kicker="External assistance" color={blue} onClose={close}><RequestForm o={options} /></Modal>}
      {modal === "about" && (
        <Modal title="About SOCH Volunteer Reserve" kicker="PAHAD initiative" color={blue} onClose={close}>
          <div className="space-y-3 text-sm leading-relaxed text-neutral-700">
            <p><strong>SOCH</strong> ({SOCH.fullName}) is PAHAD&apos;s {SOCH.directorate}, connecting citizens, youth and grassroots organisations across <strong>Darjeeling, Kalimpong &amp; Sikkim</strong>.</p>
            <p>Through the <strong>Volunteer Reserve</strong>, SOCH registers and verifies volunteers, keeps their skills and availability up to date, and mobilises them for PAHAD programmes and for requests from partner organisations. Approved volunteers receive a permanent SOCH-VR ID.</p>
            <p>The Volunteer Reserve is separate from PAHAD membership: being a volunteer doesn&apos;t make you a member, and being a member doesn&apos;t make you a volunteer. You can be either, or both.</p>
            <p>Organisations never get access to the volunteer list. SOCH reviews every request, chooses the volunteers, and shares a volunteer&apos;s contact details with an organisation only when that volunteer has agreed.</p>
            <div className="flex justify-end pt-3"><button type="button" onClick={close} className="rounded-full px-6 py-2.5 text-sm font-bold text-white" style={{ background: blue }}>Got it</button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
