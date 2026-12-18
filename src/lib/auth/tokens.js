import jwt from "jsonwebtoken";
const { sign, verify } = jwt;
import { createHash, randomUUID } from "node:crypto";
export const ACCESS_TOKEN_SECONDS = 60 * 60;
export const REFRESH_TOKEN_SECONDS = 30 * 24 * 60 * 60;
const validId = value => typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
function secret(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing authentication configuration: ${name}`);
  return value;
}
export const sessionFingerprint = token => createHash("sha256").update(token).digest("hex");
export function generateAccessToken(data, options = {}) {
  const seconds = Math.min(ACCESS_TOKEN_SECONDS, options.maxAge ?? ACCESS_TOKEN_SECONDS);
  if (!Number.isSafeInteger(seconds) || seconds <= 0) throw new Error("SESSION_EXPIRED");
  return sign({ id: String(data.id), phone: data.phone, role: data.role,
    customerType: data.customerType || "NORMAL", kind: "access",
    ...(options.sessionToken ? { sid: sessionFingerprint(options.sessionToken) } : {}),
  }, secret("AccessTokenSecretKey"), { algorithm: "HS256", expiresIn: seconds });
}
export function generateRefreshToken(data) {
  return sign({ id: String(data.id), kind: "refresh" }, secret("RefreshTokenSecretKey"),
    { algorithm: "HS256", expiresIn: REFRESH_TOKEN_SECONDS, jwtid: randomUUID() });
}
function check(token, keyName, kind) {
  if (typeof token !== "string" || !token) return false;
  const key = secret(keyName);
  try {
    const result = verify(token, key, { algorithms: ["HS256"] });
    if (!result || typeof result !== "object" || !validId(result.id) || !Number.isFinite(result.exp)) return false;
    // Existing tokens without kind remain valid until their original expiration.
    if (result.kind && result.kind !== kind) return false;
    return result;
  } catch { return false; }
}
export const verifyAccessToken = token => check(token, "AccessTokenSecretKey", "access");
export const verifyRefreshToken = token => check(token, "RefreshTokenSecretKey", "refresh");
export function tokenRemainingSeconds(payload) {
  return Math.max(0, Math.floor(payload.exp - Date.now() / 1000));
}
