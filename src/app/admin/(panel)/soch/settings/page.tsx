import Link from "next/link";
import { setVolunteerIntake } from "@/app/admin/soch-actions";
import { ActionButton } from "@/components/admin/client";
import { Badge, Card, Notice } from "@/components/admin/ui";
import { requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { roleLabel } from "@/lib/permissions";
import { canManageVr, canSeeVrContacts, canViewVr, canVrSettings, formatVrId, SOCH, SOCH_UNIT_ID, VR_COUNTER, VR_INTAKE } from "@/lib/soch";

export const metadata = { title: "Settings · SOCH" };

export default async function SochSettings() {
  const { settings } = await requireSoch();
  const [intake, counter, users, unit] = await Promise.all([db.get("settings", VR_INTAKE), db.get("settings", VR_COUNTER), db.all("users"), db.get("units", SOCH_UNIT_ID)]);
  const open = intake?.value !== "off";
  const last = Number(counter?.value) || 0;
  const people = users.filter((u) => u.active && canViewVr(u)).sort((a, b) => Number(canManageVr(b)) - Number(canManageVr(a)) || a.name.localeCompare(b.name));
  const yes = (b: boolean) => (b ? <Badge tone="green">Yes</Badge> : <span className="text-xs text-muted">No</span>);

  return (
    <>
      <SochHeader active="settings" title="Settings and Permissions" description="Who can do what in the Volunteer Reserve, and whether new volunteers can apply." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Volunteer applications">
          <p className="text-sm">New applications on <Link href={SOCH.path} className="text-teal underline">pahad.org/soch</Link> are <strong>{open ? "open" : "paused"}</strong>. Organisations can register and send requests either way.</p>
          <div className="mt-4">
            {settings ? (
              <ActionButton variant="primary" action={setVolunteerIntake.bind(null, !open)} confirm={open ? "Pause new volunteer applications?" : "Open volunteer applications?"}>{open ? "Pause applications" : "Open applications"}</ActionButton>
            ) : <p className="text-xs text-muted">Only the President or SOCH&apos;s Managing Director can change this.</p>}
          </div>
        </Card>
        <Card title="Volunteer IDs">
          <p className="text-sm">IDs are issued only when an application is approved, in order, and never reused, even if a volunteer leaves.</p>
          <p className="mt-3 text-sm">Last issued: <strong className="font-mono">{last ? formatVrId(last) : "none yet"}</strong> · Next: <strong className="font-mono">{formatVrId(last + 1)}</strong></p>
        </Card>
      </div>

      <Card title="Who can do what" className="mt-6">
        <Notice>
          Access follows PAHAD&apos;s roles. The President, General Secretary and CED manage the Reserve; so do SOCH&apos;s own Managing Director and Department Heads.
          SOCH&apos;s Project Coordinators can see volunteers and their contact details. Joint Secretary, Executive Secretary and Record Officer can view, without contact details.
          To give someone a SOCH role, set their role and directorate {unit ? <>(<strong>{unit.name}</strong>)</> : "(SOCH)"} under <Link href="/admin/team" className="underline">Admin Team</Link>.
        </Notice>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr><th className="py-2 pr-4">Person</th><th className="py-2 pr-4">Role</th><th className="py-2 pr-4">View</th><th className="py-2 pr-4">Contacts</th><th className="py-2 pr-4">Manage</th><th className="py-2">Settings</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {people.map((u) => (
                <tr key={u.id}>
                  <td className="py-2 pr-4 font-semibold text-ink">{u.name}</td>
                  <td className="py-2 pr-4 text-muted">{roleLabel(u.role)}{u.directorate === SOCH_UNIT_ID ? " · SOCH" : ""}</td>
                  <td className="py-2 pr-4">{yes(true)}</td>
                  <td className="py-2 pr-4">{yes(canSeeVrContacts(u))}</td>
                  <td className="py-2 pr-4">{yes(canManageVr(u))}</td>
                  <td className="py-2">{yes(canVrSettings(u))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Data protection" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
          <li>Volunteer records are kept separately from PAHAD membership records and are never merged.</li>
          <li>Organisations see only the status of their own request and the number of confirmed volunteers, never names or contacts.</li>
          <li>For an organisation&apos;s request, SOCH can place only volunteers who agreed to share their details with partner organisations.</li>
          <li>Phone numbers, emails and emergency contacts are hidden from people without contact access, including in downloads.</li>
          <li>Every approval, decision, placement, change and download is written to the audit log (SOCH → Notifications, and Admin → Activity Log).</li>
        </ul>
      </Card>
    </>
  );
}
