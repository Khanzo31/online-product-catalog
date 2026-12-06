// frontend/src/lib/seo.ts

export const SITE_URL = "https://www.alpialcanada.com";
export const SITE_NAME = "AlpialCanada";
export const BUSINESS_PHONE = "+1-613-302-0549";
export const BUSINESS_PHONE_DISPLAY = "613-302-0549";
export const BUSINESS_CITY = "Ottawa";
export const BUSINESS_REGION = "ON";
export const BUSINESS_COUNTRY = "CA";

export const DEFAULT_OG_IMAGE = {
  url: "/og-default.jpg",
  width: 1200,
  height: 630,
  alt: "AlpialCanada curated collection of diecast cars, antiques, and collectibles in Ottawa.",
} as const;

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

export function buildCategorySlug(categoryName: string): string {
  return slugify(categoryName);
}

export function getCategoryPath(categoryName: string): string {
  return `/collections/${buildCategorySlug(categoryName)}`;
}

export function buildProductSlug(name: string, documentId: string): string {
  const nameSlug = slugify(name || "");
  return nameSlug ? `${nameSlug}--${documentId}` : documentId;
}

export function extractDocumentId(slugOrId: string): string {
  const separatorIndex = slugOrId.lastIndexOf("--");
  if (separatorIndex !== -1) {
    return slugOrId.slice(separatorIndex + 2);
  }
  return slugOrId;
}

export function getProductPath(product: {
  Name?: string;
  documentId: string;
}): string {
  return `/products/${buildProductSlug(product.Name || "", product.documentId)}`;
}

export function formatCadPrice(price: number | null | undefined): string {
  const formatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
  });
  return `${formatter.format(price || 0)} CAD`;
}

export function stripMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return "";
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}