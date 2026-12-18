import bcrypt from "bcryptjs";
const { hash, compare } = bcrypt;
import { cookies } from "next/headers";
import UserModel from "@/models/User";
import connectToDB from "@/configs/db";
import {
  generateAccessToken, verifyAccessToken, generateRefreshToken, verifyRefreshToken,
  sessionFingerprint, tokenRemainingSeconds,
} from "@/lib/auth/tokens";
export { generateAccessToken, verifyAccessToken, generateRefreshToken, verifyRefreshToken };
export const hashPassword = async password => hash(password, 12);
export const verifyPassword = async (password, hashedPassword) =>
  typeof password === "string" && typeof hashedPassword === "string" && hashedPassword.length > 0
    ? compare(password, hashedPassword) : false;

async function readSession() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refreshToken")?.value;
  const payload = verifyRefreshToken(refreshToken);
  if (!payload || tokenRemainingSeconds(payload) < 1) return null;
  await connectToDB();
  // Filter on the token in MongoDB instead of reading a select:false field.
  // $elemMatch binds token and expiry to the SAME saved session.
  const user = await UserModel.findOne({
    _id: payload.id, isBanned: { $ne: true },
    refreshTokens: { $elemMatch: {
      token: refreshToken,
      $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: null }],
    } },
  }).select(
  "_id name phone isPhoneVerified idCard email isEmailVerified " +
  "addresses avatar role customerType partnerStatus partnerInfo " +
  "isBanned bannedAt bannedReason comments lastLoginAt createdAt updatedAt __v"
);
  if (!user) return null;
  return { user, refreshToken, payload, cookieStore };
}
function newAccess(session) {
  return generateAccessToken({ id: String(session.user._id), phone: session.user.phone,
    role: session.user.role, customerType: session.user.customerType },
    { sessionToken: session.refreshToken, maxAge: tokenRemainingSeconds(session.payload) });
}
export async function createAuthSession(user) {
  await connectToDB();
  const refreshToken = generateRefreshToken({ id: String(user._id) });
  const payload = verifyRefreshToken(refreshToken);
  const expiresAt = new Date(payload.exp * 1000);
  const accessToken = generateAccessToken({ id: String(user._id), phone: user.phone,
    role: user.role, customerType: user.customerType }, { sessionToken: refreshToken });
  const result = await UserModel.updateOne({ _id: user._id, isBanned: { $ne: true } }, {
    $push: { refreshTokens: { token: refreshToken, expiresAt, createdAt: new Date() } },
    $set: { lastLoginAt: new Date() },
  });
  if (result.matchedCount !== 1) throw new Error("USER_UNAVAILABLE");
  return { accessToken, refreshToken, expiresAt };
}
export async function refreshAccessToken() {
  const session = await readSession();
  return session ? { user: session.user, accessToken: newAccess(session) } : null;
}
export async function getRefreshedAuthUser() {
  const session = await readSession();
  if (!session) return null;
  const token = session.cookieStore.get("token")?.value;
  const access = verifyAccessToken(token);
  const valid = access && access.id === String(session.user._id) &&
    (!access.sid || access.sid === sessionFingerprint(session.refreshToken));
  return { user: session.user, accessToken: valid ? null : newAccess(session) };
}
// Server Components may read cookies but cannot set them. Route handlers below persist renewals.
export async function authUser() {
  return (await readSession())?.user || null;
}
export async function authAdmin() {
  const user = await authUser();
  return user?.role === "ADMIN" ? user : null;
}
export const authAnyUser = authUser;
