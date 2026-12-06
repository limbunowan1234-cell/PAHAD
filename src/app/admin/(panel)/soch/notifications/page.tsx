import Link from "next/link";
import { Card, Empty } from "@/components/admin/ui";
import { requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";

export const metadata = { title: "Notifications · SOCH" };

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function SochNotifications() {
  const { user } = await requireSoch();
  const [mine, activity] = await Promise.all([db.findBy("notifications", "user_id", user.id), db.findBy("activity", "entity", "soch-vr")]);
  const notes = mine.filter((n) => n.link.startsWith("/admin/soch")).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50);
  const log = activity.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 150);

  return (
    <>
      <SochHeader active="notifications" title="Notifications" description="Alerts about new applications, organisations and requests, and the audit trail of everything done in the Volunteer Reserve. Applicants and organisations are emailed automatically when SOCH decides." />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Your SOCH alerts" className="lg:col-span-2">
          {notes.length === 0 ? <p className="text-sm text-muted">No alerts. SOCH&apos;s managers get one for every new application, organisation and request.</p> : (
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <li key={n.id} className="py-3 text-sm">
                  <Link href={n.link} className={n.read ? "text-ink hover:underline" : "font-semibold text-teal hover:underline"}>{n.message}</Link>
                  <p className="text-xs text-muted">{when(n.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Audit log" className="lg:col-span-3">
          {log.length === 0 ? <Empty>Nothing recorded yet.</Empty> : (
            <ul className="divide-y divide-line">
              {log.map((a) => (
                <li key={a.id} className="py-2.5 text-sm">
                  <p className="text-ink">{a.summary}</p>
                  <p className="text-xs text-muted">{a.actor_name} · {a.action} · {when(a.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
