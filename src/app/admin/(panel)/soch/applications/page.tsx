import Link from "next/link";
import { approveVolunteer, rejectVolunteer } from "@/app/admin/soch-actions";
import { ActionButton, AdminForm, Disclosure } from "@/components/admin/client";
import { Empty, Field } from "@/components/admin/ui";
import { day, Hidden, requireSoch, SochHeader, VolunteerBadge } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { labels, VR_AVAILABILITY, VR_INTERESTS, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Volunteer Applications · SOCH" };

export default async function Applications() {
  const { manage, contacts } = await requireSoch();
  const all = await db.all("vr_volunteers");
  const waiting = all.filter((v) => v.status === "applied").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const rejected = all.filter((v) => v.status === "rejected").sort((a, b) => (b.reviewed_at || "").localeCompare(a.reviewed_at || "")).slice(0, 20);

  return (
    <>
      <SochHeader active="applications" title="Volunteer Applications" description="People who registered on pahad.org/soch. Approving one issues the next permanent SOCH-VR ID; IDs are never reused." />
      {waiting.length === 0 ? <Empty>No applications waiting.</Empty> : (
        <ul className="space-y-4">
          {waiting.map((v) => (
            <li key={v.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/admin/soch/volunteers/${v.id}`} className="text-lg font-semibold text-teal hover:underline">{v.name}</Link>
                  <p className="text-sm text-muted">{v.district}{v.locality ? `, ${v.locality}` : ""} · {v.age_group || "age not given"} · {v.occupation || "occupation not given"} · applied {day(v.created_at)}</p>
                  <p className="mt-1 text-sm">{contacts ? `${v.email} · ${v.phone}` : <Hidden />}</p>
                </div>
                <VolunteerBadge s={v.status} />
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-muted">Interests: </dt><dd className="inline">{labels(v.interests, VR_INTERESTS).join(", ")}</dd></div>
                <div><dt className="inline text-muted">Skills: </dt><dd className="inline">{labels(v.skills, VR_SKILLS).join(", ") || "—"}</dd></div>
                <div><dt className="inline text-muted">Free: </dt><dd className="inline">{labels(v.availability, VR_AVAILABILITY).join(", ")}</dd></div>
                <div><dt className="inline text-muted">Share with partners: </dt><dd className="inline">{v.consent_share ? "Yes" : "No"}</dd></div>
                {v.member_no && <div><dt className="inline text-muted">PAHAD member no.: </dt><dd className="inline">{v.member_no}</dd></div>}
                {v.qualifications && <div><dt className="inline text-muted">Qualifications: </dt><dd className="inline">{v.qualifications}</dd></div>}
              </dl>
              {v.motivation && <p className="mt-3 rounded-xl bg-sand/60 p-3 text-sm italic text-ink">“{v.motivation}”</p>}
              {manage && (
                <div className="mt-4 flex flex-wrap items-start gap-3">
                  <ActionButton variant="primary" action={approveVolunteer.bind(null, v.id)} confirm={`Approve ${v.name} and issue a SOCH-VR ID?`}>Approve and issue ID</ActionButton>
                  <div className="min-w-[260px] flex-1">
                    <Disclosure summary="Don't approve">
                      <AdminForm action={rejectVolunteer} submitLabel="Mark as not approved">
                        <input type="hidden" name="id" value={v.id} />
                        <Field label="Reason (sent to the applicant, optional)"><textarea name="reason" rows={2} className="field" /></Field>
                      </AdminForm>
                    </Disclosure>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {rejected.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 font-display text-xl text-teal">Recently not approved</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {rejected.map((v) => (
              <li key={v.id} className="px-5 py-3 text-sm"><Link href={`/admin/soch/volunteers/${v.id}`} className="font-semibold text-teal hover:underline">{v.name}</Link> <span className="text-muted">· {day(v.reviewed_at)} by {v.reviewed_by}{v.reject_reason ? ` · ${v.reject_reason}` : ""}</span></li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
