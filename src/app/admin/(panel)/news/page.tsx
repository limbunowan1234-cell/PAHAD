import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteNewsTip, saveNewsTip, sendNewsToKhabar, setNewsStatus } from "../../news-actions";
import { ActionButton, AdminForm, CopyButton, Disclosure } from "@/components/admin/client";
import { Badge, Empty, Field, Notice, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { autoPostingOn, NEWS_CATEGORIES, NEWS_DISTRICTS, NEWS_STATUS, newsPhotos, toPlainText } from "@/lib/news";
import { can, canView } from "@/lib/permissions";
import type { NewsTipStatus } from "@/lib/types";

export const metadata = { title: "News Submissions" };

const TABS: { key: NewsTipStatus | "all"; label: string }[] = [
  { key: "new", label: "New" }, { key: "approved", label: "Approved" }, { key: "sent", label: "Sent" }, { key: "rejected", label: "Not used" }, { key: "all", label: "All" },
];
const TONE = { new: "amber", approved: "green", sent: "teal", rejected: "grey" } as const;
const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "");

export default async function NewsAdmin({ searchParams }: PageProps<"/admin/news">) {
  const user = await requireUser();
  if (!canView(user.role, "news.review")) redirect("/admin");
  const manage = can(user.role, "news.review");
  const sp = await searchParams;
  const tab = (typeof sp.tab === "string" ? sp.tab : "new") as NewsTipStatus | "all";
  const all = (await db.all("news_tips")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const list = tab === "all" ? all : all.filter((t) => t.status === tab);
  const count = (k: NewsTipStatus) => all.filter((t) => t.status === k).length;
  const auto = autoPostingOn();

  return (
    <>
      <PageHeader
        title="News Submissions"
        description="News sent by the public through pahad.org/submit-news. Check each story, edit it if needed, then approve it for Khabar Darjeeling."
        actions={<Link href="/submit-news" target="_blank" className="btn btn-outline text-teal">Open the form</Link>}
      />
      <Notice>
        {auto
          ? <>Automatic posting is <strong>on</strong>: approving a story publishes it on Khabar Darjeeling straight away.</>
          : <>Automatic posting is <strong>off</strong> until NEWS_FEED_TOKEN is set in Vercel (and the same value as PAHAD_WEBHOOK_SECRET on the Khabar worker).</>}{" "}
        You can always use <strong>Copy for Khabar Darjeeling</strong> and paste the story into its editor. Contact details are never shared; the sender&apos;s name is only shared if they agreed to be credited.
      </Notice>

      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Status">
        {TABS.map((t) => (
          <Link key={t.key} href={{ pathname: "/admin/news", query: { tab: t.key } }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t.key ? "bg-teal text-white" : "bg-white text-teal ring-1 ring-line hover:ring-teal"}`}>
            {t.label}{t.key !== "all" ? ` (${count(t.key)})` : ` (${all.length})`}
          </Link>
        ))}
      </nav>

      {list.length === 0 ? <Empty>No submissions here.</Empty> : (
        <ul className="space-y-4">
          {list.map((t) => {
            const photos = newsPhotos(t);
            return (
              <li key={t.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">{t.headline} <Badge tone={TONE[t.status]}>{NEWS_STATUS[t.status]}</Badge></p>
                    <p className="mt-1 text-sm text-muted">
                      {[t.category, t.place, t.district, t.happened_on && `happened ${t.happened_on}`].filter(Boolean).join(" · ")} · sent {when(t.created_at)}
                    </p>
                  </div>
                  {manage && (
                    <div className="flex flex-wrap gap-1">
                      {t.status !== "approved" && t.status !== "sent" && <ActionButton variant="primary" action={setNewsStatus.bind(null, t.id, "approved")}>Approve for Khabar Darjeeling</ActionButton>}
                      {t.status === "approved" && auto && <ActionButton variant="primary" action={sendNewsToKhabar.bind(null, t.id)}>Send to Khabar Darjeeling now</ActionButton>}
                      {t.status === "approved" && <ActionButton action={setNewsStatus.bind(null, t.id, "sent")}>Mark as sent</ActionButton>}
                      {t.status !== "rejected" && <ActionButton action={setNewsStatus.bind(null, t.id, "rejected")}>Don&apos;t use</ActionButton>}
                      {t.status !== "new" && <ActionButton action={setNewsStatus.bind(null, t.id, "new")}>Move back to New</ActionButton>}
                      <CopyButton text={toPlainText(t)} label="Copy for Khabar Darjeeling" />
                    </div>
                  )}
                </div>

                <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink">{t.story}</p>
                {(photos.length > 0 || t.video) && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {photos.map((src) => (
                      <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block h-24 w-32 overflow-hidden rounded-lg ring-1 ring-line">
                        {/* eslint-disable-next-line @next/next/no-img-element -- photos can come from any https address */}
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      </a>
                    ))}
                    {t.video && <a href={t.video} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-teal underline">Video link</a>}
                  </div>
                )}

                <div className="mt-4 grid gap-1 rounded-xl bg-sand/60 p-3 text-sm text-muted sm:grid-cols-2">
                  <p><span className="font-semibold text-ink">{t.name}</span> {t.credit ? "(agreed to be credited)" : "(not to be credited)"}</p>
                  <p>{[t.phone, t.email].filter(Boolean).join(" · ")}</p>
                  {t.reviewed_by && <p>Reviewed by {t.reviewed_by}, {when(t.reviewed_at)}</p>}
                  {t.sent_at && <p>Sent {when(t.sent_at)}{t.khabar_url && <> · <a href={t.khabar_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal underline">View on Khabar Darjeeling</a></>}</p>}
                  {t.review_note && <p className="sm:col-span-2">Note: {t.review_note}</p>}
                </div>

                {manage && (
                  <div className="mt-3 flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <Disclosure summary="Edit before approving">
                        <AdminForm action={saveNewsTip}>
                          <input type="hidden" name="id" value={t.id} />
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Headline" className="sm:col-span-2"><input name="headline" maxLength={160} defaultValue={t.headline} className="field" /></Field>
                            <Field label="Story" className="sm:col-span-2"><textarea name="story" rows={8} maxLength={8000} defaultValue={t.story} className="field" /></Field>
                            <Field label="Place"><input name="place" maxLength={120} defaultValue={t.place} className="field" /></Field>
                            <Field label="Area">
                              <select name="district" defaultValue={t.district} className="field"><option value="">Not set</option>{NEWS_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
                            </Field>
                            <Field label="Category">
                              <select name="category" defaultValue={t.category} className="field">{NEWS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                            </Field>
                            <Field label="Private note (PAHAD only)"><input name="review_note" maxLength={600} defaultValue={t.review_note} className="field" placeholder="e.g. Called the sender, confirmed" /></Field>
                          </div>
                        </AdminForm>
                      </Disclosure>
                    </div>
                    <ActionButton variant="danger" confirm={`Delete “${t.headline}”? This can't be undone.`} action={deleteNewsTip.bind(null, t.id)}>Delete</ActionButton>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
