"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie } from "@/lib/auth/session";

/** Sign out from the website's personal bar and stay on the public site. */
export async function signOutToSite() {
  await clearSessionCookie();
  redirect("/");
}
