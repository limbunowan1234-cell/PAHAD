import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { db, newId } from "./db";
import { sendEmail } from "./google";
import { site } from "./site";
import { canManageVr, formatRequestRef, formatVrId, VR_COUNTER, vrRequestCounter } from "./soch";

export const hashCode = (code: string) => createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
/** An 8-character tracking code without look-alike letters. */
export const newTrackingCode = () => Array.from(randomBytes(8), (b) => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b % 31]).join("");

/** Next number of a permanent counter kept in settings. Numbers only ever go up, so IDs are never reused. */
async function nextNumber(key: string): Promise<number> {
  const row = await db.get("settings", key);
  const n = (Number(row?.value) || 0) + 1;
  if (row) await db.update("settings", key, { value: String(n), updated_by: "system" });
  else await db.insert("settings", { id: key, value: String(n), updated_by: "system", created_at: new Date().toISOString() });
  return n;
}

/** The next SOCH-VR ID. Skips any number already in use, so a duplicate can never be issued. */
export async function nextVolunteerId(): Promise<string> {
  const taken = new Set((await db.all("vr_volunteers")).map((v) => v.vr_id).filter(Boolean));
  for (;;) {
    const id = formatVrId(await nextNumber(VR_COUNTER));
    if (!taken.has(id)) return id;
  }
}

export async function nextRequestRef(): Promise<string> {
  const year = Number(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4));
  const taken = new Set((await db.all("vr_requests")).map((r) => r.ref));
  for (;;) {
    const ref = formatRequestRef(year, await nextNumber(vrRequestCounter(year)));
    if (!taken.has(ref)) return ref;
  }
}

/** Tell the people who run the Volunteer Reserve (in-dashboard notification). */
export async function notifySochManagers(message: string, link: string) {
  const users = (await db.all("users")).filter((u) => u.active && canManageVr(u));
  for (const u of users) await db.insert("notifications", { id: newId(), user_id: u.id, message, link, read: false, created_at: new Date().toISOString() });
}

/** Email after the response is sent (Google bridge); never blocks or fails the action. */
export function emailLater(to: string, subject: string, lines: string[]) {
  if (!to) return;
  after(() => sendEmail(to, subject, [...lines, "", "SOCH Volunteer Reserve", `PAHAD · ${site.url}/soch`].join("\n")).then(() => undefined).catch(() => undefined));
}
