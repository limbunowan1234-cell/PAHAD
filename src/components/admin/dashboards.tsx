import Link from "next/link";
import {
  AlertTriangle, ArrowRight, BookOpen, CheckCircle2, Clapperboard, Clock3, Eye, FileText, Film, Gauge, Image as ImageIcon, LayoutTemplate,
  Megaphone, PenLine, Send, Sparkles, XCircle,
} from "lucide-react";
import { getCommandCentre } from "@/lib/command-centre";
import { db } from "@/lib/db";
import { can, canEditBanners, canEditModules, canManageMenu, financeAccess, hasOrgWideAccess, inScope, roleInfo, scopeUnit } from "@/lib/permissions";
import { loadStructure } from "@/lib/structure";
import type { PublicUser } from "@/lib/types";
import { formatDate, POST_TYPE_PATH } from "@/lib/utils";
import { Badge, Card, Empty } from "./ui";

// Dashboard homes, one per kind of account (Admin → Dashboard). Each shows that person's own work first.

const when = (iso: string) => formatDate(iso, { day: "numeric", month: "short" });

function Stat({ label, value, href, tone = "teal" }: { label: string; value: number; href: string; tone?: "teal" | "coral" }) {
  return (
    <Link href={href} className="rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 sm:p-5 hover:border-teal hover:shadow-sm">
      <p className={`font-display text-3xl sm:text-4xl ${tone === "coral" && value ? "text-coral-700" : "text-teal"}`}>{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </Link>
  );
}

function Queue({ items }: { items: { label: string; value: number; href: string }[] }) {
  const live = items.filter((i) => i.value);
  if (!live.length) return <p className="flex items-center gap-2 text-sm text-teal"><CheckCircle2 className="h-5 w-5" aria-hidden /> Nothing is waiting for you.</p>;
  return (
    <ul className="space-y-2">
      {live.map((i) => (
        <li key={i.label}>
          <Link href={i.href} className="flex items-center justify-between gap-3 rounded-xl bg-sand px-4 py-3 text-sm hover:ring-1 hover:ring-teal">
            <span className="text-ink">{i.label}</span>
            <span className="rounded-full bg-coral px-2.5 py-0.5 text-xs font-bold text-ink">{i.value}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------------------ President (Super Admin)
export async function PresidentDesk({ user }: { user: PublicUser }) {
  const [cc, posts, members, finance, videos, approvals, news] = await Promise.all([
    getCommandCentre(), db.findBy("posts", "status", "pending"), db.findBy("members", "status", "applicant"), db.findBy("finance", "status", "submitted"),
    db.findBy("videos", "status", "pending"), db.findBy("approvals", "status", "pending"), db.findBy("news_tips", "status", "new"),
  ]);
  const keys = ["directorates", "membership", "programmes", "projects"];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {cc.indicators.filter((i) => keys.includes(i.key)).map((i) => <Stat key={i.key} label={`${i.label}: ${i.detail}`} value={i.value} href={i.href} />)}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Waiting for your decision">
          <Queue items={[
            { label: "Finance entries to approve", value: financeAccess(user) === "approve" ? finance.length : 0, href: "/admin/finance" },
            { label: "Content to review", value: posts.length, href: "/admin/content?status=pending" },
            { label: "Membership applications", value: members.length, href: "/admin/members?status=applicant" },
            { label: "Videos to approve", value: videos.length, href: "/admin/videos" },
            { label: "Public / PAHAD+ requests", value: approvals.length, href: "/admin/approvals" },
            { label: "News submissions", value: news.length, href: "/admin/news" },
          ]} />
        </Card>
        <Card title="Attention required">
          {cc.attention.length ? (
            <ul className="space-y-2">
              {cc.attention.slice(0, 6).map((a) => (
                <li key={a.text}><Link href={a.href} className={`flex items-start gap-2 rounded-xl p-3 text-sm ${a.level === "high" ? "bg-red-50 text-red-900" : "bg-sand"}`}><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{a.text}</Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-teal">Nothing needs attention right now.</p>}
          <Link href="/admin/command" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-teal underline"><Gauge className="h-4 w-4" aria-hidden /> Open the Command Centre</Link>
        </Card>
      </div>
      <Card title="Recent decisions and activity" className="mt-6">
        {cc.recent.length ? (
          <ul className="space-y-2 text-sm">{cc.recent.slice(0, 6).map((a) => <li key={a.id}><Badge tone="grey">{a.group}</Badge> <span className="font-semibold text-teal">{a.who}</span> {a.text} <span className="text-xs text-muted">· {when(a.at)}</span></li>)}</ul>
        ) : <Empty>Appointments, decisions and announcements will appear here.</Empty>}
      </Card>
    </>
  );
}

// ------------------------------------------------------------------ Other admins (scoped to their unit, or organisation-wide)
export async function AdminDesk({ user }: { user: PublicUser }) {
  const s = await loadStructure();
  const [posts, members, tasks, submissions, activity] = await Promise.all([db.all("posts"), db.all("members"), db.all("tasks"), db.all("submissions"), db.all("activity")]);
  const scoped = scopeUnit(user) !== null;
  const orgWide = hasOrgWideAccess(s, user);
  const mine = <T extends { directorate?: string; unit?: string }>(rows: T[]) => rows.filter((r) => inScope(s, user, r));
  const unitName = scoped ? s.byId.get(roleInfo(user.role).scope === "directorate" ? user.directorate : user.unit)?.name ?? "your unit" : "";
  const myTasks = tasks.filter((t) => t.assigned_to === user.id && t.status !== "done");
  const scopeLine = !scoped ? "Organisation-wide" : orgWide ? `${unitName} · L2A organisation-wide access` : `${unitName}${roleInfo(user.role).scope === "directorate" ? " · L2B own directorate" : ""}`;

  return (
    <>
      <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-sage-100 px-3 py-1 text-sm font-semibold text-teal"><Eye className="h-4 w-4" aria-hidden /> Your view: {scopeLine}</p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {can(user.role, "content.view") && <Stat label="Content in your view" value={mine(posts).filter((p) => p.status === "published").length} href="/admin/content" />}
        {can(user.role, "members.view") && <Stat label="Active members in your view" value={mine(members).filter((m) => m.status === "active").length} href="/admin/members" />}
        <Stat label="My open tasks" value={myTasks.length} href="/admin/tasks" tone="coral" />
        {can(user.role, "submissions.view") && <Stat label="New messages" value={submissions.filter((x) => x.status === "new").length} href="/admin/submissions" tone="coral" />}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Waiting for you">
          <Queue items={[
            { label: "Content to review", value: can(user.role, "content.publish") || can(user.role, "content.publish_own") ? mine(posts).filter((p) => p.status === "pending" && p.author_id !== user.id).length : 0, href: "/admin/content?status=pending" },
            { label: "Membership applications", value: can(user.role, "members.approve") ? mine(members).filter((m) => m.status === "applicant").length : 0, href: "/admin/members?status=applicant" },
            { label: "My uploads awaiting review", value: posts.filter((p) => p.author_id === user.id && p.status === "pending").length, href: "/admin/content" },
            { label: "Overdue tasks", value: myTasks.filter((t) => t.due_date && t.due_date < new Date().toISOString().slice(0, 10)).length, href: "/admin/tasks" },
          ]} />
        </Card>
        <Card title="My tasks">
          {myTasks.length ? (
            <ul className="divide-y divide-line">{myTasks.slice(0, 6).map((t) => <li key={t.id} className="py-2.5 text-sm"><span className="font-medium text-ink">{t.title}</span>{t.due_date && <span className="text-muted"> · due {when(t.due_date)}</span>}</li>)}</ul>
          ) : <Empty>No open tasks. Nice work.</Empty>}
        </Card>
      </div>
      {can(user.role, "activity.view") && (
        <Card title={scoped && !orgWide ? `Recent activity in ${unitName}` : "Recent activity"} className="mt-6">
          {(() => {
            const rows = activity.filter((a) => !scoped || orgWide || a.directorate === user.directorate).slice(0, 8);
            return rows.length ? <ul className="space-y-2 text-sm">{rows.map((a) => <li key={a.id}><span className="font-semibold text-teal">{a.actor_name}</span> {a.action} {a.entity}: {a.summary} <span className="text-xs text-muted">· {when(a.created_at)}</span></li>)}</ul> : <Empty>Nothing yet.</Empty>;
          })()}
        </Card>
      )}
    </>
  );
}

// ------------------------------------------------------------------ SYS Website Administrator
export async function WebsiteDesk({ user }: { user: PublicUser }) {
  const [news, submissions, activity, videos] = await Promise.all([db.findBy("news_tips", "status", "new"), db.findBy("submissions", "status", "new"), db.all("activity"), db.findBy("videos", "status", "pending")]);
  const site = activity.filter((a) => /^(page|menu|home|page module|news submission|video|featured)/.test(a.entity)).slice(0, 8);
  const mods = canEditModules(user), menu = canManageMenu(user);
  const tools = [
    { label: "Home page", href: "/admin/landing", icon: LayoutTemplate, show: can(user.role, "landing.manage") }, { label: "FRAME", href: "/admin/modules/frame", icon: Film, show: mods },
    { label: "TATWA", href: "/admin/modules/tatwa", icon: BookOpen, show: mods }, { label: "Events page", href: "/admin/modules/events", icon: Clock3, show: mods },
    { label: "Page banners", href: "/admin/page-images", icon: ImageIcon, show: canEditBanners(user) }, { label: "Pages & menu", href: "/admin/menu", icon: FileText, show: menu },
  ].filter((t) => t.show);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Stat label="News submissions to review" value={news.length} href="/admin/news" tone="coral" />
        <Stat label="New messages" value={submissions.length} href="/admin/submissions" />
        <Stat label="Videos awaiting the President" value={videos.length} href="/admin/videos" />
      </div>
      <Card title="Website tools" className="mt-6">
        {!tools.length && <p className="text-sm text-muted">The President has not given you website editing yet. Once they turn on &ldquo;Menu &amp; pages&rdquo; for you in Our Team, the Home page, FRAME, TATWA, Events, banners and pages appear here.</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          {tools.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-xl border border-line p-4 text-sm font-semibold text-teal hover:border-teal hover:bg-sand"><Icon className="h-5 w-5" aria-hidden /> {label}</Link>
          ))}
        </div>
      </Card>
      <Card title="Recent website changes" className="mt-6">
        {site.length ? <ul className="space-y-2 text-sm">{site.map((a) => <li key={a.id}><span className="font-semibold text-teal">{a.actor_name}</span> {a.action} {a.entity}: {a.summary} <span className="text-xs text-muted">· {when(a.created_at)}</span></li>)}</ul> : <Empty>Changes to pages, the home page and modules will appear here.</Empty>}
      </Card>
    </>
  );
}

// ------------------------------------------------------------------ C1A Creator (FRAME) and C1B Contributor (TATWA): the creator studio
const PILL = {
  live: { label: "Live", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200", icon: CheckCircle2 },
  review: { label: "In review", cls: "bg-amber-50 text-amber-900 ring-amber-200", icon: Clock3 },
  draft: { label: "Draft", cls: "bg-slate-50 text-slate-700 ring-slate-200", icon: PenLine },
  off: { label: "Not used", cls: "bg-rose-50 text-rose-800 ring-rose-200", icon: XCircle },
} as const;

export async function CreatorStudio({ user }: { user: PublicUser }) {
  const writer = user.role === "contributor";
  const [videos, posts, media] = await Promise.all([db.findBy("videos", "submitted_by", user.id), db.findBy("posts", "author_id", user.id), db.findBy("media", "uploaded_by", user.id)]);
  type Item = { id: string; title: string; kind: string; state: keyof typeof PILL; at: string; href?: string };
  const items: Item[] = writer
    ? posts.map((p) => ({ id: p.id, title: p.title, kind: p.type === "writing" ? "Article / Poem" : "Research / Resource", state: p.status === "published" ? "live" : p.status === "pending" ? "review" : "draft", at: p.updated_at || p.created_at, href: p.status === "published" ? `${POST_TYPE_PATH[p.type]}/${p.slug}` : `/admin/content/${p.id}` }))
    : videos.map((v) => ({ id: v.id, title: v.title, kind: v.category || "Video", state: v.status === "approved" ? (v.visible ? "live" : "draft") : v.status === "pending" ? "review" : "off", at: v.updated_at || v.created_at, href: v.status === "approved" && v.visible ? `/frame#film-${v.id}` : "/admin/videos" }));
  items.sort((a, b) => b.at.localeCompare(a.at));
  const count = (s: keyof typeof PILL) => items.filter((i) => i.state === s).length;
  const brand = writer
    ? { name: "TATWA", line: "Articles, poems, books, stories and research", cta: "Send new writing", ctaHref: "/admin/content/new", page: "/tatwa", icon: BookOpen }
    : { name: "FRAME", line: "Films, music videos, documentaries, comedy, slam poetry and photographs", cta: "Submit a video", ctaHref: "/admin/videos?new=1", page: "/frame", icon: Clapperboard };
  const Icon = brand.icon;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-950 via-teal-900 to-teal p-6 text-white sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-coral/20 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-cream/10 blur-2xl" />
        <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-cream"><Icon className="h-3.5 w-3.5" aria-hidden /> {writer ? "C1B Contributor" : "C1A Creator"} · {brand.name} studio</p>
        <p className="mt-4 text-sm font-semibold text-cream">Namaste, {user.name.split(" ")[0]}</p>
        <h1 className="mt-1 max-w-2xl font-display text-3xl leading-tight sm:text-4xl">Your work, from the hills to the world.</h1>
        <p className="mt-2 max-w-xl text-white/80">{brand.line}. Everything you send is reviewed before it goes live on {brand.name}.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={brand.ctaHref} className="inline-flex items-center gap-2 rounded-full bg-coral px-5 py-2.5 text-sm font-bold text-ink shadow-lg shadow-black/20 transition hover:bg-peach"><Send className="h-4 w-4" aria-hidden /> {brand.cta}</Link>
          {!writer && <Link href="/admin/gallery" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold hover:bg-white/10"><ImageIcon className="h-4 w-4" aria-hidden /> Upload photos</Link>}
          <Link href={brand.page} target="_blank" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold hover:bg-white/10"><Eye className="h-4 w-4" aria-hidden /> View {brand.name}</Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {([["live", "Live on " + brand.name], ["review", "In review"], [writer ? "draft" : "off", writer ? "Drafts" : "Not used"], ["photos", "Photos uploaded"]] as const).map(([k, label]) => {
          const value = k === "photos" ? media.length : count(k);
          const P = k === "photos" ? null : PILL[k];
          return (
            <div key={k} className="rounded-2xl border border-line bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">{label}</p>
                {P ? <P.icon className="h-4 w-4 text-muted" aria-hidden /> : <ImageIcon className="h-4 w-4 text-muted" aria-hidden />}
              </div>
              <p className="mt-2 font-display text-3xl text-teal sm:text-4xl">{value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-xl text-teal">My submissions</h2>
            <Link href={writer ? "/admin/content" : "/admin/videos"} className="text-sm font-semibold text-teal hover:underline">See all</Link>
          </div>
          {items.length ? (
            <ul className="divide-y divide-line">
              {items.slice(0, 8).map((i) => {
                const P = PILL[i.state];
                return (
                  <li key={i.id} className="flex items-center gap-4 px-5 py-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-teal">{writer ? <FileText className="h-5 w-5" aria-hidden /> : <Film className="h-5 w-5" aria-hidden />}</span>
                    <span className="min-w-0 flex-1">
                      {i.href ? <Link href={i.href} className="block truncate font-medium text-ink hover:text-teal hover:underline">{i.title}</Link> : <span className="block truncate font-medium text-ink">{i.title}</span>}
                      <span className="text-xs text-muted">{i.kind} · {when(i.at)}</span>
                    </span>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${P.cls}`}><P.icon className="h-3.5 w-3.5" aria-hidden /> {P.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-coral-700" aria-hidden />
              <p className="mt-3 font-display text-xl text-teal">Your first piece starts here</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Send your {writer ? "writing" : "video"} and follow its review here, from &ldquo;In review&rdquo; to &ldquo;Live&rdquo;.</p>
              <Link href={brand.ctaHref} className="btn btn-primary mt-5 inline-flex !px-5 !py-2.5 text-sm">{brand.cta} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-lg text-teal">How it works</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {[["Send", writer ? "Write or upload your piece; add a cover photo if you have one." : "Paste your YouTube link and add the category, credit and a poster."],
                ["Review", "PAHAD checks every submission. You will see its status change here."],
                ["Live", `Approved work appears on ${brand.name} for everyone to see.`]].map(([t, d], n) => (
                <li key={t} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal text-xs font-bold text-white">{n + 1}</span><span><span className="font-semibold text-ink">{t}.</span> <span className="text-muted">{d}</span></span></li>
              ))}
            </ol>
          </section>
          <section className="rounded-2xl bg-sand p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold text-teal"><Megaphone className="h-4 w-4" aria-hidden /> Good to know</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              <li>Only share work you made or have permission to share.</li>
              <li>{writer ? "You can edit a piece while it is a draft or in review." : "Add a poster and credit line so your work looks its best."}</li>
              <li>Associates have no voting rights in PAHAD polls.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
