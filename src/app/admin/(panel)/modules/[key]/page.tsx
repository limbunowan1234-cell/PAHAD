import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { resetModule, saveModule } from "../../../module-actions";
import { ActionButton, AdminForm } from "@/components/admin/client";
import { Card, Notice, PageHeader } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { hasLimit, isModuleKey, MODULES, moduleSetting, parseModule, sectionHelp, type ModuleKey } from "@/lib/modules";
import { canEditModules } from "@/lib/permissions";

export async function generateMetadata({ params }: PageProps<"/admin/modules/[key]">) {
  const { key } = await params;
  return { title: isModuleKey(key) ? MODULES[key].label : "Module" };
}

/** What feeds each module, with links to where it is managed. */
async function sources(key: ModuleKey) {
  const posts = (await db.all("posts")).filter((p) => p.status === "published");
  const count = (type: string) => posts.filter((p) => p.type === type).length;
  if (key === "frame") {
    const [videos, media] = await Promise.all([db.all("videos"), db.all("media")]);
    return [
      { label: "News posts", value: count("news"), href: "/admin/content?type=news", action: "Manage news" },
      { label: "Films & videos switched on", value: videos.filter((v) => v.status === "approved" && v.visible).length, href: "/admin/videos", action: "Manage videos" },
      { label: "Photos", value: media.length, href: "/admin/gallery", action: "Manage gallery" },
    ];
  }
  if (key === "tatwa") {
    return [
      { label: "Articles & poems", value: count("writing"), href: "/admin/content?type=writing", action: "Manage writing" },
      { label: "Research & resources", value: count("resource"), href: "/admin/content?type=resource", action: "Manage resources" },
    ];
  }
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return [
    { label: "Upcoming events", value: posts.filter((p) => p.type === "event" && (p.event_date || "") >= today).length, href: "/admin/content?type=event", action: "Manage events" },
  ];
}

export default async function ModuleAdmin({ params }: PageProps<"/admin/modules/[key]">) {
  const { key } = await params;
  if (!isModuleKey(key)) notFound();
  const user = await requireUser();
  const sys = user.role === "sysadmin";
  if (!canEditModules(user) && !sys) redirect("/admin");
  const manage = canEditModules(user);
  const m = MODULES[key];
  const [row, feeds] = await Promise.all([db.get("settings", moduleSetting(key)), sources(key)]);
  const config = parseModule(key, row?.value);

  return (
    <>
      <PageHeader
        title={m.label}
        description={m.about}
        actions={<Link href={m.path} target="_blank" className="btn btn-outline text-teal">View page</Link>}
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {feeds.map((f) => (
          <div key={f.label} className="rounded-2xl border border-line bg-white p-5">
            <p className="text-3xl font-semibold text-teal">{f.value}</p>
            <p className="text-sm text-muted">{f.label}</p>
            <Link href={f.href} className="mt-3 inline-block text-sm font-semibold text-teal underline">{f.action}</Link>
          </div>
        ))}
      </div>

      <Notice>
        {key === "frame" ? "Each video's category, maker, credit, length, poster and hero feature are set in Videos. " : key === "tatwa" ? "Books are the Article, Poem and Research / Resource posts in Content; a post's cover photo becomes its book cover. " : "PAHAD events are added in Content → Event; their cover photo shows on the card. "}
        Feature any post or video on this page: <Link href="/admin/featured" className="font-semibold underline">Featured</Link> and <Link href="/admin/videos" className="font-semibold underline">Videos</Link> (tick &ldquo;{m.label}&rdquo; under pages).
      </Notice>

      <Card title="Sections">
        <p className="mb-5 text-sm text-muted">Sections appear on the page in the order of their numbers. Untick &ldquo;Show&rdquo; to hide a section.</p>
        <AdminForm action={saveModule}>
          <input type="hidden" name="module" value={key} />
          <ol className="space-y-3">
            {config.sections.map((s, i) => (
              <li key={s.key} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-[70px_1fr_1.6fr_90px_70px] sm:items-end">
                <label className="block"><span className="label">Order</span>
                  <input name={`${s.key}:order`} type="number" min={1} max={20} defaultValue={i + 1} className="field" disabled={!manage} /></label>
                <label className="block"><span className="label">Small heading</span>
                  <input name={`${s.key}:eyebrow`} maxLength={60} defaultValue={s.eyebrow} className="field" disabled={!manage} /></label>
                <label className="block"><span className="label">Title</span>
                  <input name={`${s.key}:title`} maxLength={200} defaultValue={s.title} className="field" disabled={!manage} /></label>
                {hasLimit(key, s.key) ? (
                  <label className="block"><span className="label">How many</span>
                    <input name={`${s.key}:limit`} type="number" min={0} max={200} defaultValue={s.limit} className="field" disabled={!manage} /></label>
                ) : <span className="hidden sm:block" />}
                <label className="flex items-center gap-2 pb-3 text-sm font-semibold">
                  <input type="checkbox" name={`${s.key}:show`} defaultChecked={!s.hidden} disabled={!manage} /> Show
                </label>
                <p className="text-xs text-muted sm:col-span-5">{sectionHelp(key, s.key)}</p>
              </li>
            ))}
          </ol>
        </AdminForm>
        {manage && (
          <div className="mt-4">
            <ActionButton confirm={`Put ${m.label} back to the built-in layout?`} action={resetModule.bind(null, key)}>Reset to built-in layout</ActionButton>
          </div>
        )}
      </Card>
    </>
  );
}
