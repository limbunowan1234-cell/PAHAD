import { can, financeAccess, type Permission } from "./permissions";
import type { Role } from "./types";

// The 7-action permission grid (View, Create, Edit, Publish, Approve, Manage, Delete) for every module,
// worked out from the very same rules the server enforces (lib/permissions.ts). Nothing here grants access:
// it only describes it, so the grid can never drift from what people can actually do.

export const ACTIONS = ["view", "create", "edit", "publish", "approve", "manage", "delete"] as const;
export type Action = (typeof ACTIONS)[number];
export const ACTION_LABEL: Record<Action, string> = { view: "View", create: "Create", edit: "Edit", publish: "Publish", approve: "Approve", manage: "Manage", delete: "Delete" };
export const ACTION_SHORT: Record<Action, string> = { view: "V", create: "C", edit: "E", publish: "P", approve: "A", manage: "M", delete: "D" };

/** "yes" = everywhere, "own" = own items or own unit only, "" = no. */
export type Level = "yes" | "own" | "";
type Rule = Permission | Permission[] | { own: Permission } | ((role: Role) => Level);

const ANY = (...ps: Permission[]) => (role: Role): Level => (ps.some((p) => can(role, p)) ? "yes" : "");
const ORDER = (full: Permission, own: Permission) => (role: Role): Level => (can(role, full) ? "yes" : can(role, own) ? "own" : "");

export const MODULES: { key: string; label: string; rules: Partial<Record<Action, Rule>> }[] = [
  { key: "content", label: "Content (news, events, TATWA writing…)", rules: {
    view: "content.view", create: "content.create", edit: ORDER("content.edit_any", "content.create"),
    publish: ORDER("content.publish", "content.publish_own"), approve: "content.publish", delete: "content.delete" } },
  { key: "members", label: "Members", rules: { view: "members.view", create: "members.create", edit: "members.edit", approve: "members.approve", manage: "members.export", delete: "members.delete" } },
  { key: "media", label: "Gallery & media", rules: { view: "media.upload", create: "media.upload", delete: "media.delete" } },
  { key: "videos", label: "Videos (FRAME)", rules: { view: "dashboard.view", create: (r) => (can(r, "videos.manage") || r === "creator" ? "yes" : ""), approve: "videos.manage", manage: "videos.manage", delete: "videos.manage" } },
  { key: "tasks", label: "Tasks", rules: { view: ORDER("tasks.view_all", "tasks.view_own"), create: "tasks.assign", delete: "tasks.delete" } },
  { key: "messages", label: "Messages & submissions", rules: { view: "submissions.view", manage: "submissions.manage", delete: "submissions.delete" } },
  { key: "news", label: "News submissions (Khabar)", rules: { view: "news.review", approve: "news.review", publish: "news.review", delete: "news.review" } },
  { key: "structure", label: "Structure (directorates → projects)", rules: { view: "structure.view", manage: ORDER("structure.manage", "structure.manage_own") } },
  { key: "finance", label: "Finance", rules: {
    view: (r) => (financeAccess({ role: r, finance: "" }) !== "none" ? "yes" : ""),
    create: (r) => (["record", "approve"].includes(financeAccess({ role: r, finance: "" })) ? "yes" : ""),
    approve: (r) => (financeAccess({ role: r, finance: "" }) === "approve" ? "yes" : ""),
    manage: "finance.access.manage" } },
  { key: "gbm", label: "GB meetings & resolutions", rules: { view: "gbm.view", create: "gbm.draft", approve: "gbm.approve" } },
  { key: "circulars", label: "Circulars", rules: { view: "circulars.view", publish: "circulars.issue" } },
  { key: "voting", label: "Voting", rules: { view: "dashboard.view", manage: "polls.manage", publish: "polls.publish_results" } },
  { key: "website", label: "Website pages, menu, home page", rules: { manage: ANY("menu.manage", "landing.manage"), edit: ANY("menu.manage", "site.images") } },
  { key: "featured", label: "Featured", rules: { manage: "featured.manage" } },
  { key: "team", label: "Admin team & roles", rules: { view: "team.view", manage: "team.manage" } },
  { key: "command", label: "Command Centre & activity log", rules: { view: ANY("command.view", "activity.view") } },
  { key: "plus", label: "PAHAD+ (app)", rules: { manage: ANY("plus.permission", "plus.payments"), approve: "plus.flagproof" } },
];

export function level(rule: Rule | undefined, role: Role): Level {
  if (!rule) return "";
  if (typeof rule === "function") return rule(role);
  if (typeof rule === "string") return can(role, rule) ? "yes" : "";
  if (Array.isArray(rule)) return rule.some((p) => can(role, p)) ? "yes" : "";
  return can(role, rule.own) ? "own" : "";
}
