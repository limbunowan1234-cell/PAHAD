"use server";

import { updateTag } from "next/cache";
import { db, newId } from "@/lib/db";
import { guarded, log, now, str, type ActionState } from "@/lib/admin-helpers";
import {
  canManageVr, canVrSettings, DEPLOYMENT_STATUS, REQUEST_STATUS, VR_AVAILABILITY, VR_AVAILABILITY_STATUS, VR_DISTRICTS, VR_INTAKE, VR_INTERESTS, VR_SKILLS,
} from "@/lib/soch";
import { emailLater, nextRequestRef, nextVolunteerId } from "@/lib/soch-server";
import type { PublicUser, VrDeployment, VrOrganisation, VrRequest, VrVolunteer } from "@/lib/types";

/**
 * SOCH Volunteer Reserve (SOCH-VR) dashboard actions. Every one is checked here on the server: SOCH's managers
 * (President, General Secretary, CED, and SOCH's own Managing Director / Department Heads) can act; others can't.
 * Everything is recorded in the Activity Log under "soch-vr".
 */
function managed(fn: (user: PublicUser) => Promise<string>) {
  return guarded("dashboard.view", async (user) => {
    if (!canManageVr(user)) throw new Error("Only SOCH's managers can do this in the Volunteer Reserve.");
    const msg = await fn(user);
    updateTag("soch");
    return msg;
  });
}
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const picks = (fd: FormData, name: string, allowed: string[]) => [...new Set(fd.getAll(name).map(String).filter((v) => allowed.includes(v)))].join(",");

// ------------------------------------------------------------------ volunteers
/** Approve an application: the SOCH-VR ID is issued now (never before, never reused). */
export async function approveVolunteer(id: string): Promise<ActionState> {
  return managed(async (user) => {
    const v = await db.get("vr_volunteers", id);
    if (!v) throw new Error("Application not found.");
    if (v.status !== "applied") throw new Error("This application has already been decided.");
    const vr_id = v.vr_id || (await nextVolunteerId());
    await db.update("vr_volunteers", id, { status: "active", vr_id, reviewed_by: user.name, reviewed_at: now(), reject_reason: "", updated_at: now() });
    await log(user, "approved", "soch-vr", id, `Volunteer ${v.name} approved as ${vr_id}`);
    emailLater(v.email, `Welcome to the SOCH Volunteer Reserve: ${vr_id}`, [
      `Namaste ${v.name},`, "",
      "Your application to the SOCH Volunteer Reserve has been approved. Welcome!",
      `Your volunteer ID is ${vr_id}. Please keep it: SOCH uses it whenever you are mobilised for a programme.`,
      "SOCH will contact you when there is a programme that matches your skills and availability.",
    ]);
    return `${v.name} approved: ${vr_id}.`;
  });
}

export async function rejectVolunteer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const id = str(fd, "id", 60);
    const reason = str(fd, "reason", 500);
    const v = await db.get("vr_volunteers", id);
    if (!v) throw new Error("Application not found.");
    if (v.status !== "applied") throw new Error("This application has already been decided.");
    await db.update("vr_volunteers", id, { status: "rejected", reject_reason: reason, reviewed_by: user.name, reviewed_at: now(), updated_at: now() });
    await log(user, "rejected", "soch-vr", id, `Volunteer application from ${v.name} not approved`);
    emailLater(v.email, "Your SOCH volunteer application", [
      `Namaste ${v.name},`, "",
      "Thank you for applying to the SOCH Volunteer Reserve. SOCH is not able to approve your application at this time.",
      ...(reason ? ["", `Note from SOCH: ${reason}`] : []),
    ]);
    return `${v.name}'s application marked as not approved.`;
  });
}

/** Edit a volunteer's record (status, skills, availability, notes). Personal details can be corrected too. */
export async function updateVolunteer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const id = str(fd, "id", 60);
    const v = await db.get("vr_volunteers", id);
    if (!v) throw new Error("Volunteer not found.");
    const status = str(fd, "status", 20) as VrVolunteer["status"];
    if (v.status !== "applied" && v.status !== "rejected" && !["active", "inactive", "suspended"].includes(status)) throw new Error("Choose a status.");
    const district = str(fd, "district", 60);
    const until = str(fd, "available_until", 10);
    const patch: Partial<VrVolunteer> = {
      ...(v.status === "applied" || v.status === "rejected" ? {} : { status }),
      phone: str(fd, "phone", 30) || v.phone,
      district: (VR_DISTRICTS as readonly string[]).includes(district) ? district : v.district,
      locality: str(fd, "locality", 120),
      occupation: str(fd, "occupation", 120),
      qualifications: str(fd, "qualifications", 300),
      skills: picks(fd, "skills", Object.keys(VR_SKILLS)),
      interests: picks(fd, "interests", Object.keys(VR_INTERESTS)) || v.interests,
      availability: picks(fd, "availability", Object.keys(VR_AVAILABILITY)) || v.availability,
      availability_status: Object.hasOwn(VR_AVAILABILITY_STATUS, str(fd, "availability_status", 20)) ? str(fd, "availability_status", 20) : v.availability_status,
      available_until: DATE.test(until) ? until : "",
      emergency_name: str(fd, "emergency_name", 120),
      emergency_phone: str(fd, "emergency_phone", 30),
      internal_notes: str(fd, "internal_notes", 2000),
      updated_at: now(),
    };
    await db.update("vr_volunteers", id, patch);
    await log(user, "updated", "soch-vr", id, `Volunteer record ${v.vr_id || v.name} updated`, {
      before: { status: v.status, availability_status: v.availability_status, skills: v.skills },
      after: { status: patch.status ?? v.status, availability_status: patch.availability_status, skills: patch.skills },
    });
    return "Saved.";
  });
}

