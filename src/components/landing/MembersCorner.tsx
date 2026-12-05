import Link from "next/link";
import { Bell, CalendarDays, CheckSquare, LockKeyhole, Megaphone } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { canSeeCircular } from "@/lib/circulars";
import { getMembersOnlyPosts } from "@/lib/data";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";
import { loadStructure } from "@/lib/structure";
import { POST_TYPE_PATH } from "@/lib/utils";
import s from "./members-corner.module.css";

const day = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/**
 * Home page "Members' corner": only for a signed-in account, read on the server per request (visitors get nothing).
 * Their circulars and notices, meetings they are part of, open tasks, unread notifications and members-only posts.
 */
export async function MembersCorner() {
  const user = await getCurrentUser();
  if (!user) return null;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [st, members, circulars, tasks, notes, meetings, posts] = await Promise.all([
    loadStructure(), db.findBy("members", "email", user.email.toLowerCase()), db.all("circulars"), db.findBy("tasks", "assigned_to", user.id),
    db.findBy("notifications", "user_id", user.id), can(user.role, "gbm.view") ? db.all("meetings") : Promise.resolve([]), getMembersOnlyPosts(),
  ]);
  const geo = members[0]?.geo ?? "";
  const myCirculars = circulars.filter((c) => canSeeCircular(st, user, geo, c)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const open = tasks.filter((t) => t.status !== "done").sort((a, b) => (a.due_date || "9").localeCompare(b.due_date || "9")).slice(0, 3);
  const unread = notes.filter((n) => !n.read).length;
  const upcoming = meetings.filter((m) => m.status === "scheduled" && m.meeting_date >= today).sort((a, b) => a.meeting_date.localeCompare(b.meeting_date)).slice(0, 2);

  return (
    <section className={s.corner} aria-labelledby="corner-heading">
      <div className={s.inner}>
        <div className={s.head}>
          <p className={s.kicker}><LockKeyhole size={13} aria-hidden /> Members&apos; corner · only you can see this</p>
          <h2 id="corner-heading" className={s.title}>Your PAHAD today</h2>
          <Link href="/admin" className={s.all}>Open my dashboard →</Link>
        </div>
        <div className={s.grid}>
          <div className={s.card}>
            <h3><Megaphone size={16} aria-hidden /> Circulars &amp; notices</h3>
            {myCirculars.length ? <ul>{myCirculars.map((c) => <li key={c.id}><Link href="/admin/circulars">{c.number ? `${c.number} · ` : ""}{c.title}</Link><span>{day(c.created_at)}</span></li>)}</ul> : <p className={s.none}>No circulars for you yet.</p>}
          </div>
          <div className={s.card}>
            <h3><CheckSquare size={16} aria-hidden /> My open tasks</h3>
            {open.length ? <ul>{open.map((t) => <li key={t.id}><Link href="/admin/tasks">{t.title}</Link><span>{t.due_date ? `due ${day(t.due_date)}` : ""}</span></li>)}</ul> : <p className={s.none}>Nothing open. Nice work.</p>}
          </div>
          <div className={s.card}>
            <h3><CalendarDays size={16} aria-hidden /> {upcoming.length ? "Coming up" : "Members-only posts"}</h3>
            {upcoming.length ? (
              <ul>{upcoming.map((m) => <li key={m.id}><Link href={`/admin/meetings/${m.id}`}>{m.title}</Link><span>{day(m.meeting_date)}{m.start_time ? ` · ${m.start_time}` : ""}</span></li>)}</ul>
            ) : posts.length ? (
              <ul>{posts.slice(0, 3).map((p) => <li key={p.id}><Link href={`${POST_TYPE_PATH[p.type]}/${p.slug}`}>{p.title}</Link></li>)}</ul>
            ) : <p className={s.none}>Members-only posts will appear here.</p>}
          </div>
          <Link href="/admin/notifications" className={`${s.card} ${s.notes}`}>
            <h3><Bell size={16} aria-hidden /> Notifications</h3>
            <p className={s.big}>{unread}</p>
            <p className={s.none}>{unread === 1 ? "unread notification" : "unread notifications"}</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
