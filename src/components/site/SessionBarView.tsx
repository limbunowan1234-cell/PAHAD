"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, PencilLine, Upload } from "lucide-react";
import { signOutToSite } from "@/app/actions/session";

type Caps = { home: boolean; modules: boolean; banners: boolean; pages: boolean; creator: boolean; contributor: boolean };

/** Which dashboard screen edits the page you are on, if you may edit it. */
function editLink(path: string, caps: Caps, bannerPaths: string[]): { href: string; label: string } | null {
  if (path === "/" && caps.home) return { href: "/admin/landing", label: "Edit home page" };
  if (path === "/about" && caps.home) return { href: "/admin/landing", label: "Edit directorates book" };
  if (path === "/frame" && caps.modules) return { href: "/admin/modules/frame", label: "Edit FRAME" };
  if (path === "/tatwa" && caps.modules) return { href: "/admin/modules/tatwa", label: "Edit TATWA" };
  if (path === "/events" && caps.modules) return { href: "/admin/modules/events", label: "Edit Events page" };
  if (bannerPaths.includes(path) && caps.banners) return { href: "/admin/page-images", label: "Edit banner" };
  if (/^\/(pages\/)?[\w-]+$/.test(path) && caps.pages && !bannerPaths.includes(path)) return { href: "/admin/menu", label: "Edit page" };
  return null;
}

function submitLink(path: string, caps: Caps): { href: string; label: string } | null {
  if (path === "/frame" && caps.creator) return { href: "/admin/videos?new=1", label: "Submit a video" };
  if (path === "/tatwa" && caps.contributor) return { href: "/admin/content/new", label: "Send your writing" };
  return null;
}

export function SessionBarView({ name, role, caps, bannerPaths }: { name: string; role: string; caps: Caps; bannerPaths: string[] }) {
  const path = usePathname();
  const edit = editLink(path, caps, bannerPaths);
  const submit = submitLink(path, caps);
  const first = name.split(" ")[0];
  return (
    <div role="region" aria-label="Your account" className="relative z-[60] bg-[#071f1a] text-[13px] text-white/85">
      {/* Signed in: hide the header / menu "Login" buttons (the header itself is cached and the same for everyone). */}
      <style>{`a[href="/admin/login"]{display:none!important}`}</style>
      <div className="mx-auto flex max-w-[1380px] items-center gap-2 px-3 py-1.5 sm:gap-4 sm:px-6">
        <p className="flex min-w-0 flex-1 items-center gap-2">
          <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e09f24] text-xs font-bold text-[#171003] sm:hidden">{first.charAt(0).toUpperCase()}</span>
          <span className="sr-only sm:not-sr-only sm:truncate sm:font-semibold sm:text-white">Namaste, {first}</span>
          <span className="hidden truncate text-white/60 md:inline">· {role}</span>
        </p>
        {submit && (
          <Link href={submit.href} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#e09f24] px-3 py-1 font-semibold text-[#171003] hover:bg-[#f5c869]">
            <Upload className="h-3.5 w-3.5" aria-hidden /> <span className="sm:hidden">Submit</span><span className="hidden sm:inline">{submit.label}</span>
          </Link>
        )}
        {edit && (
          <Link href={edit.href} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 px-3 py-1 font-semibold hover:border-[#f5c869] hover:text-[#f5c869]">
            <PencilLine className="h-3.5 w-3.5" aria-hidden /> <span className="sm:hidden">Edit</span><span className="hidden sm:inline">{edit.label}</span>
          </Link>
        )}
        <Link href="/admin" className="inline-flex shrink-0 items-center gap-1.5 font-semibold hover:text-[#f5c869]">
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden /> <span className="sm:hidden">Dashboard</span><span className="hidden sm:inline">My dashboard</span>
        </Link>
        <form action={signOutToSite} className="shrink-0">
          <button type="submit" aria-label="Sign out" className="inline-flex h-7 items-center gap-1.5 rounded-full px-1.5 text-white/70 hover:text-white sm:px-0">
            <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden /> <span className="hidden sm:inline">Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );
}
