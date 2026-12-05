import "server-only";
import { db } from "./db";
import { ROLES } from "./permissions";
import type { Role } from "./types";

// The Executive Command Centre (Admin → Command Centre): an institutional overview for the President and the
// Governing Body, built entirely from data the dashboard already keeps. Nothing here is stored separately.

export type Indicator = { key: string; label: string; value: number; detail: string; href: string };
export type Attention = { level: "high" | "normal"; text: string; href: string };
export type ActivityItem = { id: string; group: string; who: string; text: string; at: string };
export type Office = { role: Role; code: string; label: string; holders: string[]; seats: number };
export type DirectorateRow = { id: string; name: string; active: boolean; orgWide: boolean; head: string; departments: number; programmes: number; projectsActive: number; projectsDone: number; members: number; published: number };

/** Activity log entities grouped the way the command centre reads them. */
const GROUPS: { group: string; test: (entity: string, action: string) => boolean }[] = [
  { group: "Appointments", test: (e) => e === "team" },
  { group: "Projects & programmes", test: (e) => ["project", "programme", "department", "directorate"].includes(e) },
  { group: "Decisions", test: (e, a) => e === "resolution" || e === "meeting" || (e === "finance" && /approved|rejected/.test(a)) },
  { group: "Announcements", test: (e) => e === "circular" },
  { group: "Published", test: (e, a) => e === "content" && a === "published" },
  { group: "Voting", test: (e) => e === "poll" },
];

export async function getCommandCentre() {
  const [units, users, members, posts, tasks, finance, approvals, news, meetings, activity] = await Promise.all([
    db.all("units"), db.all("users"), db.all("members"), db.all("posts"), db.all("tasks"), db.all("finance"),
    db.all("approvals"), db.all("news_tips"), db.all("meetings"), db.all("activity"),
  ]);
  const active = users.filter((u) => u.active);
  const kind = (k: string) => units.filter((u) => u.kind === k);
  const directorates = kind("directorate").sort((a, b) => a.sort - b.sort);
  const departments = kind("department");
  const programmes = kind("programme");
  const projects = kind("project");
  const geo = units.filter((u) => ["district", "subdivision", "block", "gp"].includes(u.kind));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  // ---- governance: who holds each office
  const offices: Office[] = ROLES.filter((r) => r.level <= 3 || r.id === "sysadmin").map((r) => ({
    role: r.id, code: r.code, label: r.label, seats: r.seats ?? 0,
    holders: active.filter((u) => u.role === r.id).map((u) => (u.owner ? `${u.name} (Founder)` : u.name)),
  }));
  const gb = offices.filter((o) => ROLES.find((r) => r.id === o.role)?.tier === "Governing Body");

  // ---- institutional indicators
  const n = (x: { active: boolean }[]) => x.filter((u) => u.active).length;
  const indicators: Indicator[] = [
    { key: "org", label: "Organisation", value: active.length, detail: `${active.length} active dashboard accounts · ${directorates.filter((d) => d.active).length} of ${directorates.length} directorates on`, href: "/admin/team" },
    { key: "gb", label: "Governing Body", value: gb.reduce((s, o) => s + o.holders.length, 0), detail: (() => { const v = gb.filter((o) => o.seats && o.holders.length < o.seats).length; return `active office bearers · ${v ? `${v} office${v === 1 ? "" : "s"} with vacancies` : "no vacancies"}`; })(), href: "/governance" },
    { key: "directorates", label: "Directorates", value: n(directorates), detail: `operational of ${directorates.length}`, href: "/admin/structure" },
    { key: "departments", label: "Departments", value: n(departments), detail: `active · ${departments.length - n(departments)} proposed or dormant`, href: "/admin/structure" },
    { key: "geo", label: "Geographical units", value: geo.length, detail: ["district", "subdivision", "block", "gp"].map((k) => `${kind(k).length} ${k === "gp" ? "GP/ward" : k}${kind(k).length === 1 ? "" : "s"}`).join(" · "), href: "/admin/structure" },
    { key: "membership", label: "Membership", value: members.filter((m) => m.status === "active").length, detail: `approved · ${members.length} registered · ${members.filter((m) => m.status === "applicant").length} applying`, href: "/admin/members" },
    { key: "programmes", label: "Programmes", value: n(programmes), detail: `ongoing of ${programmes.length}`, href: "/admin/structure" },
    { key: "projects", label: "Projects", value: projects.filter((p) => (p.status || "active") === "active").length, detail: `active · ${projects.filter((p) => p.status === "completed").length} completed`, href: "/admin/structure" },
  ];

  // ---- attention required
  const attention: Attention[] = [];
  for (const o of offices) {
    if (o.seats && o.holders.length < o.seats && o.role !== "gb_member") attention.push({ level: "high", text: `${o.code} ${o.label} is vacant.`, href: "/admin/team" });
  }
  for (const d of directorates.filter((d) => d.active)) {
    if (!active.some((u) => u.role === "directorate_head" && u.directorate === d.id)) attention.push({ level: "high", text: `${d.name} has no Managing Director.`, href: "/admin/team" });
  }
  const count = (k: string, x: number, href: string, high = false) => { if (x) attention.push({ level: high ? "high" : "normal", text: k.replace("#", String(x)), href }); };
  count("# finance entries await approval.", finance.filter((f) => f.status === "submitted").length, "/admin/finance", true);
  count("# GB meeting agendas await approval.", meetings.filter((m) => m.agenda_status === "submitted").length, "/admin/meetings", true);
  count("# requests await approval (public / PAHAD+).", approvals.filter((a) => a.status === "pending").length, "/admin/approvals");
  count("# membership applications to review.", members.filter((m) => m.status === "applicant").length, "/admin/members?status=applicant");
  count("# content items await review.", posts.filter((p) => p.status === "pending").length, "/admin/content?status=pending");
  count("# news submissions to review.", news.filter((t) => t.status === "new").length, "/admin/news");
  count("# tasks are past their due date.", tasks.filter((t) => t.status !== "done" && t.due_date && t.due_date < today).length, "/admin/tasks", true);

  // ---- institutional activity
  const recent: ActivityItem[] = [];
  for (const a of [...activity].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    const g = GROUPS.find((g) => g.test(a.entity, a.action));
    if (!g) continue;
    recent.push({ id: a.id, group: g.group, who: a.actor_name, text: `${a.action} ${a.entity}: ${a.summary}`, at: a.created_at });
    if (recent.length >= 14) break;
  }

  // ---- directorates
  const under = (id: string, k: string) => units.filter((u) => u.kind === k && (u.parent_id === id || units.find((p) => p.id === u.parent_id)?.parent_id === id));
  const rows: DirectorateRow[] = directorates.map((d) => {
    const projs = under(d.id, "project").concat(units.filter((u) => u.kind === "project" && under(d.id, "programme").some((p) => p.id === u.parent_id)));
    const uniq = [...new Map(projs.map((p) => [p.id, p])).values()];
    return {
      id: d.id, name: d.name, active: d.active, orgWide: d.access === "full",
      head: active.filter((u) => u.role === "directorate_head" && u.directorate === d.id).map((u) => u.name).join(", "),
      departments: under(d.id, "department").length,
      programmes: under(d.id, "programme").length,
      projectsActive: uniq.filter((p) => (p.status || "active") === "active").length,
      projectsDone: uniq.filter((p) => p.status === "completed").length,
      members: members.filter((m) => m.directorate === d.id && m.status === "active").length,
      published: posts.filter((p) => p.directorate === d.id && p.status === "published").length,
    };
  });

  return { indicators, attention, recent, offices, directorates: rows };
}
