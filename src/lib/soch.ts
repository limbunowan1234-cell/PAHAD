import type { PublicUser, Role, VrDeployment, VrOrganisation, VrRequest, VrVolunteer } from "./types";

/**
 * SOCH (Shaping Our Community Happiness), the Directorate of Volunteerism & Community Development, and its
 * Volunteer Reserve (module code SOCH-VR). Shared by the public page and the dashboard.
 *
 * Governance: the Volunteer Reserve is separate from PAHAD membership. Its own tables, its own SOCH-VR IDs,
 * its own statuses and permissions. Joining one never makes someone part of the other.
 */
export const SOCH = {
  code: "SOCH-VR",
  name: "SOCH",
  fullName: "Shaping Our Community Happiness",
  directorate: "Directorate of Volunteerism & Community Development",
  module: "Volunteer Reserve",
  tagline: "Mobilising People, Strengthening Communities.",
  path: "/soch",
} as const;

/** The SOCH directorate in Admin → Structure. Staff scoped to it run the Volunteer Reserve. */
export const SOCH_UNIT_ID = "dir-soch";
export const SOCH_UNIT_NAME = "SOCH: Directorate of Volunteerism & Community Development";

export const VR_DISTRICTS = [
  "Darjeeling", "Kurseong", "Mirik", "Siliguri", "Kalimpong", "Gorubathan", "Lava-Algarah",
  "Sikkim: Gangtok", "Sikkim: Namchi", "Sikkim: Gyalshing", "Sikkim: Mangan", "Sikkim: Pakyong", "Sikkim: Soreng", "Elsewhere",
] as const;

export const VR_SKILLS: Record<string, string> = {
  first_aid: "First aid & health",
  disaster: "Disaster response & rescue",
  teaching: "Teaching & tutoring",
  youth: "Youth work & mentoring",
  environment: "Environment & conservation",
  agriculture: "Farming & agriculture",
  events: "Event support & logistics",
  media: "Photography, video & media",
  writing: "Writing & translation",
  digital: "Computers & digital skills",
  counselling: "Counselling & community care",
  driving: "Driving (valid licence)",
  construction: "Building & repairs",
  admin: "Office & data entry",
  arts: "Arts, music & culture",
  sports: "Sports & coaching",
  legal: "Legal & paralegal",
  medical: "Medical / nursing (qualified)",
};

export const VR_LANGUAGES = ["Nepali", "English", "Hindi", "Bengali", "Lepcha", "Bhutia", "Limbu", "Tamang", "Other"] as const;

export const VR_INTERESTS: Record<string, string> = {
  community: "Community development",
  disaster: "Emergency & disaster relief",
  education: "Education & youth",
  environment: "Environment & Himalayan conservation",
  health: "Health, nutrition & sanitation",
  culture: "Culture & heritage",
};

export const VR_AVAILABILITY: Record<string, string> = {
  weekdays: "Weekdays",
  weekends: "Weekends",
  evenings: "Evenings",
  emergencies: "On call for emergencies",
};

export const VR_AVAILABILITY_STATUS: Record<string, string> = {
  available: "Available",
  limited: "Limited",
  unavailable: "Not available",
};

export const VR_AGE_GROUPS = ["18–24", "25–34", "35–44", "45–59", "60+"] as const;

export const VR_ORG_CATEGORIES = [
  "NGO / Trust / Society",
  "Self-Help Group / Community collective",
  "School / College / NSS / NYKS unit",
  "Panchayat / Municipal / Government agency",
  "Religious or cultural body",
  "Business (CSR)",
  "Other",
] as const;

export const VOLUNTEER_STATUS: Record<VrVolunteer["status"], string> = {
  applied: "Application received",
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
  rejected: "Not approved",
};
export const ORG_STATUS: Record<VrOrganisation["status"], string> = { pending: "Waiting for review", approved: "Approved", rejected: "Not approved", suspended: "Suspended" };
export const REQUEST_STATUS: Record<VrRequest["status"], string> = {
  submitted: "Received",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Not approved",
  fulfilled: "Volunteers deployed",
  closed: "Closed",
  cancelled: "Cancelled",
};
export const DEPLOYMENT_STATUS: Record<VrDeployment["status"], string> = {
  invited: "Invited",
  confirmed: "Confirmed",
  declined: "Declined",
  deployed: "Deployed",
  completed: "Completed",
  no_show: "Did not attend",
  cancelled: "Cancelled",
};

/** SOCH-VR-0001: permanent, given only on approval, never reused. */
export const formatVrId = (n: number) => `SOCH-VR-${String(n).padStart(4, "0")}`;
/** SOCH-REQ-2026-0001 */
export const formatRequestRef = (year: number, n: number) => `SOCH-REQ-${year}-${String(n).padStart(4, "0")}`;

export const VR_COUNTER = "vr:last_volunteer_number";
export const vrRequestCounter = (year: number) => `vr:last_request_number:${year}`;
/** Settings row: "off" pauses new volunteer applications on the public page. */
export const VR_INTAKE = "vr:intake";

export const list = (csv: string) => csv.split(",").map((s) => s.trim()).filter(Boolean);
export const labels = (csv: string, map: Record<string, string>) => list(csv).map((k) => map[k] ?? k);

// ------------------------------------------------------------------ access
const VIEW_ROLES: Role[] = ["super_admin", "general_secretary", "joint_secretary", "admin", "executive_secretary", "record_officer", "sysadmin"];
const MANAGE_ROLES: Role[] = ["super_admin", "general_secretary", "admin"];
type Who = Pick<PublicUser, "role" | "directorate">;
const inSoch = (u: Who) => u.directorate === SOCH_UNIT_ID;

/** Open the SOCH-VR module (read). SYS sees it read-only, as everywhere. */
export const canViewVr = (u: Who) => VIEW_ROLES.includes(u.role) || (inSoch(u) && ["directorate_head", "department_head", "project_coordinator"].includes(u.role));
/** Approve volunteers and organisations, decide requests, mobilise and deploy. */
export const canManageVr = (u: Who) => MANAGE_ROLES.includes(u.role) || (inSoch(u) && ["directorate_head", "department_head"].includes(u.role));
/** Change module settings (intake open/closed). */
export const canVrSettings = (u: Who) => u.role === "super_admin" || (inSoch(u) && u.role === "directorate_head");
/** See volunteers' contact details (phone, email, emergency contact). */
export const canSeeVrContacts = (u: Who) => canManageVr(u) || (inSoch(u) && u.role === "project_coordinator");
