"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { keepValuesOnSubmit } from "@/lib/use-form-submit";
import { CheckCircle2, Loader2 } from "lucide-react";
import { applyForMembership, submitInquiry, suggestEvent, type FormState } from "@/app/actions/public";
import { submitNews } from "@/app/actions/news";
import { MAX_NEWS_PHOTOS, NEWS_CATEGORIES, NEWS_DISCLAIMER, NEWS_DISTRICTS } from "@/lib/news";
import { DEFAULT_MEMBER_CATEGORY, MAX_INTEREST_CHOICES, MEMBER_CATEGORIES } from "@/lib/membership";
import type { SubmissionKind } from "@/lib/types";

function Field({ label, name, error, required, children }: { label: string; name: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-coral-700" aria-hidden>*</span>}
      </label>
      {children}
      {error && <p id={`${name}-error`} className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

function Honeypot() {
  return (
    <div aria-hidden className="absolute left-[-9999px]">
      <label>
        Website <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

function Success({ message }: { message: string }) {
  return (
    <div role="status" className="rounded-[var(--radius-card)] bg-sage-100 p-8 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-teal" aria-hidden />
      <p className="mt-4 text-lg font-medium text-teal">{message}</p>
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className="btn btn-primary w-full disabled:opacity-60 sm:w-auto">
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

const err = (s: FormState, k: string) => s?.errors?.[k];
const aria = (s: FormState, k: string) => (s?.errors?.[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

export function InquiryForm({ defaultKind = "contact", showKind = true }: { defaultKind?: SubmissionKind; showKind?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitInquiry, null);
  if (state?.ok) return <Success message={state.message} />;
  return (
    <form method="post" onSubmit={keepValuesOnSubmit(action)} className="relative space-y-5" noValidate>
      <Honeypot />
      {state && !state.ok && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
      {showKind ? (
        <Field label="What is this about?" name="kind" required error={err(state, "kind")}>
          <select id="kind" name="kind" defaultValue={defaultKind} className="field">
            <option value="contact">General enquiry</option>
            <option value="idea">Share an idea or local need</option>
            <option value="volunteer">Volunteer my time or skills</option>
            <option value="collaborate">Collaboration or partnership</option>
            <option value="knowledge">Contribute knowledge or documentation</option>
          </select>
        </Field>
      ) : (
        <input type="hidden" name="kind" value={defaultKind} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" required error={err(state, "name")}>
          <input id="name" name="name" autoComplete="name" className="field" {...aria(state, "name")} />
        </Field>
        <Field label="Email" name="email" required error={err(state, "email")}>
          <input id="email" name="email" type="email" autoComplete="email" className="field" {...aria(state, "email")} />
        </Field>
        <Field label="Phone (optional)" name="phone">
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
        </Field>
        <Field label="Organisation (optional)" name="organisation">
          <input id="organisation" name="organisation" autoComplete="organization" className="field" />
        </Field>
      </div>
      <Field label="Message" name="message" required error={err(state, "message")}>
        <textarea id="message" name="message" rows={5} className="field" {...aria(state, "message")} />
      </Field>
      <p className="text-xs text-muted">
        Please don’t include passwords, identity numbers or other sensitive details. See our <Link href="/privacy" className="underline">privacy notice</Link>.
      </p>
      <Submit pending={pending}>Send message</Submit>
    </form>
  );
}


/** `interests`: the editable "Areas you'd like to contribute to" list (Admin → Members). */
export function MembershipForm({ interests }: { interests: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(applyForMembership, null);
  // At most MAX_INTEREST_CHOICES areas: the rest are disabled once that many are ticked.
  const [chosen, setChosen] = useState<string[]>([]);
  if (state?.ok) return <Success message={state.message} />;
  const full = chosen.length >= MAX_INTEREST_CHOICES;
  return (
    <form method="post" onSubmit={keepValuesOnSubmit(action)} className="relative space-y-6" noValidate>
      <Honeypot />
      {state && !state.ok && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-xl text-teal">About you</legend>
        <Field label="Full name" name="name" required error={err(state, "name")}>
          <input id="name" name="name" autoComplete="name" className="field" {...aria(state, "name")} />
        </Field>
        <Field label="Email" name="email" required error={err(state, "email")}>
          <input id="email" name="email" type="email" autoComplete="email" className="field" {...aria(state, "email")} />
        </Field>
        <Field label="Phone / WhatsApp" name="phone" required error={err(state, "phone")}>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" {...aria(state, "phone")} />
        </Field>
        <Field label="Town / area" name="area" required error={err(state, "area")}>
          <input id="area" name="area" placeholder="e.g. Darjeeling, Kalimpong, Siliguri" className="field" {...aria(state, "area")} />
        </Field>
        <Field label="Occupation or field (optional)" name="occupation">
          <input id="occupation" name="occupation" className="field" />
        </Field>
        <div className="space-y-2">
          <Field label="I am applying as" name="category">
            <select id="category" name="category" className="field" defaultValue={DEFAULT_MEMBER_CATEGORY}>
              {MEMBER_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm hover:bg-sand">
            <input type="checkbox" name="former_dsscolony" className="h-4 w-4 accent-teal" /> Former DSSCOLONY member
          </label>
        </div>
        <div className="sm:col-span-2">
          <Field label="Postal address (optional)" name="address">
            <input id="address" name="address" autoComplete="street-address" className="field" />
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 font-display text-xl text-teal">Areas you’d like to contribute to</legend>
        <p id="interests-hint" className="mb-3 text-sm text-muted" aria-live="polite">
          Choose up to {MAX_INTEREST_CHOICES}. {chosen.length > 0 && `${chosen.length} of ${MAX_INTEREST_CHOICES} chosen.`}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {interests.map((i) => {
            const on = chosen.includes(i);
            const locked = full && !on;
            return (
              <label
                key={i}
                className={`flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm ${locked ? "cursor-not-allowed opacity-50" : "hover:bg-sand"}`}
              >
                <input
                  type="checkbox"
                  name="interests"
                  value={i}
                  checked={on}
                  disabled={locked}
                  aria-describedby="interests-hint"
                  onChange={(e) => setChosen((c) => (e.target.checked ? [...c, i].slice(0, MAX_INTEREST_CHOICES) : c.filter((x) => x !== i)))}
                  className="h-4 w-4 accent-teal"
                />{" "}
                {i}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Field label="Why would you like to join? (optional)" name="motivation">
        <textarea id="motivation" name="motivation" rows={4} className="field" />
      </Field>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 accent-teal" {...aria(state, "consent")} />
          <span>
            I confirm the information is accurate and agree to the <Link href="/terms" className="underline">terms</Link> and{" "}
            <Link href="/privacy" className="underline">privacy notice</Link>. I understand that applying does not automatically confirm membership.
          </span>
        </label>
        {err(state, "consent") && <p id="consent-error" className="mt-1 text-sm text-red-700">{err(state, "consent")}</p>}
      </div>
      <Submit pending={pending}>Submit application</Submit>
    </form>
  );
}

/** pahad.org/submit-news: the public sends a news story; the Website Administrator reviews it for Khabar Darjeeling. */
export function NewsForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(submitNews, null);
  if (state?.ok) return <Success message={state.message} />;
  const check = (name: string, children: React.ReactNode, required = true) => (
    <div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-ink">
        <input type="checkbox" name={name} className="mt-1 h-4 w-4 shrink-0 accent-teal" {...aria(state, name)} />
        <span>{children}{required && <span className="text-coral-700" aria-hidden> *</span>}</span>
      </label>
      {err(state, name) && <p id={`${name}-error`} className="mt-1 text-sm text-red-700">{err(state, name)}</p>}
    </div>
  );
  return (
    <form method="post" onSubmit={keepValuesOnSubmit(action)} className="relative space-y-6" noValidate>
      <Honeypot />
      {state && !state.ok && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl text-teal">The story</legend>
        <Field label="Headline" name="headline" required error={err(state, "headline")}>
          <input id="headline" name="headline" maxLength={160} className="field" placeholder="e.g. Landslide blocks Pankhabari road near Kurseong" {...aria(state, "headline")} />
        </Field>
        <Field label="What happened?" name="story" required error={err(state, "story")}>
          <textarea id="story" name="story" rows={8} maxLength={8000} className="field" placeholder="What happened, where and when, who was involved, and how you know." {...aria(state, "story")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Place" name="place" required error={err(state, "place")}>
            <input id="place" name="place" maxLength={120} className="field" placeholder="Village, town or ward" {...aria(state, "place")} />
          </Field>
          <Field label="Area" name="district">
            <select id="district" name="district" defaultValue="" className="field">
              <option value="">Choose…</option>
              {NEWS_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="When did it happen?" name="happened_on" error={err(state, "happened_on")}>
            <input id="happened_on" name="happened_on" type="date" className="field" {...aria(state, "happened_on")} />
          </Field>
          <Field label="Category" name="category">
            <select id="category" name="category" defaultValue="Local news" className="field">
              {NEWS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl text-teal">Photos and video (optional)</legend>
        <Field label={`Photos (up to ${MAX_NEWS_PHOTOS}, 4 MB in total)`} name="photos" error={err(state, "photos")}>
          <input id="photos" name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" {...aria(state, "photos")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="…or a photo link" name="photo_link">
            <input id="photo_link" name="photo_link" type="url" className="field" placeholder="Google Drive or https:// link" />
          </Field>
          <Field label="Video link" name="video">
            <input id="video" name="video" type="url" className="field" placeholder="YouTube, Facebook or Drive link" />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 font-display text-xl text-teal">About you</legend>
        <p className="-mt-3 text-sm text-muted">Only PAHAD sees your contact details, to check the story with you. They are never shared with Khabar Darjeeling or anyone else.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name" name="name" required error={err(state, "name")}>
            <input id="name" name="name" autoComplete="name" className="field" {...aria(state, "name")} />
          </Field>
          <Field label="Email" name="email" error={err(state, "email")}>
            <input id="email" name="email" type="email" autoComplete="email" className="field" {...aria(state, "email")} />
          </Field>
          <Field label="Phone or WhatsApp" name="phone">
            <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
          </Field>
        </div>
        {check("credit", "Credit me by name if this is published.", false)}
      </fieldset>

      <div className="rounded-2xl border border-coral/50 bg-cream/60 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-coral-700">Please read: how your news is used</p>
        <p className="mt-2 text-sm leading-relaxed text-ink">{NEWS_DISCLAIMER}</p>
        <div className="mt-4 space-y-3">
          {check("consent", <>I agree that my news may be published and <strong>distributed to Khabar Darjeeling and other media outlets and partners</strong>.</>)}
          {check("truthful", "This is true to the best of my knowledge, and I took the photos or have permission to share them.")}
        </div>
      </div>

      <p className="text-xs text-muted">
        Don’t send passwords, identity numbers or anything that could put someone at risk. See our <Link href="/privacy" className="underline">privacy notice</Link>.
      </p>
      <Submit pending={pending}>Send news</Submit>
    </form>
  );
}

/** Events page: anyone (V1 Visitor) can suggest an event or activity. Arrives in Admin → Messages. */
export function EventSuggestForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(suggestEvent, null);
  if (state?.ok) return <Success message={state.message} />;
  return (
    <form method="post" onSubmit={keepValuesOnSubmit(action)} className="relative space-y-5" noValidate>
      <Honeypot />
      {state && !state.ok && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}
      <Field label="Event or activity" name="title" required error={err(state, "title")}>
        <input id="title" name="title" maxLength={160} className="field" placeholder="e.g. Clean-up drive at Senchal lake" {...aria(state, "title")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="When (if you know)" name="when">
          <input id="when" name="when" maxLength={80} className="field" placeholder="e.g. a Saturday in December" />
        </Field>
        <Field label="Where" name="place">
          <input id="place" name="place" maxLength={120} className="field" placeholder="Village, town or venue" />
        </Field>
      </div>
      <Field label="What happens, and who is it for?" name="details" required error={err(state, "details")}>
        <textarea id="details" name="details" rows={4} maxLength={3000} className="field" {...aria(state, "details")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Your name" name="name" required error={err(state, "name")}>
          <input id="name" name="name" autoComplete="name" className="field" {...aria(state, "name")} />
        </Field>
        <Field label="Email" name="email" required error={err(state, "email")}>
          <input id="email" name="email" type="email" autoComplete="email" className="field" {...aria(state, "email")} />
        </Field>
        <Field label="Phone (optional)" name="phone">
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="field" />
        </Field>
      </div>
      <Submit pending={pending}>Send suggestion</Submit>
    </form>
  );
}
