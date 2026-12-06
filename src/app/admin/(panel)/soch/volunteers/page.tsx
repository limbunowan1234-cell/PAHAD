import Link from "next/link";
import { Empty } from "@/components/admin/ui";
import { AvailabilityBadge, Hidden, requireSoch, SochHeader, VolunteerBadge } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, list, VOLUNTEER_STATUS, VR_AVAILABILITY_STATUS, VR_DISTRICTS, VR_INTERESTS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Volunteer Registry · SOCH" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function VolunteerRegistry({ searchParams }: PageProps<"/admin/soch/volunteers">) {
  const { contacts } = await requireSoch();
  const sp = await searchParams;
  const q = one(sp.q).trim().toLowerCase().slice(0, 80);
  const status = one(sp.status) || "active";
  const district = one(sp.district);
  const skill = one(sp.skill);
  const interest = one(sp.interest);
  const avail = one(sp.availability);

  const all = await db.all("vr_volunteers");
  const rows = all
    .filter((v) => status === "all" ? v.status !== "applied" : v.status === status)
    .filter((v) => !district || v.district === district)
    .filter((v) => !skill || list(v.skills).includes(skill))
    .filter((v) => !interest || list(v.interests).includes(interest))
    .filter((v) => !avail || v.availability_status === avail)
    .filter((v) => !q || [v.name, v.vr_id, v.locality, v.occupation, v.qualifications, ...(contacts ? [v.email, v.phone] : [])].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (a.vr_id || "~").localeCompare(b.vr_id || "~") || a.name.localeCompare(b.name));

  return (
    <>
      <SochHeader active="volunteers" title="Volunteer Registry" description="Every approved volunteer, with their permanent SOCH-VR ID. Search and filter by district, skill, interest and availability." />
      <form method="get" className="mb-6 grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Name, ID, place…" className="field lg:col-span-2" aria-label="Search" />
        <select name="status" defaultValue={status} className="field" aria-label="Status">
          <option value="all">All statuses</option>
          {Object.entries(VOLUNTEER_STATUS).filter(([k]) => k !== "applied").map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="district" defaultValue={district} className="field" aria-label="District">
          <option value="">All districts</option>
          {VR_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select name="skill" defaultValue={skill} className="field" aria-label="Skill">
          <option value="">Any skill</option>
          {Object.entries(VR_SKILLS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="availability" defaultValue={avail} className="field" aria-label="Availability">
          <option value="">Any availability</option>
          {Object.entries(VR_AVAILABILITY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="interest" defaultValue={interest} className="field lg:col-span-2" aria-label="Area of interest">
          <option value="">Any area of interest</option>
          {Object.entries(VR_INTERESTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <div className="flex gap-2 lg:col-span-4">
          <button className="btn btn-primary">Filter</button>
          <Link href="/admin/soch/volunteers" className="btn btn-outline">Clear</Link>
        </div>
      </form>
      <p className="mb-3 text-sm text-muted">{rows.length} volunteer{rows.length === 1 ? "" : "s"}</p>
      {rows.length === 0 ? <Empty>No volunteers match.</Empty> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-sand/50 text-xs uppercase tracking-wide text-muted">
              <tr><th className="px-4 py-3">ID</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Skills</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Availability</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((v) => (
                <tr key={v.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{v.vr_id || "—"}</td>
                  <td className="px-4 py-3"><Link href={`/admin/soch/volunteers/${v.id}`} className="font-semibold text-teal hover:underline">{v.name}</Link>{v.member_no && <span className="block text-xs text-muted">Also PAHAD member</span>}</td>
                  <td className="px-4 py-3">{v.district}{v.locality && <span className="block text-xs text-muted">{v.locality}</span>}</td>
                  <td className="px-4 py-3 text-xs">{labels(v.skills, VR_SKILLS).join(", ") || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">{contacts ? v.phone : <Hidden />}</td>
                  <td className="px-4 py-3"><AvailabilityBadge s={v.availability_status} /></td>
                  <td className="px-4 py-3"><VolunteerBadge s={v.status} />{v.consent_share && <span className="mt-1 block text-[11px] text-muted">May share with partners</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
