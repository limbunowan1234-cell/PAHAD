import Link from "next/link";
import { Card } from "@/components/admin/ui";
import { requireSoch, SochHeader } from "@/components/admin/soch";
import { db } from "@/lib/db";
import { list, VR_DISTRICTS, VR_INTERESTS, VR_LANGUAGES, VR_SKILLS } from "@/lib/soch";

export const metadata = { title: "Skills Directory · SOCH" };

export default async function SkillsDirectory() {
  await requireSoch();
  const active = (await db.all("vr_volunteers")).filter((v) => v.status === "active");
  const count = (field: "skills" | "interests" | "languages", key: string) => active.filter((v) => list(v[field]).includes(key));
  const districts = VR_DISTRICTS.filter((d) => active.some((v) => v.district === d));

  return (
    <>
      <SochHeader active="skills" title="Skills Directory" description="What the Reserve can do, counted over active volunteers, with how many are available now and where they are." />
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-sand/50 text-xs uppercase tracking-wide text-muted">
            <tr><th className="px-4 py-3">Skill</th><th className="px-4 py-3 text-right">Volunteers</th><th className="px-4 py-3 text-right">Available now</th><th className="px-4 py-3">Where</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {Object.entries(VR_SKILLS).map(([k, l]) => {
              const people = count("skills", k);
              const where = districts.map((d) => [d, people.filter((v) => v.district === d).length] as const).filter(([, n]) => n > 0);
              return (
                <tr key={k}>
                  <td className="px-4 py-3">{people.length ? <Link href={`/admin/soch/volunteers?skill=${k}`} className="font-semibold text-teal hover:underline">{l}</Link> : <span className="text-muted">{l}</span>}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{people.length}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{people.filter((v) => v.availability_status === "available").length}</td>
                  <td className="px-4 py-3 text-xs text-muted">{where.map(([d, n]) => `${d} ${n}`).join(" · ") || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card title="Areas of interest">
          <ul className="space-y-2 text-sm">
            {Object.entries(VR_INTERESTS).map(([k, l]) => (
              <li key={k} className="flex justify-between gap-3"><Link href={`/admin/soch/volunteers?interest=${k}`} className="text-teal hover:underline">{l}</Link><span className="tabular-nums">{count("interests", k).length}</span></li>
            ))}
          </ul>
        </Card>
        <Card title="Languages">
          <ul className="space-y-2 text-sm">
            {VR_LANGUAGES.map((l) => <li key={l} className="flex justify-between gap-3"><span>{l}</span><span className="tabular-nums">{count("languages", l).length}</span></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
