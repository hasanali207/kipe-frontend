import { jwtDecode } from "jwt-decode";
import { NextResponse, type NextRequest } from "next/server";

import {
  canOpen,
  homeFor,
  isKnownRole,
} from "@/app/(WithdashBoardLayOut)/roleAccess";

// =====================================================================
// One proxy for the whole app (Next.js 16: proxy.ts replaces middleware.ts)
// 1. Old addresses → new ones (/owner/... → /dashboard/..., /track → /tracking)
// 2. /dashboard/... needs a valid login, and the role must be allowed on that page
// /login and /register are NOT redirected here on purpose: the login state lives in
// Redux (browser), so a stale cookie must never bounce the user away from /login
// (that made a login ⇄ dashboard loop and a flood of requests → 429).
// The real security is still on the backend (auth(...roles) on every route).
// =====================================================================

const PRIVATE_PREFIXES = ["/dashboard", "/password", "/logout"];

type TokenPayload = { role?: string; exp?: number };

const readToken = (request: NextRequest): TokenPayload | null => {
  const token = request.cookies.get("accessToken")?.value;
  if (!token) return null;

  try {
    const decoded = jwtDecode<TokenPayload>(token);
    // expired token = not logged in (the app refreshes it on the next API call)
    if (decoded.exp && decoded.exp * 1000 < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
};

const redirectTo = (request: NextRequest, pathname: string, search = "") => {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return NextResponse.redirect(url);
};

const goToLogin = (request: NextRequest) => {
  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("redirectPath", `${pathname}${search}`);
  return NextResponse.redirect(url);
};

export const proxy = async (request: NextRequest) => {
  const { pathname, search } = request.nextUrl;

  // 1) old addresses (keep bookmarks and old emails working)
  if (pathname === "/owner" || pathname.startsWith("/owner/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/dashboard${pathname.slice("/owner".length)}`;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  if (pathname === "/track") {
    return redirectTo(request, "/tracking", search);
  }

  const user = readToken(request);
  const role = user?.role ? String(user.role).toUpperCase() : "";

  // 2) private pages
  const isPrivate = PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  if (!isPrivate) return NextResponse.next();

  // logout must always work, even with a broken token
  if (pathname === "/logout") return NextResponse.next();

  if (!user) return goToLogin(request);

  if (!isKnownRole(role)) {
    console.warn("Unknown role in token:", user.role);
    const response = goToLogin(request);
    response.cookies.delete("accessToken");
    return response;
  }

  // bare /dashboard → this role's home page
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return redirectTo(request, homeFor(role));
  }

  // page not allowed for this role → back to their home page
  if (!canOpen(role, pathname)) {
    return redirectTo(request, homeFor(role), "?denied=1");
  }

  return NextResponse.next();
};

export const config = {
  matcher: [
    "/owner",
    "/owner/:path*",
    "/track",
    "/dashboard",
    "/dashboard/:path*",
    "/password",
    "/logout",
  ],
};
