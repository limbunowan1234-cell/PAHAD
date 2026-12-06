import Link from "next/link";
import { Card, Notice } from "@/components/admin/ui";
import { day, RequestBadge, requireSoch, SochHeader, Stat } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, SOCH, VR_INTAKE, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "SOCH Volunteer Reserve" };

export default async function SochOverview() {
  const { manage } = await requireSoch();
  const [vols, orgs, reqs, deps, intake] = await Promise.all([
    db.all("vr_volunteers"), db.all("vr_organisations"), db.all("vr_requests"), db.all("vr_deployments"), db.get("settings", VR_INTAKE),
  ]);
  const active = vols.filter((v) => v.status === "active");
  const today = new Date().toISOString().slice(0, 10);
  const openReqs = reqs.filter((r) => ["submitted", "under_review"].includes(r.status));
  const live = reqs.filter((r) => r.status === "approved" && (r.end_date || r.start_date) >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const hours = deps.reduce((s, d) => s + (d.hours || 0), 0);
  const recent = [...vols].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);

  return (
    <>
      <SochHeader active="overview" title="Volunteer Reserve" description={`${SOCH.directorate}. ${SOCH.tagline}`} />
      {intake?.value === "off" && <Notice tone="warn">New volunteer applications are paused. Change this under Settings.</Notice>}
      <Notice>The Volunteer Reserve is kept apart from PAHAD membership: its own records, its own SOCH-VR IDs and its own statuses. Organisations never see the volunteer list; SOCH chooses and deploys every volunteer.</Notice>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={active.length} label="Active volunteers" href="/admin/soch/volunteers" tone="green" />
        <Stat n={vols.filter((v) => v.status === "applied").length} label="Applications waiting" href="/admin/soch/applications" tone="amber" />
        <Stat n={active.filter((v) => v.availability_status === "available").length} label="Available now" href="/admin/soch/availability" />
        <Stat n={orgs.filter((o) => o.status === "approved").length} label="Approved organisations" href="/admin/soch/organisations" tone="blue" />
        <Stat n={openReqs.length} label="Requests to review" href="/admin/soch/requests" tone="amber" />
        <Stat n={live.length} label="Approved, upcoming or running" href="/admin/soch/deployments" />
        <Stat n={deps.filter((d) => ["confirmed", "deployed", "completed"].includes(d.status)).length} label="Volunteer placements" href="/admin/soch/deployments" tone="green" />
        <Stat n={hours.toLocaleString("en-IN")} label="Volunteer hours recorded" href="/admin/soch/reports" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Coming up">
          {live.length === 0 ? <p className="text-sm text-muted">No approved programmes coming up.</p> : (
            <ul className="divide-y divide-line">
              {live.slice(0, 6).map((r) => {
                const placed = deps.filter((d) => d.request_id === r.id && !["declined", "cancelled", "no_show"].includes(d.status)).length;
                return (
                  <li key={r.id} className="py-3">
                    <Link href={`/admin/soch/deployments?request=${r.id}`} className="font-semibold text-teal hover:underline">{r.title}</Link>
                    <p className="text-xs text-muted">{r.ref} · {r.org_name} · {r.district} · {day(r.start_date)} · {placed}/{r.volunteers_needed} placed</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card title="Requests to review">
          {openReqs.length === 0 ? <p className="text-sm text-muted">Nothing waiting.</p> : (
            <ul className="divide-y divide-line">
              {openReqs.slice(0, 6).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-semibold text-ink">{r.title}</p>
                    <p className="text-xs text-muted">{r.ref} · {r.org_name} · needs {r.volunteers_needed}</p>
                  </div>
                  <RequestBadge s={r.status} />
                </li>
              ))}
            </ul>
          )}
          {manage && openReqs.length > 0 && <Link href="/admin/soch/requests" className="mt-3 inline-block text-sm font-semibold text-teal underline">Review requests</Link>}
        </Card>
        <Card title="Latest applications" className="lg:col-span-2">
          {recent.length === 0 ? <p className="text-sm text-muted">No one has registered yet. Share <Link href="/soch" className="underline">pahad.org/soch</Link>.</p> : (
            <ul className="divide-y divide-line">
              {recent.map((v) => (
                <li key={v.id} className="py-3 text-sm">
                  <Link href={`/admin/soch/volunteers/${v.id}`} className="font-semibold text-teal hover:underline">{v.name}</Link>
                  <span className="text-muted"> · {v.vr_id || "no ID yet"} · {v.district} · {labels(v.skills, VR_SKILLS).slice(0, 3).join(", ") || "no skills listed"} · {day(v.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
