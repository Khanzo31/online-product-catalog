// frontend/src/app/dashboard/actions.ts
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  setAdminSessionCookie,
  verifyAdminPassword,
} from "@/lib/adminAuth";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_TRACKED_IPS = 2000;

interface AttemptRecord {
  count: number;
  windowStart: number;
}

const loginAttempts = new Map<string, AttemptRecord>();

function getClientIp(headerList: Headers): string {
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return headerList.get("x-real-ip")?.trim() || "local";
}

function isLockedOut(ip: string): boolean {
  const record = loginAttempts.get(ip);
  if (!record) return false;

  if (Date.now() - record.windowStart >= LOCKOUT_WINDOW_MS) {
    loginAttempts.delete(ip);
    return false;
  }

  return record.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const existing = loginAttempts.get(ip);

  if (!existing || now - existing.windowStart >= LOCKOUT_WINDOW_MS) {
    if (loginAttempts.size >= MAX_TRACKED_IPS) {
      const oldestKey = loginAttempts.keys().next().value;
      if (oldestKey) loginAttempts.delete(oldestKey);
    }
    loginAttempts.set(ip, { count: 1, windowStart: now });
    return;
  }

  existing.count += 1;
}

export async function authenticate(
  _prevState: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  const headerList = await headers();
  const ip = getClientIp(headerList);

  if (isLockedOut(ip)) {
    return "Too many failed login attempts. Please wait 15 minutes and try again.";
  }

  const rawPassword = formData.get("password");
  const password = typeof rawPassword === "string" ? rawPassword : "";

  if (!verifyAdminPassword(password)) {
    recordFailedAttempt(ip);
    return "Incorrect password. Please try again.";
  }

  loginAttempts.delete(ip);
  await setAdminSessionCookie();
  redirect("/dashboard");
}