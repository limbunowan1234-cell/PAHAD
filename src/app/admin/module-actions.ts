"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { guarded, log, now, str, type ActionState } from "@/lib/admin-helpers";
import { isModuleKey, MODULES, moduleSetting, parseModule } from "@/lib/modules";
import { canEditModules } from "@/lib/permissions";

/** Saves a page module: for each section its order, small heading, title, visibility and item limit. */
export async function saveModule(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return guarded("dashboard.view", async (user) => {
    if (!canEditModules(user)) throw new Error("Only the President, the Governing Body (L1) or people they allow can change page modules.");
    const key = str(fd, "module", 20);
    if (!isModuleKey(key)) throw new Error("Unknown module.");
    const rows = MODULES[key].sections.map((d, i) => ({
      key: d.key,
      order: Number(str(fd, `${d.key}:order`, 3)) || i + 1,
      eyebrow: str(fd, `${d.key}:eyebrow`, 60),
      title: str(fd, `${d.key}:title`, 200),
      hidden: fd.get(`${d.key}:show`) !== "on",
      limit: Number(str(fd, `${d.key}:limit`, 3)) || 0,
    }));
    rows.sort((a, b) => a.order - b.order);
    const value = JSON.stringify(parseModule(key, JSON.stringify({ sections: rows })));
    const id = moduleSetting(key);
    if (await db.get("settings", id)) await db.update("settings", id, { value, updated_by: user.name });
    else await db.insert("settings", { id, value, updated_by: user.name, created_at: now() });
    await log(user, "updated", "page module", key, MODULES[key].label);
    updateTag("settings");
    return `${MODULES[key].label} saved.`;
  });
}

export async function resetModule(key: string): Promise<ActionState> {
  return guarded("dashboard.view", async (user) => {
    if (!canEditModules(user)) throw new Error("Only the President, the Governing Body (L1) or people they allow can change page modules.");
    if (!isModuleKey(key)) throw new Error("Unknown module.");
    await db.remove("settings", moduleSetting(key));
    await log(user, "reset", "page module", key, MODULES[key].label);
    updateTag("settings");
    return `${MODULES[key].label} reset to the built-in layout.`;
  });
}
