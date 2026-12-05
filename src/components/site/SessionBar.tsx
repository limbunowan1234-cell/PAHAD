import { getCurrentUser } from "@/lib/auth/session";
import { HERO_PAGES } from "@/lib/heroes";
import { can, canEditBanners, canEditModules, canManageMenu, roleTitle } from "@/lib/permissions";
import { SessionBarView } from "./SessionBarView";

/**
 * The personal bar at the top of the website, for anyone signed in (visitors see nothing).
 * Reading the session makes this one small part dynamic: always render it inside <Suspense>.
 */
export async function SessionBar() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <SessionBarView
      name={user.name}
      role={roleTitle(user)}
      caps={{
        home: can(user.role, "landing.manage"),
        modules: canEditModules(user),
        banners: canEditBanners(user),
        pages: canManageMenu(user),
        creator: user.role === "creator",
        contributor: user.role === "contributor",
      }}
      bannerPaths={Object.values(HERO_PAGES).map((p) => p.path).filter((p) => !p.includes("#"))}
    />
  );
}
