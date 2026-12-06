// frontend/src/lib/adminAuth.ts
import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "alpial_admin_session";
export const LEGACY_ADMIN_COOKIE = "dashboard_password";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours
const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;
const CLOCK_SKEW_TOLERANCE_MS = 60 * 1000;

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function getSigningKey(): Buffer | null {
  const secret = process.env.SESSION_SECRET || process.env.DASHBOARD_PASSWORD;
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update("alpial-admin-session-key-v1")
    .digest();
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected || !candidate) {
    return false;
  }
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

export function createAdminSessionToken(): string {
  const key = getSigningKey();
  if (!key) {
    throw new Error("DASHBOARD_PASSWORD environment variable is not configured.");
  }

  const issuedAt = String(Date.now());
  const nonce = randomBytes(16).toString("hex");
  const payload = `${issuedAt}.${nonce}`;
  const signature = createHmac("sha256", key).update(payload).digest("hex");

  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [issuedAtStr, nonce, providedSignature] = parts;
  if (!issuedAtStr || !nonce || !providedSignature) return false;

  const issuedAt = Number(issuedAtStr);
  const now = Date.now();
  if (
    !Number.isFinite(issuedAt) ||
    issuedAt > now + CLOCK_SKEW_TOLERANCE_MS ||
    now - issuedAt > SESSION_MAX_AGE_MS
  ) {
    return false;
  }

  const expectedSignature = createHmac("sha256", key)
    .update(`${issuedAtStr}.${nonce}`)
    .digest("hex");

  const providedBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

export async function setAdminSessionCookie(): Promise<void> {
  const token = createAdminSessionToken();
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  });

  // Remove old plaintext cookie if present
  cookieStore.delete(LEGACY_ADMIN_COOKIE);
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
  cookieStore.delete(LEGACY_ADMIN_COOKIE);
}