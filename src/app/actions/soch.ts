"use server";

import { site } from "@/lib/site";
import { db, newId } from "@/lib/db";
import { REQUEST_STATUS, SOCH, VR_AGE_GROUPS, VR_AVAILABILITY, VR_DISTRICTS, VR_INTAKE, VR_INTERESTS, VR_LANGUAGES, VR_ORG_CATEGORIES, VR_SKILLS } from "@/lib/soch";
import { emailLater, hashCode, newTrackingCode, nextRequestRef, notifySochManagers } from "@/lib/soch-server";
import type { VrRequest, VrVolunteer } from "@/lib/types";

export type SochFormState = { ok: boolean; message: string; errors?: Record<string, string>; ref?: string; code?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const field = (fd: FormData, name: string, max = 200) => String(fd.get(name) ?? "").trim().slice(0, max);
/** Checkbox groups: keep only known keys. */
const picks = (fd: FormData, name: string, allowed: readonly string[]) => [...new Set(fd.getAll(name).map(String).filter((v) => allowed.includes(v)))].join(",");
const now = () => new Date().toISOString();

// Light per-instance throttle on top of the checks below.
const hits = new Map<string, number[]>();
function tooMany(key: string, max: number, windowMs: number) {
  const t = Date.now();
  const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
  recent.push(t);
  hits.set(key, recent);
  return recent.length > max;
}

/** Register as a volunteer. Applications wait for SOCH; the SOCH-VR ID is given only on approval. */
export async function registerVolunteer(_prev: SochFormState, fd: FormData): Promise<SochFormState> {
  if (field(fd, "website")) return { ok: true, message: "Thank you." }; // honeypot
  if ((await db.get("settings", VR_INTAKE))?.value === "off") return { ok: false, message: "The Volunteer Reserve isn't taking new applications right now. Please check back soon." };
  const name = field(fd, "name", 120);
  const email = field(fd, "email", 160).toLowerCase();
  const phone = field(fd, "phone", 30);
  const district = field(fd, "district", 60);
  const skills = picks(fd, "skills", Object.keys(VR_SKILLS));
  const interests = picks(fd, "interests", Object.keys(VR_INTERESTS));
  const availability = picks(fd, "availability", Object.keys(VR_AVAILABILITY));
  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "Please enter your full name.";
  if (!EMAIL.test(email)) errors.email = "Please enter a valid email address.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Please enter a mobile number we can reach you on.";
  if (!(VR_DISTRICTS as readonly string[]).includes(district)) errors.district = "Choose your district or region.";
  if (!interests) errors.interests = "Choose at least one area you'd like to help with.";
  if (!availability) errors.availability = "Tell us when you're usually free.";
  if (fd.get("adult") !== "on") errors.adult = "Volunteers must be 18 or older.";
  if (fd.get("terms") !== "on") errors.terms = "Please agree to the volunteer terms and privacy notice.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };
  if (tooMany(`vr:${email}`, 3, 3_600_000)) return { ok: false, message: "Too many attempts. Please try again later." };

  const existing = (await db.findBy("vr_volunteers", "email", email)).find((v) => v.status !== "rejected");
  if (existing) {
    return { ok: false, message: existing.status === "applied" ? "We already have your application and SOCH is reviewing it. We'll email you when it's done." : `You're already in the Volunteer Reserve${existing.vr_id ? ` (${existing.vr_id})` : ""}. Contact SOCH to update your details.` };
  }
  const consent = fd.get("consent_share") === "on";
  const row: VrVolunteer = {
    id: newId(), vr_id: "", status: "applied", name, email, phone, district,
    locality: field(fd, "locality", 120),
    age_group: (VR_AGE_GROUPS as readonly string[]).includes(field(fd, "age_group", 10)) ? field(fd, "age_group", 10) : "",
    gender: field(fd, "gender", 30),
    occupation: field(fd, "occupation", 120),
    qualifications: field(fd, "qualifications", 300),
    skills, interests, availability,
    languages: picks(fd, "languages", VR_LANGUAGES),
    availability_status: "available", available_until: "",
    emergency_name: field(fd, "emergency_name", 120), emergency_phone: field(fd, "emergency_phone", 30),
    member_no: field(fd, "member_no", 40),
    consent_share: consent, consent_at: consent ? now() : "",
    motivation: field(fd, "motivation", 1000),
    internal_notes: "", reviewed_by: "", reviewed_at: "", reject_reason: "", created_at: now(), updated_at: now(),
  };
  await db.insert("vr_volunteers", row);
  await notifySochManagers(`New volunteer application: ${name} (${district}).`, "/admin/soch/applications");
  emailLater(email, "We've received your SOCH volunteer application", [
    `Namaste ${name},`, "",
    "Thank you for applying to join the SOCH Volunteer Reserve, run by PAHAD's Directorate of Volunteerism & Community Development.",
    "SOCH will review your application. When it is approved you'll receive your SOCH-VR volunteer ID by email.",
    "", "Joining the Volunteer Reserve does not make you a PAHAD member, and PAHAD membership does not make you a volunteer: they are separate.",
  ]);
  return { ok: true, message: `Thank you, ${name}! Your application has reached SOCH. We'll email you once it's reviewed; approved volunteers receive a SOCH-VR ID.` };
}

/** Register an organisation with SOCH (empanelment). Organisations never get access to volunteer records. */
export async function registerOrganisation(_prev: SochFormState, fd: FormData): Promise<SochFormState> {
  if (field(fd, "website_url_hp")) return { ok: true, message: "Thank you." }; // honeypot
  const name = field(fd, "name", 160);
  const contact_person = field(fd, "contact_person", 120);
  const email = field(fd, "email", 160).toLowerCase();
  const category = field(fd, "category", 60);
  const district = field(fd, "district", 60);
  const errors: Record<string, string> = {};
  if (name.length < 3) errors.name = "Please enter the organisation's name.";
  if (contact_person.length < 2) errors.contact_person = "Please name a contact person.";
  if (!EMAIL.test(email)) errors.email = "Please enter a valid email address.";
  if (!(VR_ORG_CATEGORIES as readonly string[]).includes(category)) errors.category = "Choose a category.";
  if (!(VR_DISTRICTS as readonly string[]).includes(district)) errors.district = "Choose a district or region.";
  if (fd.get("terms") !== "on") errors.terms = "Please confirm the details are correct and you may act for this organisation.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };
  if (tooMany(`vro:${email}`, 3, 3_600_000)) return { ok: false, message: "Too many attempts. Please try again later." };
  if ((await db.findBy("vr_organisations", "email", email)).some((o) => o.status === "pending" || o.status === "approved")) {
    return { ok: false, message: "This organisation is already registered with SOCH (or waiting for review)." };
  }
  await db.insert("vr_organisations", {
    id: newId(), name, category, contact_person, email, district,
    phone: field(fd, "phone", 30), address: field(fd, "address", 240), website: field(fd, "website", 200),
    registration_no: field(fd, "registration_no", 60), focus: field(fd, "focus", 500),
    status: "pending", public_listing: false, decision_note: "", reviewed_by: "", reviewed_at: "", created_at: now(),
  });
  await notifySochManagers(`New organisation registration: ${name}.`, "/admin/soch/organisations");
  emailLater(email, "SOCH has received your organisation's registration", [
    `Namaste ${contact_person},`, "",
    `Thank you for registering ${name} with the SOCH Volunteer Reserve. SOCH will review it and email you the decision.`,
    "You can already request volunteers for a programme on the SOCH page. Every request is reviewed by SOCH.",
  ]);
  return { ok: true, message: `Thank you! ${name}'s registration has reached SOCH. We'll email ${email} once it's reviewed.` };
}

/** An organisation asks SOCH for volunteers. SOCH reviews it, chooses and deploys volunteers itself. */
export async function requestVolunteers(_prev: SochFormState, fd: FormData): Promise<SochFormState> {
  if (field(fd, "website_url_hp")) return { ok: true, message: "Thank you." }; // honeypot
  const org_name = field(fd, "org_name", 160);
  const contact_name = field(fd, "contact_name", 120);
  const email = field(fd, "email", 160).toLowerCase();
  const title = field(fd, "title", 160);
  const description = field(fd, "description", 3000);
  const district = field(fd, "district", 60);
  const start_date = field(fd, "start_date", 10);
  const end_date = field(fd, "end_date", 10);
  const needed = Math.round(Number(field(fd, "volunteers_needed", 5)));
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const errors: Record<string, string> = {};
  if (org_name.length < 3) errors.org_name = "Please enter your organisation's name.";
  if (contact_name.length < 2) errors.contact_name = "Please enter a contact person.";
  if (!EMAIL.test(email)) errors.email = "Please enter a valid email address so SOCH can reply.";
  if (title.length < 4) errors.title = "What is the programme or activity called?";
  if (description.length < 30) errors.description = "Describe the programme and what volunteers would do (at least 30 characters).";
  if (!(VR_DISTRICTS as readonly string[]).includes(district)) errors.district = "Choose where it takes place.";
  if (!DATE.test(start_date) || start_date < today) errors.start_date = "Choose a start date from today onwards.";
  if (end_date && (!DATE.test(end_date) || end_date < start_date)) errors.end_date = "The end date must be on or after the start date.";
  if (!Number.isFinite(needed) || needed < 1 || needed > 500) errors.volunteers_needed = "How many volunteers do you need (1–500)?";
  if (fd.get("terms") !== "on") errors.terms = "Please confirm you understand SOCH chooses and deploys the volunteers.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };
  if (tooMany(`vrr:${email}`, 5, 3_600_000)) return { ok: false, message: "Too many requests. Please try again later." };

  const org = (await db.findBy("vr_organisations", "email", email)).find((o) => o.status === "approved");
  const ref = await nextRequestRef();
  const code = newTrackingCode();
  const row: VrRequest = {
    id: newId(), ref, source: "external", org_id: org?.id ?? "", org_name: org?.name ?? org_name, contact_name, email, phone: field(fd, "phone", 30),
    title, description, district, location: field(fd, "location", 160), start_date, end_date, volunteers_needed: needed,
    skills_needed: picks(fd, "skills", Object.keys(VR_SKILLS)), status: "submitted", decision_note: "", decided_by: "", decided_at: "",
    token_hash: hashCode(code), created_by: "", created_at: now(), updated_at: now(),
  };
  await db.insert("vr_requests", row);
  await notifySochManagers(`Volunteer request ${ref} from ${row.org_name}: ${title} (${needed} needed).`, "/admin/soch/requests");
  emailLater(email, `SOCH volunteer request ${ref} received`, [
    `Namaste ${contact_name},`, "",
    `SOCH has received your request for ${needed} volunteer${needed === 1 ? "" : "s"} for “${title}”.`,
    `Reference: ${ref}`, `Tracking code: ${code}`, "",
    `Check its status any time at ${site.url}${SOCH.path}/status using the reference and tracking code.`,
    "SOCH reviews every request and chooses the volunteers itself. We'll email you when it's decided.",
  ]);
  return { ok: true, message: "Your request has reached SOCH.", ref, code };
}

/** Public status check for an external request: reference + tracking code. Shows no volunteer details. */
export async function checkRequestStatus(_prev: SochFormState, fd: FormData): Promise<SochFormState> {
  const ref = field(fd, "ref", 30).toUpperCase();
  const code = field(fd, "code", 20);
  if (tooMany(`vrs:${ref}`, 10, 600_000)) return { ok: false, message: "Too many tries. Please wait a few minutes." };
  const row = (await db.findBy("vr_requests", "ref", ref))[0];
  if (!row || row.source !== "external" || !code || row.token_hash !== hashCode(code)) return { ok: false, message: "We couldn't find a request with that reference and tracking code." };
  const deployed = (await db.findBy("vr_deployments", "request_id", row.id)).filter((d) => ["confirmed", "deployed", "completed"].includes(d.status)).length;
  const lines = [
    `${row.title} (${row.volunteers_needed} requested)`,
    `Status: ${REQUEST_STATUS[row.status]}`,
    ...(row.decision_note ? [`Note from SOCH: ${row.decision_note}`] : []),
    ...(row.status === "approved" || row.status === "fulfilled" ? [`Volunteers confirmed so far: ${deployed}`] : []),
  ];
  return { ok: true, message: lines.join("\n"), ref };
}
