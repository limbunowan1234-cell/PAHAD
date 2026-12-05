import Link from "next/link";
import { CheckSquare, FilePlus2, Gauge, ImagePlus, Inbox, UserPlus, Users } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { abilities, can, ROLES, roleTitle } from "@/lib/permissions";
import { formatDate } from "@/lib/utils";
import type { PublicUser } from "@/lib/types";
import { Badge, Card, Empty, PageHeader } from "@/components/admin/ui";
import { MemberPortal } from "@/components/admin/MemberPortal";
import { AdminDesk, CreatorStudio, PresidentDesk, WebsiteDesk } from "@/components/admin/dashboards";

export const metadata = { title: "Dashboard" };

// Each kind of account gets its own dashboard home:
// President → decisions desk · SYS → website desk · other admins → their scoped work (L2A/L2B noted)
// C1A / C1B → creator studio · L6 → member portal · H1 → honorary card.
export default async function Dashboard() {
  const user = await requireUser();
  if (user.role === "creator" || user.role === "contributor") return <CreatorStudio user={user} />;

  const role = ROLES.find((r) => r.id === user.role)!;
  const quick = [
    { label: "New content", href: "/admin/content/new", icon: FilePlus2, show: can(user.role, "content.create") },
    { label: "Add member", href: "/admin/members#add", icon: UserPlus, show: can(user.role, "members.create") },
    { label: "Upload photos", href: "/admin/gallery", icon: ImagePlus, show: can(user.role, "media.upload") },
    { label: "Assign a task", href: "/admin/tasks#assign", icon: CheckSquare, show: can(user.role, "tasks.assign") },
    { label: "Read messages", href: "/admin/submissions", icon: Inbox, show: can(user.role, "submissions.view") },
    { label: "Command Centre", href: "/admin/command", icon: Gauge, show: can(user.role, "command.view") },
    { label: "Manage admins", href: "/admin/team", icon: Users, show: can(user.role, "team.manage") },
  ].filter((q) => q.show);
  const member = user.role === "editor" || user.role === "honorary";

  return (
    <>
      <PageHeader
        title={`Namaste, ${user.name.split(" ")[0]}`}
        description={
          <>
            You are signed in as <strong>{roleTitle(user)}</strong> ({role.tier}){user.designation && user.designation !== role.label ? ` · ${user.designation}` : ""}. {role.summary}
          </>
        }
      />

      {!member && quick.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {quick.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="inline-flex items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900">
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          ))}
        </div>
      )}

      {user.role === "super_admin" ? <PresidentDesk user={user} />
        : user.role === "sysadmin" ? <WebsiteDesk user={user} />
        : member ? <MemberHome user={user} />
        : <AdminDesk user={user} />}
    </>
  );
}

async function MemberHome({ user }: { user: PublicUser }) {
  const [tasks, users] = await Promise.all([db.all("tasks"), db.all("users")]);
  const myTasks = tasks.filter((t) => t.assigned_to === user.id && t.status !== "done");
  const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? "—";
  return (
    <>
      {user.role === "editor" && <MemberPortal user={user} />}
      {user.role === "honorary" && (
        <section className="mb-6 rounded-2xl border border-line bg-sand/60 p-5">
          <h2 className="font-display text-xl text-teal">H1 Honorary Member</h2>
          <p className="mt-1 text-sm text-ink/80">Thank you for guiding PAHAD. You can share advice and training notes (they are reviewed before publishing) and see sessions PAHAD asks you to lead under My tasks. Your advice is non-binding.</p>
          <p className="mt-2 text-xs text-muted">Associates have no voting rights in PAHAD polls.</p>
        </section>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="My tasks">
          {myTasks.length ? (
            <ul className="divide-y divide-line">
              {myTasks.slice(0, 6).map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-ink">{t.title}</p>
                    <p className="text-xs text-muted">From {nameOf(t.assigned_by)}{t.due_date && ` · due ${formatDate(t.due_date)}`}</p>
                  </div>
                  <Badge tone={t.priority === "high" ? "red" : t.status === "in_progress" ? "amber" : "grey"}>
                    {t.priority === "high" ? "High priority" : t.status === "in_progress" ? "In progress" : "To do"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : <Empty>No open tasks. Nice work.</Empty>}
        </Card>
        <Card title="What your role can do">
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {abilities(user.role).map((a) => <li key={a} className="rounded-lg bg-sand px-3 py-2 text-teal">{a}</li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