/** Quick availability change (Availability Management). */
export async function setVolunteerAvailability(id: string, status: string): Promise<ActionState> {
  return managed(async (user) => {
    const v = await db.get("vr_volunteers", id);
    if (!v) throw new Error("Volunteer not found.");
    if (!Object.hasOwn(VR_AVAILABILITY_STATUS, status)) throw new Error("Unknown availability.");
    await db.update("vr_volunteers", id, { availability_status: status, updated_at: now() });
    await log(user, "availability", "soch-vr", id, `${v.vr_id || v.name}: ${VR_AVAILABILITY_STATUS[status]}`);
    return `${v.name}: ${VR_AVAILABILITY_STATUS[status]}.`;
  });
}

// ------------------------------------------------------------------ organisations
export async function decideOrganisation(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const id = str(fd, "id", 60);
    const decision = str(fd, "decision", 20) as VrOrganisation["status"];
    const note = str(fd, "note", 500);
    const o = await db.get("vr_organisations", id);
    if (!o) throw new Error("Organisation not found.");
    if (!["approved", "rejected", "suspended", "pending"].includes(decision)) throw new Error("Choose a decision.");
    await db.update("vr_organisations", id, { status: decision, decision_note: note, reviewed_by: user.name, reviewed_at: now(), ...(decision !== "approved" ? { public_listing: false } : {}) });
    await log(user, decision, "soch-vr", id, `Organisation ${o.name}: ${decision}`);
    if (decision === "approved" || decision === "rejected") {
      emailLater(o.email, `SOCH: ${o.name}'s registration`, [
        `Namaste ${o.contact_person},`, "",
        decision === "approved"
          ? `${o.name} is now registered with the SOCH Volunteer Reserve. You can request volunteers for your programmes on the SOCH page; SOCH reviews every request and deploys the volunteers.`
          : `SOCH is not able to approve ${o.name}'s registration at this time.`,
        ...(note ? ["", `Note from SOCH: ${note}`] : []),
      ]);
    }
    return `${o.name}: ${decision}.`;
  });
}

export async function setOrganisationListing(id: string, on: boolean): Promise<ActionState> {
  return managed(async (user) => {
    const o = await db.get("vr_organisations", id);
    if (!o) throw new Error("Organisation not found.");
    if (on && o.status !== "approved") throw new Error("Only approved organisations can be shown as partners.");
    await db.update("vr_organisations", id, { public_listing: on });
    await log(user, on ? "listed" : "unlisted", "soch-vr", id, `Partner listing ${on ? "on" : "off"}: ${o.name}`);
    return on ? `${o.name} is now shown as a partner on the SOCH page.` : `${o.name} is no longer shown on the SOCH page.`;
  });
}

// ------------------------------------------------------------------ requests (internal mobilisation and external assistance)
/** Internal mobilisation: a PAHAD programme needs volunteers. Created by SOCH, so it starts approved. */
export async function createInternalRequest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const title = str(fd, "title", 160);
    const start_date = str(fd, "start_date", 10);
    const end_date = str(fd, "end_date", 10);
    const needed = Math.round(Number(str(fd, "volunteers_needed", 5)));
    const district = str(fd, "district", 60);
    if (title.length < 4) throw new Error("Give the programme a name.");
    if (!DATE.test(start_date)) throw new Error("Choose a start date.");
    if (end_date && (!DATE.test(end_date) || end_date < start_date)) throw new Error("The end date must be on or after the start date.");
    if (!Number.isFinite(needed) || needed < 1 || needed > 1000) throw new Error("How many volunteers are needed (1–1000)?");
    if (!(VR_DISTRICTS as readonly string[]).includes(district)) throw new Error("Choose a district or region.");
    const ref = await nextRequestRef();
    const row: VrRequest = {
      id: newId(), ref, source: "internal", org_id: "", org_name: str(fd, "programme", 160) || "PAHAD", contact_name: user.name, email: user.email, phone: "",
      title, description: str(fd, "description", 3000), district, location: str(fd, "location", 160), start_date, end_date, volunteers_needed: needed,
      skills_needed: picks(fd, "skills", Object.keys(VR_SKILLS)), status: "approved", decision_note: "", decided_by: user.name, decided_at: now(),
      token_hash: "", created_by: user.id, created_at: now(), updated_at: now(),
    };
    await db.insert("vr_requests", row);
    await log(user, "created", "soch-vr", row.id, `Mobilisation ${ref}: ${title} (${needed} volunteers)`);
    return `${ref} created. Choose volunteers for it under Deployments.`;
  });
}

