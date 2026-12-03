import { NextResponse } from "next/server";

// Removes the login cookies on this site (also httpOnly ones the browser cannot delete).
// Called on logout so proxy.ts no longer sees an old token.
export async function POST() {
  const response = NextResponse.json({ success: true });
  for (const name of ["accessToken", "refreshToken"]) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }
  return response;
}
