import { Card } from "@/components/admin/ui";
import { requireSoch, SochHeader, Stat } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { DEPLOYMENT_STATUS, list, REQUEST_STATUS, VOLUNTEER_STATUS, VR_DISTRICTS, VR_INTERESTS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Reports · SOCH" };

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  const shown = rows.filter(([, n]) => n > 0);
  if (shown.length === 0) return <p className="text-sm text-muted">Nothing yet.</p>;
  return (
    <ul className="space-y-2">
      {shown.map(([label, n]) => (
        <li key={label} className="text-sm">
          <div className="flex justify-between gap-3"><span>{label}</span><span className="tabular-nums font-semibold">{n}</span></div>
          <div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-teal" style={{ width: `${(n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export default async function Reports() {
  const { contacts } = await requireSoch();
  const [vols, reqs, deps, orgs] = await Promise.all([db.all("vr_volunteers"), db.all("vr_requests"), db.all("vr_deployments"), db.all("vr_organisations")]);
  const active = vols.filter((v) => v.status === "active");
  const hours = deps.reduce((s, d) => s + (d.hours || 0), 0);
  const served = new Set(deps.filter((d) => ["deployed", "completed"].includes(d.status)).map((d) => d.volunteer_id)).size;
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - (5 - i));
    return d.toISOString().slice(0, 7);
  });
  const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <SochHeader active="reports" title="Reports and Analytics" description="How the Reserve is growing and being used. Download the records as spreadsheets (CSV) for reports to the Governing Body." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={active.length} label="Active volunteers" tone="green" />
        <Stat n={served} label="Volunteers who have served" />
        <Stat n={hours.toLocaleString("en-IN")} label="Volunteer hours" tone="blue" />
        <Stat n={reqs.filter((r) => ["approved", "fulfilled", "closed"].includes(r.status)).length} label="Programmes supported" tone="amber" />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a CSV download, not a page */}
        <a href="/admin/soch/reports/export?type=volunteers" className="btn btn-outline">Download volunteers (CSV){contacts ? "" : " without contacts"}</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a CSV download, not a page */}
        <a href="/admin/soch/reports/export?type=requests" className="btn btn-outline">Download requests (CSV)</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a CSV download, not a page */}
        <a href="/admin/soch/reports/export?type=deployments" className="btn btn-outline">Download deployments (CSV)</a>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card title="New applications by month"><Bars rows={months.map((m) => [monthLabel(m), vols.filter((v) => v.created_at.startsWith(m)).length])} /></Card>
        <Card title="Volunteer hours by month"><Bars rows={months.map((m) => [monthLabel(m), deps.filter((d) => d.updated_at.startsWith(m)).reduce((s, d) => s + (d.hours || 0), 0)])} /></Card>
        <Card title="Active volunteers by district"><Bars rows={VR_DISTRICTS.map((d) => [d, active.filter((v) => v.district === d).length])} /></Card>
        <Card title="Active volunteers by skill"><Bars rows={Object.entries(VR_SKILLS).map(([k, l]) => [l, active.filter((v) => list(v.skills).includes(k)).length] as [string, number]).sort((a, b) => b[1] - a[1])} /></Card>
        <Card title="Areas of interest"><Bars rows={Object.entries(VR_INTERESTS).map(([k, l]) => [l, active.filter((v) => list(v.interests).includes(k)).length])} /></Card>
        <Card title="Volunteer records by status"><Bars rows={Object.entries(VOLUNTEER_STATUS).map(([k, l]) => [l, vols.filter((v) => v.status === k).length])} /></Card>
        <Card title="Requests by status"><Bars rows={Object.entries(REQUEST_STATUS).map(([k, l]) => [l, reqs.filter((r) => r.status === k).length])} /></Card>
        <Card title="Placements by status"><Bars rows={Object.entries(DEPLOYMENT_STATUS).map(([k, l]) => [l, deps.filter((d) => d.status === k).length])} /></Card>
        <Card title="Requests: internal and external"><Bars rows={[["Internal mobilisations", reqs.filter((r) => r.source === "internal").length], ["External requests", reqs.filter((r) => r.source === "external").length], ["Organisations approved", orgs.filter((o) => o.status === "approved").length]]} /></Card>
      </div>
    </>
  );
}
