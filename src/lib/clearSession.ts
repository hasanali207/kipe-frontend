// Delete the login cookies (see app/api/auth/clear-session). Never throws.
export async function clearSessionCookies() {
  try {
    await fetch("/api/auth/clear-session", { method: "POST", credentials: "same-origin" });
  } catch {
    // offline: the cookie expires by itself
  }
}
