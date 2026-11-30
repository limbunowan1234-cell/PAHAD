import Link from "next/link";
import { redirect } from "next/navigation";
import {
  deleteCategory, deleteSlide, deleteSpace, moveCategory, moveSlide, moveSpace, publishSlide, resetCategories, resetSpaces, saveCategory, saveExploreAndFooter, saveHeaderAsset, saveSlide,
  saveSpace, toggleCategory, toggleSlide, toggleSpace,
} from "../../landing-actions";
import { ActionButton, AdminForm, Disclosure } from "@/components/admin/client";
import { Badge, Card, Field, Notice, PageHeader } from "@/components/admin/ui";
import { SlideView } from "@/components/landing/HeroCarousel";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  DIRECTORATES_SETTING, DIRECTORATE_STYLES, MAX_DIRECTORATES, parseDirectorates, STYLE_COLORS, STYLE_LABEL, type Directorate,
  ASSET_SETTING, CATEGORIES_SETTING, MAX_CATEGORIES, parseCategories, type LandingCategory, EXPLORE_SETTING, FOOTER_SETTING, HERO, MAX_ASSET_HTML, parseAsset, parseExplore,
  parseFooter, parseSlides, SLIDE_LABELS, SLIDES_SETTING, slideState, videoLink, type LandingSlide,
} from "@/lib/landing";
import { can, canView } from "@/lib/permissions";

export const metadata = { title: "Home Page" };

/** ISO → "2026-12-01T09:30" in India time, for datetime-local fields. */
const toLocal = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 16) : "");
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

const TONE = { Live: "green", Draft: "grey", Hidden: "grey", Scheduled: "amber", Expired: "red" } as const;

function DirectorateFields({ d }: { d?: Directorate }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {d && <input type="hidden" name="id" value={d.id} />}
      <Field label="Short name *" hint="Shown on the spine and cover, e.g. TATWA."><input name="name" required maxLength={24} defaultValue={d?.name} className="field" /></Field>
      <Field label="Number" hint="e.g. 01"><input name="code" maxLength={4} defaultValue={d?.code} className="field" /></Field>
      <Field label="What the letters stand for" className="sm:col-span-2"><input name="fullName" maxLength={120} defaultValue={d?.fullName} className="field" /></Field>
      <Field label="Area" hint="e.g. Research & Knowledge"><input name="area" maxLength={60} defaultValue={d?.area} className="field" /></Field>
      <Field label="Look (spine pattern and colours)">
        <select name="style" defaultValue={d?.style ?? "tatwa"} className="field">
          {DIRECTORATE_STYLES.map((k) => <option key={k} value={k}>{STYLE_LABEL[k]}</option>)}
        </select>
      </Field>
      <Field label="What it does, in plain words" className="sm:col-span-2"><textarea name="summary" rows={2} maxLength={300} defaultValue={d?.summary} className="field" /></Field>
      <Field label="Focus areas" className="sm:col-span-2" hint="One per line, up to 4."><textarea name="focus" rows={3} defaultValue={d?.focus.join("\n")} className="field" /></Field>
      <Field label="Page it opens *" hint="A page on this site, e.g. /tatwa, or an https address."><input name="href" required maxLength={300} defaultValue={d?.href} className="field" /></Field>
      <Field label="Button text"><input name="action" maxLength={30} defaultValue={d?.action} className="field" placeholder="Open" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="hidden" defaultChecked={d?.hidden} /> Hidden</label>
    </div>
  );
}

function CategoryFields({ c }: { c?: LandingCategory }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="Title *"><input name="title" required maxLength={60} defaultValue={c?.title} className="field" placeholder="e.g. Events" /></Field>
      <Field label="Small tag"><input name="label" maxLength={60} defaultValue={c?.label} className="field" placeholder="e.g. Gatherings & workshops" /></Field>
      <Field label="Short description" className="sm:col-span-2"><input name="summary" maxLength={200} defaultValue={c?.summary} className="field" /></Field>
      <Field label="Page it opens *" hint="A page on this site, e.g. /events, or an https address."><input name="href" required maxLength={300} defaultValue={c?.href} className="field" /></Field>
      <Field label="Button text"><input name="action" maxLength={30} defaultValue={c?.action} className="field" placeholder="Open" /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="hidden" defaultChecked={c?.hidden} /> Hidden</label>
      <ImageFields name="image" label="Card photo" value={c?.image} hint="A tall or square photo works best. JPG, PNG or WebP up to 4 MB." />
    </div>
  );
}

