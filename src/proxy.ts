import { NextResponse, type NextRequest } from "next/server";

// Optimistic gate: send visitors without a session cookie straight to the login page.
// Real authorisation happens on the server in every admin page and action.
// Pages for people who aren't signed in yet.
const PUBLIC_ADMIN = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

/** Module pages people type in capitals (pahad.org/FRAME, /TATWA, /Events) go to the real lower-case address. */
const MODULE_PAGES = new Set(["/frame", "/tatwa", "/events"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lower = pathname.toLowerCase().replace(/\/$/, "");
  if (MODULE_PAGES.has(lower) && pathname !== lower) {
    const url = request.nextUrl.clone();
    url.pathname = lower;
    return NextResponse.redirect(url, 308);
  }
  const isPublic = PUBLIC_ADMIN.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (pathname.startsWith("/admin") && !isPublic && !request.cookies.has("pahad_session")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/FRAME", "/Frame", "/FRAME/", "/TATWA", "/Tatwa", "/TATWA/", "/EVENTS", "/Events", "/EVENTS/"],
};
