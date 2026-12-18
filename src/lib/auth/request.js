// Browser endpoints only. Production origins come from configuration, never forwarded headers.
export function isAuthRequestAllowed(req) {
  const configured = process.env.AUTH_ALLOWED_ORIGINS || process.env.ADMIN_ALLOWED_ORIGINS ||
    process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
  const allowed = new Set(configured.split(",").map(v => v.trim()).filter(Boolean).map(v => new URL(v).origin));
  if (process.env.NODE_ENV !== "production") allowed.add(new URL(req.url).origin);
  const origin = req.headers.get("origin");
  if (origin) return allowed.has(origin);
  // Same-origin GET fetches often omit Origin. Fetch Metadata is browser-controlled.
  if (req.headers.get("sec-fetch-site") === "same-origin") return true;
  const referer = req.headers.get("referer");
  if (!referer) return false;
  try { return allowed.has(new URL(referer).origin); } catch { return false; }
}
