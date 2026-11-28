import Image from "next/image";
import { redirect } from "next/navigation";
import { deleteBirthday, saveBirthday } from "../../actions";
import { ActionButton, AdminForm, Disclosure } from "@/components/admin/client";
import { Badge, Field, Notice, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { birthdayLabel, MONTHS } from "@/lib/birthdays";
import { db } from "@/lib/db";
import { can, canView } from "@/lib/permissions";
import type { Birthday } from "@/lib/types";

export const metadata = { title: "Birthdays" };

function BirthdayFields({ b }: { b?: Birthday }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <input type="hidden" name="photo" value={b?.photo ?? ""} />
      <Field label="Name *"><input name="name" required defaultValue={b?.name} className="field" /></Field>
      <Field label="Role or place (optional)"><input name="role" defaultValue={b?.role} className="field" placeholder="e.g. Treasurer, Governing Body" /></Field>
      <Field label="Day *">
        <select name="day" required defaultValue={b?.day ?? ""} className="field">
          <option value="" disabled>Day</option>
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </Field>
      <Field label="Month *">
        <select name="month" required defaultValue={b?.month ?? ""} className="field">
          <option value="" disabled>Month</option>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </Field>
      <Field label="A short line with the wish (optional)" className="sm:col-span-2"><input name="note" maxLength={200} defaultValue={b?.note} className="field" placeholder="e.g. Thank you for leading our clean-up drives!" /></Field>
      <Field label="Photo" hint="JPG, PNG or WebP up to 4 MB. Only with the person's permission."><input type="file" name="photo_file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" /></Field>
      <Field label="…or photo from Google Drive"><input name="photo_link" type="url" className="field" placeholder="https://drive.google.com/file/d/…/view" /></Field>
      <Field label="Show on the website">
        <select name="active" defaultValue={b && !b.active ? "off" : "on"} className="field">
          <option value="on">Yes</option>
          <option value="off">No, keep it hidden</option>
        </select>
      </Field>
    </div>
  );
}

export default async function BirthdaysAdmin() {
  const user = await requireUser();
  if (!canView(user.role, "people.manage")) redirect("/admin");
  const manage = can(user.role, "people.manage");
  const list = (await db.all("birthdays")).sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Birthdays" description="Members' birthdays for the Birthdays page and the home page. Only the day and month are kept, never the year of birth." />
      <Notice>Add someone only with their permission. Their name, role, photo and birthday (day and month) are shown publicly around the date.</Notice>
      {manage && (
        <div className="mb-8">
          <Disclosure summary="Add a birthday" defaultOpen={list.length === 0}>
            <AdminForm action={saveBirthday} submitLabel="Add birthday" resetOnSuccess>
              <BirthdayFields />
            </AdminForm>
          </Disclosure>
        </div>
      )}
      {list.length === 0 ? (
        <p className="text-sm text-muted">No birthdays yet.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((b) => (
            <li key={b.id} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-4">
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sand font-semibold text-teal">
                  {b.photo ? <Image src={b.photo} alt="" fill sizes="48px" className="object-cover" /> : b.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="flex-1">
                  <p className="font-semibold text-ink">{b.name} {!b.active && <Badge>Hidden</Badge>}</p>
                  <p className="text-sm text-muted">🎂 {birthdayLabel(b)}{b.role ? ` · ${b.role}` : ""}</p>
                </div>
                {manage && <ActionButton variant="danger" confirm={`Remove ${b.name}'s birthday?`} action={deleteBirthday.bind(null, b.id)}>Remove</ActionButton>}
              </div>
              {manage && (
                <div className="mt-3">
                  <Disclosure summary="Edit">
                    <AdminForm action={saveBirthday}>
                      <BirthdayFields b={b} />
                    </AdminForm>
                  </Disclosure>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
