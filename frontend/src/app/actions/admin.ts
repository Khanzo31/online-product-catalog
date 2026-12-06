// frontend/src/app/actions/admin.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearAdminSessionCookie,
  isAdminAuthenticated,
} from "@/lib/adminAuth";
import { STRAPI_URL } from "@/lib/strapi";

const SAFE_DOCUMENT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export async function deleteProduct(documentId: string) {
  if (!(await isAdminAuthenticated())) {
    return { success: false, message: "Unauthorized" };
  }

  if (!SAFE_DOCUMENT_ID_REGEX.test(documentId)) {
    return { success: false, message: "Invalid product identifier" };
  }

  const apiToken = process.env.STRAPI_API_TOKEN;
  if (!apiToken) {
    console.error("STRAPI_API_TOKEN is not configured.");
    return { success: false, message: "Server configuration error" };
  }

  try {
    const res = await fetch(
      `${STRAPI_URL}/api/products/${encodeURIComponent(documentId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${apiToken}`,
        },
        cache: "no-store",
      },
    );

    if (!res.ok) {
      console.error(`Strapi delete failed: HTTP ${res.status}`);
      return { success: false, message: "Failed to delete product" };
    }

    // Immediately invalidate cached public views & sitemap
    revalidatePath("/");
    revalidatePath("/search");
    revalidatePath("/sitemap.xml");
    revalidatePath("/collections/[category]", "page");
    revalidatePath("/products/[slug]", "page");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (error) {
    console.error("Delete Product Error:", error);
    return { success: false, message: "Failed to delete product" };
  }
}

export async function logoutAdmin() {
  await clearAdminSessionCookie();
  redirect("/");
}