function ImageFields({ name, label, value, hint }: { name: string; label: string; value?: string; hint?: string }) {
  return (
    <div className="space-y-2 rounded-xl border border-line p-3 sm:col-span-2">
      <p className="label">{label}</p>
      <input type="hidden" name={name === "image" ? "image" : name === "mobile" ? "image_mobile" : name} value={value ?? ""} />
      {value && <p className="truncate text-xs text-muted">Now: {value}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Upload" hint={hint}><input type="file" name={`${name}_file`} accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" /></Field>
        <Field label="…or embed using a link"><input name={`${name}_link`} type="url" className="field" placeholder="https://… or a Google Drive link" /></Field>
      </div>
      {value && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={`${name}_link_clear`} /> Remove this image</label>}
    </div>
  );
}

function SlideFields({ s }: { s?: LandingSlide }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {s && <input type="hidden" name="id" value={s.id} />}
      <Field label="Label" hint="The small tag above the title, by category.">
        <input name="label" list="slide-labels" defaultValue={s?.label} maxLength={60} className="field" placeholder="e.g. Events" />
      </Field>
      <Field label="Title *"><input name="title" required maxLength={140} defaultValue={s?.title} className="field" /></Field>
      <Field label="Description" className="sm:col-span-2"><textarea name="desc" rows={2} maxLength={400} defaultValue={s?.desc} className="field" /></Field>
      <Field label="Button text" hint="Leave empty for no button."><input name="button_text" maxLength={40} defaultValue={s?.button.text} className="field" placeholder="e.g. Learn more" /></Field>
      <Field label="Button link"><input name="button_href" maxLength={300} defaultValue={s?.button.href} className="field" placeholder="/about or https://…" /></Field>

      <Field label="Background">
        <select name="media" defaultValue={s?.media ?? "image"} className="field">
          <option value="image">Image</option>
          <option value="video">Video (plays silently)</option>
        </select>
      </Field>
      <Field label="Video link (for a video background)" hint="YouTube or Google Drive (shared: anyone with the link). Always plays without sound.">
        <input name="video" defaultValue={videoLink(s?.video ?? null)} className="field" placeholder="https://youtu.be/… or https://drive.google.com/file/d/…" />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="video_loop" defaultChecked={s?.video ? s.video.loop : true} /> Loop the video
      </label>

      <ImageFields name="image" label="Background image (desktop)" value={s?.image} hint="JPG, PNG or WebP up to 4 MB. Wide photos (at least 1920 px) work best." />
      <ImageFields name="mobile" label="Phone image (optional)" value={s?.image_mobile} hint="A taller photo for phones. Leave empty to use the desktop image." />
      <ImageFields name="fallback" label="Fallback image for video" value={s?.fallback} hint="Shown while the video loads, or if it can't play." />

      <Field label="Image display">
        <select name="fit" defaultValue={s?.fit ?? "cover"} className="field">
          <option value="cover">Fill the space (may crop)</option>
          <option value="contain">Show the whole image</option>
        </select>
      </Field>
      <Field label="Image position" hint="Which part stays in view when cropped.">
        <select name="focus" defaultValue={s?.focus ?? "center"} className="field">
          {["center", "top", "bottom", "left", "right"].map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
        </select>
      </Field>
      <Field label="Overlay darkness (%)" hint="0 = none, 90 = very dark. Keeps the text readable.">
        <input name="overlay" type="number" min={0} max={90} step={5} defaultValue={s?.overlay ?? 45} className="field" />
      </Field>
      <Field label="Text position">
        <select name="text_pos" defaultValue={s?.text_pos ?? "left"} className="field">
          <option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
        </select>
      </Field>

      <Field label="Status">
        <select name="status" defaultValue={s?.status ?? "draft"} className="field">
          <option value="draft">Draft (not on the website)</option>
          <option value="published">Published</option>
        </select>
      </Field>
      <Field label="Show on the website">
        <select name="enabled" defaultValue={s && !s.enabled ? "off" : "on"} className="field">
          <option value="on">Enabled</option><option value="off">Disabled (hidden)</option>
        </select>
      </Field>
      <Field label="Publish from (India time)" hint="Empty = straight away."><input name="publish_at" type="datetime-local" defaultValue={toLocal(s?.publish_at ?? "")} className="field" /></Field>
      <Field label="Expire at (India time)" hint="Empty = never."><input name="expire_at" type="datetime-local" defaultValue={toLocal(s?.expire_at ?? "")} className="field" /></Field>
    </div>
  );
}

export default async function LandingAdmin() {
  const user = await requireUser();
  if (!canView(user.role, "landing.manage")) redirect("/admin");
  const manage = can(user.role, "landing.manage");
  const [slidesRow, exploreRow, footerRow, assetRow, categoriesRow, spacesRow] = await Promise.all([SLIDES_SETTING, EXPLORE_SETTING, FOOTER_SETTING, ASSET_SETTING, CATEGORIES_SETTING, DIRECTORATES_SETTING].map((id) => db.get("settings", id)));
  const spaces = parseDirectorates(spacesRow?.value);
  const categories = parseCategories(categoriesRow?.value);
  const asset = parseAsset(assetRow?.value);
  const slides = parseSlides(slidesRow?.value);
  const explore = parseExplore(exploreRow?.value);
  const footer = parseFooter(footerRow?.value);
  const list = slides ?? [];
  const full = list.length >= HERO.maxSlides;

  return (
    <>
      <PageHeader title="Home Page" description="The Hero slides, categories, header asset and footer links on the home page, and the directorates book on the About page. Only the President (Super Admin) can change them." />
      <datalist id="slide-labels">{SLIDE_LABELS.map((l) => <option key={l} value={l} />)}</datalist>

      <section className="mb-10">
        <h2 className="mb-1 font-display text-2xl text-teal">Hero slides</h2>
        <p className="mb-4 text-sm text-muted">
          Slides move sideways on their own every {HERO.intervalMs / 1000} seconds, with no arrows or dots. At most {HERO.maxSlides} slides, counting drafts and scheduled ones ({list.length} of {HERO.maxSlides} used).
          Videos always play without sound. The carousel pauses when a visitor points at it or uses the keyboard, and doesn&apos;t move for visitors who turn off motion on their device.
        </p>
        {!slides && <Notice>No slides added yet, so the home page shows PAHAD&apos;s built-in photos and home-page videos. Once you add a slide, only your slides are shown.</Notice>}

        {manage && (
          <div className="mb-6">
            {full ? (
              <Notice tone="warn">All {HERO.maxSlides} slides are used. Delete a slide to add a new one.</Notice>
            ) : (
              <Disclosure summary="Add a slide" defaultOpen={list.length === 0}>
                <AdminForm action={saveSlide} submitLabel="Add slide" resetOnSuccess><SlideFields /></AdminForm>
              </Disclosure>
            )}
          </div>
        )}

        <ol className="space-y-4">
          {list.map((s, i) => {
            const state = slideState(s);
            return (
              <li key={s.id} className="rounded-2xl border border-line bg-white p-4">
                <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr]">
                  <div className="overflow-hidden rounded-[14px]" aria-label="Preview">
                    <SlideView slide={s} playing={false} preview />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{i + 1}. {s.title} <Badge tone={TONE[state]}>{state}</Badge></p>
                    <p className="mt-1 text-sm text-muted">
                      {s.media === "video" && s.video ? `Video (${s.video.source === "youtube" ? "YouTube" : s.video.source === "drive" ? "Google Drive" : "file"}${s.video.loop ? ", loops" : ""})` : "Image"}
                      {s.label ? ` · ${s.label}` : ""}{s.button.text ? ` · Button: ${s.button.text} → ${s.button.href}` : ""}
                    </p>
                    {(s.publish_at || s.expire_at) && (
                      <p className="mt-1 text-sm text-muted">{s.publish_at ? `From ${when(s.publish_at)}` : "From now"}{s.expire_at ? ` · until ${when(s.expire_at)}` : ""}</p>
                    )}
                    {manage && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        <ActionButton variant="primary" action={publishSlide.bind(null, s.id)}>{s.status === "draft" ? "Publish" : "Move to drafts"}</ActionButton>
                        <ActionButton action={toggleSlide.bind(null, s.id)}>{s.enabled ? "Hide" : "Unhide"}</ActionButton>
                        {i > 0 && <ActionButton action={moveSlide.bind(null, s.id, -1)}>↑ Move up</ActionButton>}
                        {i < list.length - 1 && <ActionButton action={moveSlide.bind(null, s.id, 1)}>↓ Move down</ActionButton>}
                        <ActionButton variant="danger" confirm={`Delete the slide “${s.title}”?`} action={deleteSlide.bind(null, s.id)}>Delete</ActionButton>
                      </div>
                    )}
                  </div>
                </div>
                {manage && (
                  <div className="mt-3"><Disclosure summary="Edit"><AdminForm action={saveSlide}><SlideFields s={s} /></AdminForm></Disclosure></div>
                )}
              </li>
            );
          })}
        </ol>
        {list.length > 0 && <p className="mt-3 text-xs text-muted">Tip: save a slide as a Draft first and check its preview here, then press Publish.</p>}
      </section>

      <section className="mb-10">
        <h2 className="mb-1 font-display text-2xl text-teal">Categories</h2>
        <p className="mb-4 text-sm text-muted">Photo cards right under the Hero (Events, FRAME, TATWA…), in this order. Add, edit, remove, hide or move them (up to {MAX_CATEGORIES}).</p>
        {manage && (
          <div className="mb-6 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <Disclosure summary="Add a category"><AdminForm action={saveCategory} submitLabel="Add category" resetOnSuccess><CategoryFields /></AdminForm></Disclosure>
            </div>
            <ActionButton confirm="Replace your categories with the built-in list?" action={resetCategories}>Reset to built-in categories</ActionButton>
          </div>
        )}
        <ol className="space-y-3">
          {categories.map((c, i) => (
            <li key={c.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of any image address */}
                  {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{i + 1}. {c.title} {c.hidden && <Badge>Hidden</Badge>}</p>
                  <p className="text-sm text-muted">{c.label ? `${c.label} · ` : ""}opens {c.href}</p>
                </div>
                {manage && (
                  <div className="flex flex-wrap gap-1">
                    <ActionButton action={toggleCategory.bind(null, c.id)}>{c.hidden ? "Unhide" : "Hide"}</ActionButton>
                    {i > 0 && <ActionButton action={moveCategory.bind(null, c.id, -1)}>↑</ActionButton>}
                    {i < categories.length - 1 && <ActionButton action={moveCategory.bind(null, c.id, 1)}>↓</ActionButton>}
                    <ActionButton variant="danger" confirm={`Remove ${c.title}?`} action={deleteCategory.bind(null, c.id)}>Remove</ActionButton>
                  </div>
                )}
              </div>
              {manage && <div className="mt-3"><Disclosure summary="Edit"><AdminForm action={saveCategory}><CategoryFields c={c} /></AdminForm></Disclosure></div>}
            </li>
          ))}
        </ol>
      </section>

      <Notice>The menu (the ☰ Menu button on every page) is edited in <Link href="/admin/menu" className="font-semibold underline">Pages</Link>.</Notice>

      <section className="mb-10">
        <h2 className="mb-1 font-display text-2xl text-teal">Directorates book (About page)</h2>
        <p className="mb-4 text-sm text-muted">The book on the About PAHAD page (pahad.org/about): the selected directorate as a book cover, the others as woven spines, then a grid of all of them. Add, edit, remove, hide or move them (up to {MAX_DIRECTORATES}).</p>
        {manage && (
          <div className="mb-6 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <Disclosure summary="Add a directorate"><AdminForm action={saveSpace} submitLabel="Add directorate" resetOnSuccess><DirectorateFields /></AdminForm></Disclosure>
            </div>
            <ActionButton confirm="Replace your directorates with the built-in six?" action={resetSpaces}>Reset to built-in six</ActionButton>
          </div>
        )}
        <ol className="space-y-3">
          {spaces.map((d, i) => (
            <li key={d.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xs font-bold" style={{ background: STYLE_COLORS[d.style].spine, color: STYLE_COLORS[d.style].spineText }}>{d.code || i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{d.name} {d.hidden && <Badge>Hidden</Badge>}</p>
                  <p className="text-sm text-muted">{d.area ? `${d.area} · ` : ""}opens {d.href}</p>
                </div>
                {manage && (
                  <div className="flex flex-wrap gap-1">
                    <ActionButton action={toggleSpace.bind(null, d.id)}>{d.hidden ? "Unhide" : "Hide"}</ActionButton>
                    {i > 0 && <ActionButton action={moveSpace.bind(null, d.id, -1)}>↑</ActionButton>}
                    {i < spaces.length - 1 && <ActionButton action={moveSpace.bind(null, d.id, 1)}>↓</ActionButton>}
                    <ActionButton variant="danger" confirm={`Remove ${d.name}?`} action={deleteSpace.bind(null, d.id)}>Remove</ActionButton>
                  </div>
                )}
              </div>
              {manage && <div className="mt-3"><Disclosure summary="Edit"><AdminForm action={saveSpace}><DirectorateFields d={d} /></AdminForm></Disclosure></div>}
            </li>
          ))}
        </ol>
      </section>

      <Card title="Header asset" className="mb-10">
        <p className="mb-4 text-sm text-muted">
          The space on the right of the PAHAD name at the top of the home page. Show nothing, an image (a logo, seal or artwork, optionally linked),
          or your own HTML (shown in a safe, separate frame). Currently: <strong>{asset.mode === "none" ? "Nothing" : asset.mode === "image" ? "Image" : "HTML"}</strong>.
        </p>
        <AdminForm action={saveHeaderAsset}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Show">
              <select name="mode" defaultValue={asset.mode} className="field" disabled={!manage}>
                <option value="none">Nothing</option>
                <option value="image">An image</option>
                <option value="html">Custom HTML</option>
              </select>
            </Field>
            <Field label="Height (px)" hint="32 to 160."><input name="height" type="number" min={32} max={160} defaultValue={asset.height} className="field" disabled={!manage} /></Field>
            <ImageFields name="image" label="Image" value={asset.image} hint="PNG with a transparent background, SVG-like logos as PNG, or JPG/WebP. Up to 4 MB." />
            <Field label="Image description (for screen readers)"><input name="alt" maxLength={120} defaultValue={asset.alt} className="field" disabled={!manage} /></Field>
            <Field label="Link when clicked (optional)"><input name="href" maxLength={300} defaultValue={asset.href} className="field" placeholder="/about or https://…" disabled={!manage} /></Field>
            <Field label="Custom HTML" className="sm:col-span-2" hint={`Up to ${MAX_ASSET_HTML.toLocaleString()} characters, including any <style>. Scripts run in an isolated frame with no access to the site.`}>
              <textarea name="html" rows={6} defaultValue={asset.html} className="field font-mono text-sm" disabled={!manage} placeholder={'<div style="color:#f5c869;font:600 14px sans-serif">…</div>'} />
            </Field>
          </div>
        </AdminForm>
      </Card>


      <Card title="Categories heading and footer">
        <AdminForm action={saveExploreAndFooter}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Small line above the heading"><input name="kicker" maxLength={80} defaultValue={explore.kicker} className="field" disabled={!manage} /></Field>
            <Field label="Categories heading"><input name="title" maxLength={100} defaultValue={explore.title} className="field" disabled={!manage} /></Field>
            <Field label="Footer links" className="sm:col-span-2" hint='One per line: "Label | /page". Terms and conditions, Privacy policy, Admin login and "All rights reserved © PAHAD" are always shown.'>
              <textarea name="footer" rows={6} defaultValue={footer.map((l) => `${l.label} | ${l.href}`).join("\n")} className="field font-mono text-sm" disabled={!manage} />
            </Field>
          </div>
        </AdminForm>
      </Card>
    </>
  );
}
