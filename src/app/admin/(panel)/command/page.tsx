import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Badge, Card, Empty, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { getCommandCentre } from "@/lib/command-centre";
import { canView } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Command Centre" };

const GROUP_TONE: Record<string, "green" | "amber" | "teal" | "grey"> = {
  Appointments: "teal", "Projects & programmes": "green", Decisions: "amber", Announcements: "grey", Published: "green", Voting: "grey",
};

/** Executive Command Centre: the President's and Governing Body's overview of the whole institution. */
export default async function CommandCentre() {
  const user = await requireUser();
  if (!canView(user.role, "command.view")) redirect("/admin");
  const { indicators, attention, recent, offices, directorates } = await getCommandCentre();
  const high = attention.filter((a) => a.level === "high");

  return (
    <>
      <PageHeader title="Executive Command Centre" description="The whole institution at a glance: indicators, what needs attention, recent decisions, governance and the directorates. Figures come live from the dashboard's own records." />

      <h2 className="mb-3 font-display text-xl text-teal">Institutional indicators</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {indicators.map((i) => (
          <Link key={i.key} href={i.href} className="rounded-2xl border border-line bg-white p-5 hover:border-teal">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-coral-700">{i.label}</p>
            <p className="mt-1 font-display text-4xl text-teal">{i.value}</p>
            <p className="mt-1 text-sm text-muted">{i.detail}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title={`Attention required${attention.length ? ` (${attention.length})` : ""}`}>
          {attention.length ? (
            <ul className="space-y-2">
              {attention.map((a) => (
                <li key={a.text}>
                  <Link href={a.href} className={`flex items-start gap-3 rounded-xl p-3 text-sm hover:ring-1 hover:ring-teal ${a.level === "high" ? "bg-red-50 text-red-900" : "bg-sand text-ink"}`}>
                    <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${a.level === "high" ? "text-red-700" : "text-coral-700"}`} aria-hidden />
                    <span className="flex-1">{a.text}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-teal"><CheckCircle2 className="h-5 w-5" aria-hidden /> Nothing needs attention right now.</p>
          )}
          {high.length > 0 && <p className="mt-3 text-xs text-muted">Items in red are for the President&apos;s attention first.</p>}
          <p className="mt-3 text-xs text-muted">Not tracked yet: directorates&apos; monthly reports and programme deadlines (they need their own modules).</p>
        </Card>

        <Card title="Institutional activity">
          {recent.length ? (
            <ul className="space-y-3 text-sm">
              {recent.map((a) => (
                <li key={a.id} className="flex items-start gap-3">
                  <Badge tone={GROUP_TONE[a.group] ?? "grey"}>{a.group}</Badge>
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold text-teal">{a.who}</span> {a.text}
                    <span className="block text-xs text-muted">{formatDate(a.at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : <Empty>Appointments, new projects, decisions and announcements will appear here.</Empty>}
        </Card>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Card title="Governance">
          <ul className="divide-y divide-line text-sm">
            {offices.map((o) => (
              <li key={o.role} className="flex items-start justify-between gap-3 py-2.5">
                <span><span className="font-semibold text-ink">{o.code}</span> {o.label}</span>
                <span className="text-right">
                  {o.holders.length ? <span className="text-ink">{o.holders.join(", ")}</span> : <Badge tone={o.seats ? "red" : "grey"}>{o.seats ? "Vacant" : "None"}</Badge>}
                  {o.seats > 1 && <span className="block text-xs text-muted">{o.holders.length} of {o.seats} seats</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-teal">
            <Link href="/governance" target="_blank" className="underline">Public organogram</Link>
            <Link href="/admin/team" className="underline">Admin Team</Link>
            <Link href="/admin/structure" className="underline">Structure</Link>
          </div>
        </Card>

        <Card title="Directorates">
          {directorates.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="py-2 pr-3">Directorate</th><th className="pr-3">Managing Director</th><th className="pr-3 text-right">Depts</th><th className="pr-3 text-right">Programmes</th><th className="pr-3 text-right">Projects</th><th className="pr-3 text-right">Members</th><th className="text-right">Published</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {directorates.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 pr-3 font-semibold text-ink">{d.name} <Badge tone={d.orgWide ? "teal" : "grey"}>{d.orgWide ? "L2A" : "L2B"}</Badge> {!d.active && <Badge>Off</Badge>}</td>
                      <td className="pr-3">{d.head || <span className="text-red-700">Vacant</span>}</td>
                      <td className="pr-3 text-right">{d.departments}</td>
                      <td className="pr-3 text-right">{d.programmes}</td>
                      <td className="pr-3 text-right">{d.projectsActive}<span className="text-muted"> / {d.projectsDone} done</span></td>
                      <td className="pr-3 text-right">{d.members}</td>
                      <td className="text-right">{d.published}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Add directorates in Structure.</Empty>}
        </Card>
      </div>
    </>
  );
}
