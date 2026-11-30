"use client";

import { usePathname } from "next/navigation";

/** Renders its children except on the given paths (e.g. the footer's partner band on /partners, which lists them already). */
export function HideOn({ paths, children }: { paths: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  return paths.includes(pathname) ? null : <>{children}</>;
}
