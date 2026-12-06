import Link from "next/link";
import { decideOrganisation, setOrganisationListing } from "@/app/admin/soch-actions";
import { ActionButton, AdminForm, Disclosure } from "@/components/admin/client";
import { Empty, Field } from "@/components/admin/ui";
import { day, OrgBadge, requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { ORG_STATUS } from "@/lib/soch";
import type { VrOrganisation } from "@/lib/types";

export const metadata = { title: "Organisations · SOCH" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Organisations({ searchParams }: PageProps<"/admin/soch/organisations">) {
  const { manage } = await requireSoch();
  const f = one((await searchParams).show) || "pending";
  const [orgs, reqs] = await Promise.all([db.all("vr_organisations"), db.all("vr_requests")]);
  const rows = orgs.filter((o) => f === "all" || o.status === f).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tabs: [string, string][] = [...(Object.entries(ORG_STATUS) as [VrOrganisation["status"], string][]), ["all", "All"]];

  return (
    <>
      <SochHeader active="organisations" title="Organisations" description="NGOs, SHGs, institutions and agencies registered with SOCH. Approved organisations can be listed as partners on the SOCH page. They never get access to volunteer records." />
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Filter organisations">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`/admin/soch/organisations?show=${k}`} aria-current={f === k ? "page" : undefined} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${f === k ? "bg-teal text-white" : "bg-sand text-teal hover:bg-sage-100"}`}>
            {l} ({k === "all" ? orgs.length : orgs.filter((o) => o.status === k).length})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? <Empty>No organisations here.</Empty> : (
        <ul className="space-y-4">
          {rows.map((o) => {
            const theirs = reqs.filter((r) => r.org_id === o.id || r.email.toLowerCase() === o.email.toLowerCase());
            return (
              <li key={o.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-ink">{o.name}</p>
                    <p className="text-sm text-muted">{o.category} · {o.district} · registered {day(o.created_at)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2"><OrgBadge s={o.status} />{o.public_listing && <span className="text-xs font-semibold text-[#0b873d]">Listed on /soch</span>}</div>
                </div>
                <div className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <p><span className="text-muted">Contact: </span>{o.contact_person} · {o.email}{o.phone ? ` · ${o.phone}` : ""}</p>
                  {o.registration_no && <p><span className="text-muted">Registration no.: </span>{o.registration_no}</p>}
                  {o.website && <p><span className="text-muted">Website: </span>{/^https?:\/\//.test(o.website) ? <a href={o.website} target="_blank" rel="noopener noreferrer nofollow" className="text-teal underline">{o.website}</a> : o.website}</p>}
                  {o.address && <p><span className="text-muted">Address: </span>{o.address}</p>}
                  <p><span className="text-muted">Requests sent: </span>{theirs.length}</p>
                </div>
                {o.focus && <p className="mt-3 rounded-xl bg-sand/50 p-3 text-sm text-ink">{o.focus}</p>}
                {o.decision_note && <p className="mt-2 text-sm"><span className="text-muted">SOCH note ({o.reviewed_by}, {day(o.reviewed_at)}): </span>{o.decision_note}</p>}
                {manage && (
                  <div className="mt-4 flex flex-wrap items-start gap-3">
                    {o.status === "approved" && (
                      <ActionButton action={setOrganisationListing.bind(null, o.id, !o.public_listing)}>{o.public_listing ? "Hide from the SOCH page" : "Show as partner on the SOCH page"}</ActionButton>
                    )}
                    <div className="min-w-[280px] flex-1">
                      <Disclosure summary={o.status === "pending" ? "Review registration" : "Change status"} defaultOpen={o.status === "pending"}>
                        <AdminForm action={decideOrganisation} submitLabel="Save">
                          <input type="hidden" name="id" value={o.id} />
                          <Field label="Decision">
                            <select name="decision" defaultValue={o.status === "pending" ? "approved" : o.status} className="field">
                              {Object.entries(ORG_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                            </select>
                          </Field>
                          <Field label="Note to the organisation (optional)" hint="Emailed when you approve or don't approve."><textarea name="note" rows={2} className="field" /></Field>
                        </AdminForm>
                      </Disclosure>
                    </div>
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
