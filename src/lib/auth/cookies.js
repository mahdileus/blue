import { verifyAccessToken, verifyRefreshToken, tokenRemainingSeconds } from "./tokens";
function options(maxAge) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge };
}
export function setAccessCookie(cookieStore, accessToken) {
  const payload = verifyAccessToken(accessToken);
  if (!payload) throw new Error("INVALID_ACCESS_TOKEN");
  cookieStore.set("token", accessToken, options(tokenRemainingSeconds(payload)));
}
export function setSessionCookies(response, session) {
  setAccessCookie(response.cookies, session.accessToken);
  const payload = verifyRefreshToken(session.refreshToken);
  if (!payload) throw new Error("INVALID_REFRESH_TOKEN");
  response.cookies.set("refreshToken", session.refreshToken, options(tokenRemainingSeconds(payload)));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export function clearSessionCookies(response) {
  for (const name of ["token", "refreshToken"]) response.cookies.set(name, "", options(0));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
