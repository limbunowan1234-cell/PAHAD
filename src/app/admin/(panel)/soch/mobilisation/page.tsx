import Link from "next/link";
import { createInternalRequest } from "@/app/admin/soch-actions";
import { AdminForm, Disclosure } from "@/components/admin/client";
import { Empty, Field } from "@/components/admin/ui";
import { day, RequestBadge, requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, list, VR_DISTRICTS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Internal Mobilisation · SOCH" };

export default async function Mobilisation() {
  const { manage } = await requireSoch();
  const [reqs, deps, vols] = await Promise.all([db.all("vr_requests"), db.all("vr_deployments"), db.all("vr_volunteers")]);
  const internal = reqs.filter((r) => r.source === "internal").sort((a, b) => b.start_date.localeCompare(a.start_date));
  const active = vols.filter((v) => v.status === "active");

  return (
    <>
      <SochHeader active="mobilisation" title="Internal Mobilisation" description="Call up volunteers for PAHAD's own programmes, drives and emergencies. A mobilisation starts approved; choose the volunteers under Deployments." />
      {manage && (
        <div className="mb-8">
          <Disclosure summary="New mobilisation" defaultOpen={internal.length === 0}>
            <AdminForm action={createInternalRequest} submitLabel="Create mobilisation" resetOnSuccess>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Programme or activity *"><input name="title" required className="field" placeholder="e.g. Monsoon relief: Mirik" /></Field>
                <Field label="PAHAD programme / directorate"><input name="programme" className="field" placeholder="e.g. SOCH, RISE, CIVIC" /></Field>
                <Field label="Start date *"><input name="start_date" type="date" required className="field" /></Field>
                <Field label="End date"><input name="end_date" type="date" className="field" /></Field>
                <Field label="Volunteers needed *"><input name="volunteers_needed" type="number" min={1} max={1000} required className="field" /></Field>
                <Field label="District / region *">
                  <select name="district" required defaultValue="" className="field"><option value="" disabled>Choose…</option>{VR_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
                </Field>
                <Field label="Venue / location" className="sm:col-span-2"><input name="location" className="field" /></Field>
              </div>
              <Field label="What volunteers will do"><textarea name="description" rows={3} className="field" /></Field>
              <Field label="Skills needed">
                <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(VR_SKILLS).map(([k, l]) => (
                    <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name="skills" value={k} /> {l} <span className="text-xs text-muted">({active.filter((v) => list(v.skills).includes(k)).length})</span></label>
                  ))}
                </div>
              </Field>
            </AdminForm>
          </Disclosure>
        </div>
      )}
      {internal.length === 0 ? <Empty>No mobilisations yet.</Empty> : (
        <ul className="space-y-3">
          {internal.map((r) => {
            const placed = deps.filter((d) => d.request_id === r.id && !["declined", "cancelled", "no_show"].includes(d.status)).length;
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-ink">{r.title}</p>
                    <p className="text-sm text-muted">{r.ref} · {r.org_name} · {r.district}{r.location ? `, ${r.location}` : ""} · {day(r.start_date)}{r.end_date && r.end_date !== r.start_date ? ` – ${day(r.end_date)}` : ""}</p>
                    {r.skills_needed && <p className="mt-1 text-xs text-muted">Skills: {labels(r.skills_needed, VR_SKILLS).join(", ")}</p>}
                  </div>
                  <RequestBadge s={r.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                  <span><strong>{placed}</strong> of {r.volunteers_needed} placed</span>
                  <Link href={`/admin/soch/deployments?request=${r.id}`} className="font-semibold text-teal underline">Choose volunteers</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
