import Link from "next/link";
import { notFound } from "next/navigation";
import { approveVolunteer, rejectVolunteer, updateVolunteer } from "@/app/admin/soch-actions";
import { ActionButton, AdminForm, Disclosure } from "@/components/admin/client";
import { Card, Field } from "@/components/admin/ui";
import { AvailabilityBadge, day, DeploymentBadge, Hidden, requireSoch, SochHeader, VolunteerBadge } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, list, VR_AVAILABILITY, VR_AVAILABILITY_STATUS, VR_DISTRICTS, VR_INTERESTS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Volunteer · SOCH" };

function Checks({ name, items, value }: { name: string; items: Record<string, string>; value: string }) {
  const on = new Set(list(value));
  return (
    <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(items).map(([k, l]) => (
        <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} value={k} defaultChecked={on.has(k)} /> {l}</label>
      ))}
    </div>
  );
}

export default async function VolunteerDetail({ params }: PageProps<"/admin/soch/volunteers/[id]">) {
  const { manage, contacts } = await requireSoch();
  const { id } = await params;
  const v = await db.get("vr_volunteers", id);
  if (!v) notFound();
  const deps = await db.findBy("vr_deployments", "volunteer_id", v.id);
  const reqs = new Map((await db.all("vr_requests")).map((r) => [r.id, r]));
  const hours = deps.reduce((s, d) => s + (d.hours || 0), 0);
  const row = (k: string, val: React.ReactNode) => (
    <div className="grid grid-cols-3 gap-3 py-2 text-sm"><dt className="text-muted">{k}</dt><dd className="col-span-2 text-ink">{val || "—"}</dd></div>
  );

  return (
    <>
      <SochHeader active={v.status === "applied" ? "applications" : "volunteers"} title={v.name} description={v.vr_id ? `Volunteer ID ${v.vr_id}` : "No volunteer ID yet: it's issued when the application is approved."} />
      <Link href={v.status === "applied" ? "/admin/soch/applications" : "/admin/soch/volunteers"} className="mb-4 inline-block text-sm font-semibold text-teal underline">← Back</Link>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Record">
          <div className="mb-3 flex flex-wrap gap-2"><VolunteerBadge s={v.status} /><AvailabilityBadge s={v.availability_status} />{v.consent_share ? <span className="text-xs text-teal">Agreed to share details with partners</span> : <span className="text-xs text-muted">Did not agree to share details with partners</span>}</div>
          <dl className="divide-y divide-line">
            {row("SOCH-VR ID", v.vr_id && <span className="font-mono">{v.vr_id}</span>)}
            {row("Email", contacts ? v.email : <Hidden />)}
            {row("Phone", contacts ? v.phone : <Hidden />)}
            {row("District", `${v.district}${v.locality ? `, ${v.locality}` : ""}`)}
            {row("Age group / gender", [v.age_group, v.gender].filter(Boolean).join(" · "))}
            {row("Occupation", v.occupation)}
            {row("Qualifications", v.qualifications)}
            {row("Skills", labels(v.skills, VR_SKILLS).join(", "))}
            {row("Languages", v.languages.split(",").join(", "))}
            {row("Areas of interest", labels(v.interests, VR_INTERESTS).join(", "))}
            {row("Usually free", labels(v.availability, VR_AVAILABILITY).join(", "))}
            {row("Available until", v.available_until && day(v.available_until))}
            {row("Emergency contact", contacts ? [v.emergency_name, v.emergency_phone].filter(Boolean).join(" · ") : <Hidden />)}
            {row("PAHAD member no.", v.member_no && `${v.member_no} (given by the volunteer; membership is separate)`)}
            {row("Why they volunteer", v.motivation)}
            {row("Applied", day(v.created_at))}
            {row("Reviewed", v.reviewed_at && `${day(v.reviewed_at)} by ${v.reviewed_by}`)}
            {v.status === "rejected" && row("Reason", v.reject_reason)}
            {manage && row("Internal notes", v.internal_notes)}
          </dl>
        </Card>
        <div className="space-y-6">
          {manage && v.status === "applied" && (
            <Card title="Decide this application">
              <p className="mb-4 text-sm text-muted">Approving issues the next permanent SOCH-VR ID and emails it to the volunteer.</p>
              <ActionButton variant="primary" action={approveVolunteer.bind(null, v.id)} confirm={`Approve ${v.name} and issue a SOCH-VR ID?`}>Approve and issue ID</ActionButton>
              <div className="mt-5">
                <Disclosure summary="Don't approve">
                  <AdminForm action={rejectVolunteer} submitLabel="Mark as not approved">
                    <input type="hidden" name="id" value={v.id} />
                    <Field label="Reason (sent to the applicant, optional)"><textarea name="reason" rows={3} className="field" /></Field>
                  </AdminForm>
                </Disclosure>
              </div>
            </Card>
          )}
          <Card title={`Deployments (${deps.length}) · ${hours} h`}>
            {deps.length === 0 ? <p className="text-sm text-muted">Not placed on any programme yet.</p> : (
              <ul className="divide-y divide-line">
                {deps.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((d) => {
                  const r = reqs.get(d.request_id);
                  return (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div>
                        <Link href={`/admin/soch/deployments?request=${d.request_id}`} className="font-semibold text-teal hover:underline">{r?.title ?? "Request"}</Link>
                        <p className="text-xs text-muted">{r?.ref} · {r?.org_name} · {r && day(r.start_date)}{d.role ? ` · ${d.role}` : ""}{d.hours ? ` · ${d.hours} h` : ""}</p>
                      </div>
                      <DeploymentBadge s={d.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          {manage && v.status !== "applied" && v.status !== "rejected" && (
            <Card title="Update record">
              <AdminForm action={updateVolunteer}>
                <input type="hidden" name="id" value={v.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Status">
                    <select name="status" defaultValue={v.status} className="field">
                      <option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option>
                    </select>
                  </Field>
                  <Field label="Availability">
                    <select name="availability_status" defaultValue={v.availability_status} className="field">
                      {Object.entries(VR_AVAILABILITY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </Field>
                  <Field label="Available until (optional)"><input type="date" name="available_until" defaultValue={v.available_until} className="field" /></Field>
                  <Field label="Phone"><input name="phone" defaultValue={v.phone} className="field" /></Field>
                  <Field label="District">
                    <select name="district" defaultValue={v.district} className="field">{VR_DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
                  </Field>
                  <Field label="Town / village"><input name="locality" defaultValue={v.locality} className="field" /></Field>
                  <Field label="Occupation"><input name="occupation" defaultValue={v.occupation} className="field" /></Field>
                  <Field label="Qualifications"><input name="qualifications" defaultValue={v.qualifications} className="field" /></Field>
                  <Field label="Emergency contact name"><input name="emergency_name" defaultValue={v.emergency_name} className="field" /></Field>
                  <Field label="Emergency contact phone"><input name="emergency_phone" defaultValue={v.emergency_phone} className="field" /></Field>
                </div>
                <Field label="Skills"><Checks name="skills" items={VR_SKILLS} value={v.skills} /></Field>
                <Field label="Areas of interest"><Checks name="interests" items={VR_INTERESTS} value={v.interests} /></Field>
                <Field label="Usually free"><Checks name="availability" items={VR_AVAILABILITY} value={v.availability} /></Field>
                <Field label="Internal notes (SOCH only)"><textarea name="internal_notes" rows={3} defaultValue={v.internal_notes} className="field" /></Field>
              </AdminForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
