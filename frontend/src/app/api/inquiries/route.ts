// frontend/src/app/api/inquiries/route.ts
import { NextResponse } from "next/server";
import { STRAPI_URL } from "@/lib/strapi";

export const dynamic = "force-dynamic";

const MAX_INQUIRIES_PER_WINDOW = 5;
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_TRACKED_IPS = 2000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_DOCUMENT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

interface RateRecord {
  count: number;
  windowStart: number;
}

interface InquiryPayload {
  customerName?: unknown;
  customerEmail?: unknown;
  message?: unknown;
  productId?: unknown;
  website?: unknown; // Honeypot field
}

const inquiryRateLimits = new Map<string, RateRecord>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = inquiryRateLimits.get(ip);

  if (!record || now - record.windowStart >= RATE_WINDOW_MS) {
    if (inquiryRateLimits.size >= MAX_TRACKED_IPS) {
      const oldestKey = inquiryRateLimits.keys().next().value;
      if (oldestKey) inquiryRateLimits.delete(oldestKey);
    }
    inquiryRateLimits.set(ip, { count: 1, windowStart: now });
    return false;
  }

  if (record.count >= MAX_INQUIRIES_PER_WINDOW) {
    return true;
  }

  record.count += 1;
  return false;
}

export async function POST(request: Request) {
  let body: InquiryPayload;
  try {
    body = (await request.json()) as InquiryPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request format." },
      { status: 400 },
    );
  }

  // Server-side honeypot check: silently accept to avoid tipping off bots
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ success: true }, { status: 200 });
  }

  const clientIp = getClientIp(request);
  if (checkRateLimit(clientIp)) {
    return NextResponse.json(
      {
        error:
          "You have sent several inquiries recently. Please wait a few minutes or call/text 613-302-0549 directly.",
      },
      { status: 429 },
    );
  }

  const customerName =
    typeof body.customerName === "string" ? body.customerName.trim() : "";
  const customerEmail =
    typeof body.customerEmail === "string" ? body.customerEmail.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const productId =
    typeof body.productId === "string" ? body.productId.trim() : "";

  if (customerName.length < 2 || customerName.length > 120) {
    return NextResponse.json(
      { error: "Please enter your name (2–120 characters)." },
      { status: 400 },
    );
  }

  if (customerEmail.length > 254 || !EMAIL_REGEX.test(customerEmail)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (message.length < 5 || message.length > 5000) {
    return NextResponse.json(
      { error: "Please enter a message (5–5000 characters)." },
      { status: 400 },
    );
  }

  if (!SAFE_DOCUMENT_ID_REGEX.test(productId)) {
    return NextResponse.json(
      { error: "Invalid product reference." },
      { status: 400 },
    );
  }

  const apiToken = process.env.STRAPI_API_TOKEN;
  if (!apiToken) {
    console.error("STRAPI_API_TOKEN is not configured for inquiry submission.");
    return NextResponse.json(
      { error: "Inquiry service is temporarily unavailable." },
      { status: 500 },
    );
  }

  try {
    const strapiResponse = await fetch(`${STRAPI_URL}/api/inquiries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        data: {
          CustomerName: customerName,
          CustomerEmail: customerEmail,
          Message: message,
          Product: productId,
        },
      }),
      cache: "no-store",
    });

    if (!strapiResponse.ok) {
      const errorText = await strapiResponse.text();
      console.error(
        `Strapi inquiry creation failed (HTTP ${strapiResponse.status}):`,
        errorText,
      );
      return NextResponse.json(
        { error: "Failed to submit inquiry. Please try again later." },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Inquiry proxy error:", error);
    return NextResponse.json(
      { error: "Unable to send inquiry right now. Please try again shortly." },
      { status: 500 },
    );
  }
}