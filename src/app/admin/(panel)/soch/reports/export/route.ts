import type { NextRequest } from "next/server";
import { log } from "@/lib/admin-helpers";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { canSeeVrContacts, canViewVr, labels, VR_AVAILABILITY, VR_INTERESTS, VR_SKILLS } from "@/lib/soch";

function csvCell(v: unknown) {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
}
const toCsv = (head: string[], rows: unknown[][]) => [head.join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");

/** SOCH-VR spreadsheets. Contact details go only to those allowed to see them; every download is logged. */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !canViewVr(user)) return new Response("Forbidden", { status: 403 });
  const type = req.nextUrl.searchParams.get("type");
  const contacts = canSeeVrContacts(user);
  let csv: string;

  if (type === "volunteers") {
    const vols = (await db.all("vr_volunteers")).filter((v) => v.status !== "applied" && v.status !== "rejected").sort((a, b) => a.vr_id.localeCompare(b.vr_id));
    const head = ["vr_id", "name", "status", "district", "locality", "age_group", "occupation", "skills", "interests", "usually_free", "availability", "languages", "consent_share", ...(contacts ? ["email", "phone", "emergency_name", "emergency_phone"] : []), "approved_at"];
    csv = toCsv(head, vols.map((v) => [
      v.vr_id, v.name, v.status, v.district, v.locality, v.age_group, v.occupation, labels(v.skills, VR_SKILLS).join("; "), labels(v.interests, VR_INTERESTS).join("; "),
      labels(v.availability, VR_AVAILABILITY).join("; "), v.availability_status, v.languages.split(",").join("; "), v.consent_share ? "yes" : "no",
      ...(contacts ? [v.email, v.phone, v.emergency_name, v.emergency_phone] : []), v.reviewed_at.slice(0, 10),
    ]));
  } else if (type === "requests") {
    const reqs = (await db.all("vr_requests")).sort((a, b) => a.ref.localeCompare(b.ref));
    const deps = await db.all("vr_deployments");
    csv = toCsv(["ref", "source", "organisation", "title", "district", "location", "start_date", "end_date", "volunteers_needed", "volunteers_placed", "hours", "status", "skills", "decided_by", "created_at"],
      reqs.map((r) => {
        const mine = deps.filter((d) => d.request_id === r.id && !["declined", "cancelled", "no_show"].includes(d.status));
        return [r.ref, r.source, r.org_name, r.title, r.district, r.location, r.start_date, r.end_date, r.volunteers_needed, mine.length, mine.reduce((s, d) => s + (d.hours || 0), 0), r.status, labels(r.skills_needed, VR_SKILLS).join("; "), r.decided_by, r.created_at.slice(0, 10)];
      }));
  } else if (type === "deployments") {
    const [deps, reqs, vols] = await Promise.all([db.all("vr_deployments"), db.all("vr_requests"), db.all("vr_volunteers")]);
    const r = new Map(reqs.map((x) => [x.id, x]));
    const v = new Map(vols.map((x) => [x.id, x]));
    csv = toCsv(["request_ref", "programme", "start_date", "vr_id", "volunteer", "role", "status", "hours", "assigned_by", "created_at"],
      deps.map((d) => [r.get(d.request_id)?.ref, r.get(d.request_id)?.title, r.get(d.request_id)?.start_date, v.get(d.volunteer_id)?.vr_id, v.get(d.volunteer_id)?.name, d.role, d.status, d.hours, d.assigned_by, d.created_at.slice(0, 10)]));
  } else {
    return new Response("Unknown report", { status: 400 });
  }

  await log(user, "exported", "soch-vr", type, `Downloaded SOCH-VR ${type} (CSV)${type === "volunteers" && contacts ? " with contact details" : ""}`);
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="soch-vr-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
