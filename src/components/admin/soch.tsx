import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth/session";
import { canManageVr, canSeeVrContacts, canViewVr, canVrSettings, DEPLOYMENT_STATUS, ORG_STATUS, REQUEST_STATUS, SOCH, VOLUNTEER_STATUS, VR_AVAILABILITY_STATUS } from "@/lib/soch";
import type { VrDeployment, VrOrganisation, VrRequest, VrVolunteer } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Opens a SOCH-VR dashboard page: signed in and allowed to see the Volunteer Reserve, or back to the dashboard. */
export async function requireSoch() {
  const user = await requireUser();
  if (!canViewVr(user)) redirect("/admin");
  return { user, manage: canManageVr(user), contacts: canSeeVrContacts(user), settings: canVrSettings(user) };
}

export const SOCH_TABS = [
  { key: "overview", label: "Overview", href: "/admin/soch" },
  { key: "volunteers", label: "Volunteer Registry", href: "/admin/soch/volunteers" },
  { key: "applications", label: "Applications", href: "/admin/soch/applications" },
  { key: "skills", label: "Skills Directory", href: "/admin/soch/skills" },
  { key: "availability", label: "Availability", href: "/admin/soch/availability" },
  { key: "mobilisation", label: "Internal Mobilisation", href: "/admin/soch/mobilisation" },
  { key: "requests", label: "External Requests", href: "/admin/soch/requests" },
  { key: "deployments", label: "Deployments", href: "/admin/soch/deployments" },
  { key: "organisations", label: "Organisations", href: "/admin/soch/organisations" },
  { key: "reports", label: "Reports", href: "/admin/soch/reports" },
  { key: "notifications", label: "Notifications", href: "/admin/soch/notifications" },
  { key: "settings", label: "Settings", href: "/admin/soch/settings" },
] as const;
export type SochTab = (typeof SOCH_TABS)[number]["key"];

/** Header and section tabs shared by every SOCH-VR page. */
export function SochHeader({ active, title, description }: { active: SochTab; title: string; description?: string }) {
  return (
    <>
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0b873d]">SOCH • {SOCH.code} • {SOCH.module}</p>
        <h1 className="mt-1 text-3xl font-medium text-teal">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-muted">{description}</p>}
      </div>
      <nav aria-label="SOCH Volunteer Reserve" className="mb-6 -mx-1 flex gap-1 overflow-x-auto border-b border-line pb-px">
        {SOCH_TABS.map((t) => (
          <Link key={t.key} href={t.href} aria-current={t.key === active ? "page" : undefined}
            className={cn("-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold", t.key === active ? "border-teal text-teal" : "border-transparent text-muted hover:text-teal")}>
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

type Tone = "green" | "amber" | "grey" | "red" | "teal";
const VOL_TONE: Record<VrVolunteer["status"], Tone> = { applied: "amber", active: "green", inactive: "grey", suspended: "red", rejected: "red" };
const ORG_TONE: Record<VrOrganisation["status"], Tone> = { pending: "amber", approved: "green", rejected: "red", suspended: "red" };
const REQ_TONE: Record<VrRequest["status"], Tone> = { submitted: "amber", under_review: "amber", approved: "green", rejected: "red", fulfilled: "teal", closed: "grey", cancelled: "grey" };
const DEP_TONE: Record<VrDeployment["status"], Tone> = { invited: "amber", confirmed: "green", declined: "grey", deployed: "teal", completed: "green", no_show: "red", cancelled: "grey" };
const AV_TONE: Record<string, Tone> = { available: "green", limited: "amber", unavailable: "grey" };

export const VolunteerBadge = ({ s }: { s: VrVolunteer["status"] }) => <Badge tone={VOL_TONE[s]}>{VOLUNTEER_STATUS[s]}</Badge>;
export const OrgBadge = ({ s }: { s: VrOrganisation["status"] }) => <Badge tone={ORG_TONE[s]}>{ORG_STATUS[s]}</Badge>;
export const RequestBadge = ({ s }: { s: VrRequest["status"] }) => <Badge tone={REQ_TONE[s]}>{REQUEST_STATUS[s]}</Badge>;
export const DeploymentBadge = ({ s }: { s: VrDeployment["status"] }) => <Badge tone={DEP_TONE[s]}>{DEPLOYMENT_STATUS[s]}</Badge>;
export const AvailabilityBadge = ({ s }: { s: string }) => <Badge tone={AV_TONE[s] ?? "grey"}>{VR_AVAILABILITY_STATUS[s] ?? s}</Badge>;

export const day = (iso: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "");

export function Stat({ n, label, href, tone = "teal" }: { n: number | string; label: string; href?: string; tone?: "teal" | "green" | "amber" | "blue" }) {
  const color = { teal: "text-teal", green: "text-[#0b873d]", amber: "text-coral-700", blue: "text-[#00449e]" }[tone];
  const body = (
    <>
      <p className={cn("text-3xl font-semibold tabular-nums", color)}>{n}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl border border-line bg-white p-5 transition hover:border-teal">{body}</Link>
  ) : (
    <div className="rounded-2xl border border-line bg-white p-5">{body}</div>
  );
}

/** Contact details are shown only to those allowed to see them. */
export function Hidden() {
  return <span className="text-xs italic text-muted">hidden</span>;
}