/** Review an external request (or change the stage of any request). The requester is emailed when it's decided. */
export async function decideRequest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const id = str(fd, "id", 60);
    const status = str(fd, "status", 20) as VrRequest["status"];
    const note = str(fd, "note", 1000);
    const r = await db.get("vr_requests", id);
    if (!r) throw new Error("Request not found.");
    if (!Object.hasOwn(REQUEST_STATUS, status)) throw new Error("Choose a status.");
    if (status === "rejected" && !note) throw new Error("Please give a short reason; the organisation will see it.");
    await db.update("vr_requests", id, { status, decision_note: note || r.decision_note, decided_by: user.name, decided_at: now(), updated_at: now() });
    await log(user, status, "soch-vr", id, `Request ${r.ref}: ${REQUEST_STATUS[status]}`);
    if (r.source === "external" && (status === "approved" || status === "rejected") && r.status !== status) {
      emailLater(r.email, `SOCH volunteer request ${r.ref}: ${REQUEST_STATUS[status]}`, [
        `Namaste ${r.contact_name},`, "",
        status === "approved"
          ? `SOCH has approved your request for volunteers for “${r.title}”. SOCH will now choose and brief the volunteers and contact you about the arrangements.`
          : `SOCH is not able to support your request for “${r.title}”.`,
        ...(note ? ["", `Note from SOCH: ${note}`] : []),
      ]);
    }
    return `${r.ref}: ${REQUEST_STATUS[status]}.`;
  });
}

// ------------------------------------------------------------------ deployments
/**
 * Place volunteers on an approved request. Only active volunteers can be placed. For an organisation's request,
 * only volunteers who agreed their details may be shared with partner organisations.
 */
export async function deployVolunteers(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const requestId = str(fd, "request_id", 60);
    const r = await db.get("vr_requests", requestId);
    if (!r) throw new Error("Request not found.");
    if (r.status !== "approved" && r.status !== "fulfilled") throw new Error("Approve the request before placing volunteers.");
    const ids = [...new Set(fd.getAll("volunteer").map(String))].slice(0, 500);
    if (!ids.length) throw new Error("Tick at least one volunteer.");
    const existing = new Set((await db.findBy("vr_deployments", "request_id", r.id)).filter((d) => d.status !== "cancelled").map((d) => d.volunteer_id));
    const role = str(fd, "role", 120);
    let added = 0, skipped = 0;
    for (const id of ids) {
      const v = await db.get("vr_volunteers", id);
      if (!v || v.status !== "active" || existing.has(id) || (r.source === "external" && !v.consent_share)) { skipped++; continue; }
      await db.insert("vr_deployments", { id: newId(), request_id: r.id, volunteer_id: id, role, status: "invited", hours: 0, feedback: "", assigned_by: user.name, created_at: now(), updated_at: now() });
      added++;
    }
    await log(user, "deployed", "soch-vr", r.id, `${added} volunteer(s) placed on ${r.ref}`);
    return `${added} volunteer${added === 1 ? "" : "s"} placed on ${r.ref}.${skipped ? ` ${skipped} skipped (already placed, not active, or no consent to share details).` : ""}`;
  });
}

export async function updateDeployment(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return managed(async (user) => {
    const id = str(fd, "id", 60);
    const d = await db.get("vr_deployments", id);
    if (!d) throw new Error("Deployment not found.");
    const status = str(fd, "status", 20) as VrDeployment["status"];
    if (!Object.hasOwn(DEPLOYMENT_STATUS, status)) throw new Error("Choose a status.");
    const hours = Math.max(0, Math.min(1000, Math.round(Number(str(fd, "hours", 5)) || 0)));
    await db.update("vr_deployments", id, { status, hours, feedback: str(fd, "feedback", 1000), updated_at: now() });
    await log(user, "updated", "soch-vr", id, `Deployment: ${DEPLOYMENT_STATUS[status]}${hours ? `, ${hours} h` : ""}`);
    return "Saved.";
  });
}

// ------------------------------------------------------------------ settings
export async function setVolunteerIntake(open: boolean): Promise<ActionState> {
  return guarded("dashboard.view", async (user) => {
    if (!canVrSettings(user)) throw new Error("Only the President or SOCH's Managing Director can change this.");
    const value = open ? "on" : "off";
    if (await db.get("settings", VR_INTAKE)) await db.update("settings", VR_INTAKE, { value, updated_by: user.name });
    else await db.insert("settings", { id: VR_INTAKE, value, updated_by: user.name, created_at: now() });
    await log(user, open ? "opened" : "paused", "soch-vr", VR_INTAKE, `Volunteer applications ${open ? "opened" : "paused"}`);
    updateTag("soch");
    return open ? "Volunteer applications are open." : "Volunteer applications are paused.";
  });
}

