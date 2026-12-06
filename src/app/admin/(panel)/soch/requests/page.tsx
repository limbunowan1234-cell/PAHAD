import Link from "next/link";
import { decideRequest } from "@/app/admin/soch-actions";
import { AdminForm, Disclosure } from "@/components/admin/client";
import { Empty, Field } from "@/components/admin/ui";
import { day, OrgBadge, RequestBadge, requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, REQUEST_STATUS, VR_SKILLS } from "@/lib/soch";
import type { VrRequest } from "@/lib/types";

export const metadata = { title: "External Assistance Requests · SOCH" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const FILTERS = { open: "To review", approved: "Approved", done: "Finished", rejected: "Not approved", all: "All" } as const;
const inFilter = (r: VrRequest, f: string) =>
  f === "open" ? ["submitted", "under_review"].includes(r.status)
  : f === "approved" ? r.status === "approved"
  : f === "done" ? ["fulfilled", "closed", "cancelled"].includes(r.status)
  : f === "rejected" ? r.status === "rejected" : true;

export default async function ExternalRequests({ searchParams }: PageProps<"/admin/soch/requests">) {
  const { manage } = await requireSoch();
  const f = one((await searchParams).show) || "open";
  const [reqs, orgs, deps] = await Promise.all([db.all("vr_requests"), db.all("vr_organisations"), db.all("vr_deployments")]);
  const external = reqs.filter((r) => r.source === "external");
  const rows = external.filter((r) => inFilter(r, f)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const orgById = new Map(orgs.map((o) => [o.id, o]));

  return (
    <>
      <SochHeader active="requests" title="External Assistance Requests" description="Requests from organisations for volunteers. Organisations only see the status of their own request and how many volunteers are confirmed, never who they are." />
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Filter requests">
        {Object.entries(FILTERS).map(([k, l]) => (
          <Link key={k} href={`/admin/soch/requests?show=${k}`} aria-current={f === k ? "page" : undefined} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${f === k ? "bg-teal text-white" : "bg-sand text-teal hover:bg-sage-100"}`}>
            {l} ({external.filter((r) => inFilter(r, k)).length})
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? <Empty>No requests here.</Empty> : (
        <ul className="space-y-4">
          {rows.map((r) => {
            const org = r.org_id ? orgById.get(r.org_id) : undefined;
            const placed = deps.filter((d) => d.request_id === r.id && !["declined", "cancelled", "no_show"].includes(d.status)).length;
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-ink">{r.title}</p>
                    <p className="text-sm text-muted">{r.ref} · received {day(r.created_at)}</p>
                  </div>
                  <RequestBadge s={r.status} />
                </div>
                <div className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <p><span className="text-muted">From: </span>{r.org_name} {org ? <OrgBadge s={org.status} /> : <span className="text-xs text-muted">(not a registered organisation)</span>}</p>
                  <p><span className="text-muted">Contact: </span>{r.contact_name} · {r.email}{r.phone ? ` · ${r.phone}` : ""}</p>
                  <p><span className="text-muted">Where: </span>{r.district}{r.location ? `, ${r.location}` : ""}</p>
                  <p><span className="text-muted">When: </span>{day(r.start_date)}{r.end_date && r.end_date !== r.start_date ? ` – ${day(r.end_date)}` : ""}</p>
                  <p><span className="text-muted">Volunteers: </span>{r.volunteers_needed} needed · {placed} placed</p>
                  {r.skills_needed && <p><span className="text-muted">Skills: </span>{labels(r.skills_needed, VR_SKILLS).join(", ")}</p>}
                </div>
                <p className="mt-3 whitespace-pre-line rounded-xl bg-sand/50 p-3 text-sm text-ink">{r.description}</p>
                {r.decision_note && <p className="mt-2 text-sm"><span className="text-muted">SOCH note{r.decided_by ? ` (${r.decided_by})` : ""}: </span>{r.decision_note}</p>}
                <div className="mt-4 flex flex-wrap items-start gap-4">
                  {["approved", "fulfilled"].includes(r.status) && <Link href={`/admin/soch/deployments?request=${r.id}`} className="btn btn-primary">Choose volunteers</Link>}
                  {manage && (
                    <div className="min-w-[280px] flex-1">
                      <Disclosure summary="Decide or change status" defaultOpen={["submitted", "under_review"].includes(r.status)}>
                        <AdminForm action={decideRequest} submitLabel="Save decision">
                          <input type="hidden" name="id" value={r.id} />
                          <Field label="Status">
                            <select name="status" defaultValue={r.status === "submitted" ? "under_review" : r.status} className="field">
                              {Object.entries(REQUEST_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                            </select>
                          </Field>
                          <Field label="Note to the organisation" hint="Needed when not approving. Emailed when you approve or don't approve."><textarea name="note" rows={2} className="field" /></Field>
                        </AdminForm>
                      </Disclosure>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
