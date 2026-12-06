import Link from "next/link";
import { deployVolunteers, updateDeployment } from "@/app/admin/soch-actions";
import { AdminForm, Disclosure } from "@/components/admin/client";
import { Card, Empty, Field, Notice } from "@/components/admin/ui";
import { AvailabilityBadge, day, DeploymentBadge, Hidden, RequestBadge, requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { DEPLOYMENT_STATUS, labels, list, VR_AVAILABILITY_STATUS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Deployments · SOCH" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const AV_RANK: Record<string, number> = { available: 0, limited: 1, unavailable: 2 };

export default async function Deployments({ searchParams }: PageProps<"/admin/soch/deployments">) {
  const { manage, contacts } = await requireSoch();
  const sp = await searchParams;
  const [reqs, deps, vols] = await Promise.all([db.all("vr_requests"), db.all("vr_deployments"), db.all("vr_volunteers")]);
  const open = reqs.filter((r) => r.status === "approved" || r.status === "fulfilled").sort((a, b) => a.start_date.localeCompare(b.start_date));
  const chosen = reqs.find((r) => r.id === one(sp.request)) ?? open[0];
  const volById = new Map(vols.map((v) => [v.id, v]));
  const live = (rid: string) => deps.filter((d) => d.request_id === rid && !["declined", "cancelled", "no_show"].includes(d.status)).length;

  if (!chosen) {
    return (
      <>
        <SochHeader active="deployments" title="Deployment Management" />
        <Empty>No approved requests or mobilisations yet. Approve an external request or create an internal mobilisation first.</Empty>
      </>
    );
  }

  const placed = deps.filter((d) => d.request_id === chosen.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const taken = new Set(placed.filter((d) => d.status !== "cancelled").map((d) => d.volunteer_id));
  const needSkills = list(chosen.skills_needed);
  const external = chosen.source === "external";
  const eligible = vols.filter((v) => v.status === "active" && !taken.has(v.id));
  const withoutConsent = external ? eligible.filter((v) => !v.consent_share).length : 0;
  const candidates = eligible
    .filter((v) => !external || v.consent_share)
    .map((v) => ({ v, match: list(v.skills).filter((s) => needSkills.includes(s)).length, local: v.district === chosen.district }))
    .sort((a, b) => (AV_RANK[a.v.availability_status] ?? 3) - (AV_RANK[b.v.availability_status] ?? 3) || b.match - a.match || Number(b.local) - Number(a.local) || a.v.name.localeCompare(b.v.name));
  const canPlace = manage && (chosen.status === "approved" || chosen.status === "fulfilled");

  return (
    <>
      <SochHeader active="deployments" title="Deployment Management" description="Choose volunteers for approved requests and mobilisations, then track who confirmed, attended and for how long." />
      <form method="get" className="mb-6 flex flex-wrap gap-2">
        <select name="request" defaultValue={chosen.id} className="field max-w-xl" aria-label="Request">
          {!open.includes(chosen) && <option value={chosen.id}>{chosen.ref}: {chosen.title}</option>}
          {open.map((r) => <option key={r.id} value={r.id}>{r.ref}: {r.title} ({live(r.id)}/{r.volunteers_needed})</option>)}
        </select>
        <button className="btn btn-primary">Open</button>
      </form>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-ink">{chosen.title}</p>
            <p className="text-sm text-muted">{chosen.ref} · {external ? "External" : "Internal"} · {chosen.org_name} · {chosen.district}{chosen.location ? `, ${chosen.location}` : ""} · {day(chosen.start_date)}{chosen.end_date && chosen.end_date !== chosen.start_date ? ` – ${day(chosen.end_date)}` : ""}</p>
            {needSkills.length > 0 && <p className="mt-1 text-xs text-muted">Skills wanted: {labels(chosen.skills_needed, VR_SKILLS).join(", ")}</p>}
          </div>
          <div className="text-right"><RequestBadge s={chosen.status} /><p className="mt-1 text-sm"><strong>{live(chosen.id)}</strong> of {chosen.volunteers_needed} placed</p></div>
        </div>
      </Card>

      {external && <Notice>This is an organisation&apos;s request: only volunteers who agreed to share their details with partner organisations can be placed.{withoutConsent > 0 && ` ${withoutConsent} active volunteer${withoutConsent === 1 ? " is" : "s are"} left out for that reason.`}</Notice>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title={`Placed (${placed.length})`}>
          {placed.length === 0 ? <p className="text-sm text-muted">No one placed yet.</p> : (
            <ul className="space-y-3">
              {placed.map((d) => {
                const v = volById.get(d.volunteer_id);
                return (
                  <li key={d.id} className="rounded-xl border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        {v ? <Link href={`/admin/soch/volunteers/${v.id}`} className="font-semibold text-teal hover:underline">{v.name}</Link> : "Removed volunteer"} <span className="font-mono text-xs text-muted">{v?.vr_id}</span>
                        <p className="text-xs text-muted">{d.role || "No role set"} · {v && (contacts ? v.phone : <Hidden />)}{d.hours ? ` · ${d.hours} h` : ""}</p>
                      </div>
                      <DeploymentBadge s={d.status} />
                    </div>
                    {manage && (
                      <div className="mt-2">
                        <Disclosure summary="Update">
                          <AdminForm action={updateDeployment}>
                            <input type="hidden" name="id" value={d.id} />
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="Status"><select name="status" defaultValue={d.status} className="field">{Object.entries(DEPLOYMENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
                              <Field label="Hours given"><input name="hours" type="number" min={0} max={1000} defaultValue={d.hours || ""} className="field" /></Field>
                            </div>
                            <Field label="Feedback (SOCH only)"><textarea name="feedback" rows={2} defaultValue={d.feedback} className="field" /></Field>
                          </AdminForm>
                        </Disclosure>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {canPlace ? (
          <Card title="Choose volunteers">
            {candidates.length === 0 ? <p className="text-sm text-muted">No more eligible active volunteers.</p> : (
              <AdminForm action={deployVolunteers} submitLabel="Place the ticked volunteers">
                <input type="hidden" name="request_id" value={chosen.id} />
                <Field label="Role for this programme (optional)"><input name="role" className="field" placeholder="e.g. First-aid desk, crowd support" /></Field>
                <p className="text-xs text-muted">Sorted by availability, matching skills and district. Each person is invited; mark them confirmed once they agree.</p>
                <ul className="max-h-[480px] space-y-1 overflow-y-auto rounded-xl border border-line p-2">
                  {candidates.map(({ v, match, local }) => (
                    <li key={v.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-sand/60">
                        <input type="checkbox" name="volunteer" value={v.id} className="mt-1" />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="font-semibold text-ink">{v.name}</span> <span className="font-mono text-xs text-muted">{v.vr_id}</span>
                          <span className="block text-xs text-muted">{v.district}{local ? " ✓" : ""} · {match ? `${match} matching skill${match === 1 ? "" : "s"}` : labels(v.skills, VR_SKILLS).slice(0, 2).join(", ") || "no skills listed"}</span>
                        </span>
                        <span title={VR_AVAILABILITY_STATUS[v.availability_status]}><AvailabilityBadge s={v.availability_status} /></span>
                      </label>
                    </li>
                  ))}
                </ul>
              </AdminForm>
            )}
          </Card>
        ) : (
          <Card title="Choose volunteers"><p className="text-sm text-muted">{manage ? "This request isn't approved, so volunteers can't be placed." : "Only SOCH's managers can place volunteers."}</p></Card>
        )}
      </div>
    </>
  );
}
