import Link from "next/link";
import { setVolunteerAvailability } from "@/app/admin/soch-actions";
import { ActionButton } from "@/components/admin/client";
import { Empty } from "@/components/admin/ui";
import { AvailabilityBadge, day, Hidden, requireSoch, SochHeader, Stat } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, VR_AVAILABILITY, VR_AVAILABILITY_STATUS, VR_DISTRICTS } from "@/lib/soch";

export const metadata = { title: "Availability · SOCH" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Availability({ searchParams }: PageProps<"/admin/soch/availability">) {
  const { manage, contacts } = await requireSoch();
  const sp = await searchParams;
  const district = one(sp.district);
  const show = one(sp.show);
  const today = new Date().toISOString().slice(0, 10);
  const active = (await db.all("vr_volunteers")).filter((v) => v.status === "active");
  const rows = active
    .filter((v) => !district || v.district === district)
    .filter((v) => !show || v.availability_status === show || (show === "emergencies" && v.availability.includes("emergencies")))
    .sort((a, b) => a.district.localeCompare(b.district) || a.name.localeCompare(b.name));

  return (
    <>
      <SochHeader active="availability" title="Availability Management" description="Who can be called on now. Change a volunteer's availability when they tell you; an end date makes it clear when it should be checked again." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Object.entries(VR_AVAILABILITY_STATUS).map(([k, l]) => <Stat key={k} n={active.filter((v) => v.availability_status === k).length} label={l} href={`/admin/soch/availability?show=${k}`} tone={k === "available" ? "green" : k === "limited" ? "amber" : "teal"} />)}
        <Stat n={active.filter((v) => v.availability.includes("emergencies")).length} label="On call for emergencies" href="/admin/soch/availability?show=emergencies" tone="blue" />
      </div>
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <select name="district" defaultValue={district} className="field max-w-xs" aria-label="District">
          <option value="">All districts</option>
          {VR_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        {show && <input type="hidden" name="show" value={show} />}
        <button className="btn btn-primary">Filter</button>
        <Link href="/admin/soch/availability" className="btn btn-outline">Clear</Link>
      </form>
      {rows.length === 0 ? <Empty>No active volunteers match.</Empty> : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {rows.map((v) => {
            const stale = v.available_until && v.available_until < today;
            return (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/soch/volunteers/${v.id}`} className="font-semibold text-teal hover:underline">{v.name}</Link> <span className="font-mono text-xs text-muted">{v.vr_id}</span>
                  <p className="text-xs text-muted">{v.district} · usually {labels(v.availability, VR_AVAILABILITY).join(", ").toLowerCase()} · {contacts ? v.phone : <Hidden />}{v.available_until && <span className={stale ? "font-semibold text-red-700" : ""}> · until {day(v.available_until)}{stale ? " (check again)" : ""}</span>}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <AvailabilityBadge s={v.availability_status} />
                  {manage && Object.entries(VR_AVAILABILITY_STATUS).filter(([k]) => k !== v.availability_status).map(([k, l]) => (
                    <ActionButton key={k} action={setVolunteerAvailability.bind(null, v.id, k)}>{l}</ActionButton>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
