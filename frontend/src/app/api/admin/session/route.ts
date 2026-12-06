// frontend/src/app/api/admin/session/route.ts
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const isAdmin = await isAdminAuthenticated();

  return NextResponse.json(
    { isAdmin },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
}