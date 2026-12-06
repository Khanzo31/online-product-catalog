// frontend/src/lib/strapi.ts
import type { Product, ProductType, StrapiApiResponse } from "@/types";
import { buildCategorySlug } from "@/lib/seo";

export const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_API_URL || "http://127.0.0.1:1337";

export const ALLOWED_SORTS = [
  "createdAt:desc",
  "Price:asc",
  "Price:desc",
  "Name:asc",
  "Name:desc",
] as const;

export type ProductSortOption = (typeof ALLOWED_SORTS)[number];

export function sanitizeSort(sort?: string | null): ProductSortOption {
  if (sort && (ALLOWED_SORTS as readonly string[]).includes(sort)) {
    return sort as ProductSortOption;
  }
  return "createdAt:desc";
}

export function getStrapiMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith("http") ? url : `${STRAPI_URL}${url}`;
}

export async function getProductTypes(): Promise<ProductType[]> {
  try {
    const res = await fetch(
      `${STRAPI_URL}/api/product-types?sort=Name:asc&pagination[pageSize]=100`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return [];
    const payload: StrapiApiResponse<ProductType> = await res.json();
    return payload.data ?? [];
  } catch (error) {
    console.error("Failed to fetch product types:", error);
    return [];
  }
}

export async function getProductTypeBySlug(
  categorySlug: string,
): Promise<ProductType | null> {
  const normalized = categorySlug.toLowerCase();
  const types = await getProductTypes();
  return types.find((t) => buildCategorySlug(t.Name) === normalized) ?? null;
}

export interface ProductsPageOptions {
  query?: string;
  categoryDocumentId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  pageSize?: number;
  revalidate?: number;
}

export interface ProductsPageResult {
  products: Product[];
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    total: number;
  };
}

export async function getProductsPage(
  options: ProductsPageOptions = {},
): Promise<ProductsPageResult> {
  const page = Math.max(1, Math.floor(options.page || 1));
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(options.pageSize || 12)),
  );
  const sort = sanitizeSort(options.sort);
  const revalidate = options.revalidate ?? 300;

  const params = new URLSearchParams({
    populate: "*",
    "pagination[page]": String(page),
    "pagination[pageSize]": String(pageSize),
    sort,
  });

  if (options.query?.trim()) {
    const term = options.query.trim();
    params.append("filters[$or][0][Name][$containsi]", term);
    params.append("filters[$or][1][Description][$containsi]", term);
  }

  if (options.categoryDocumentId) {
    params.append(
      "filters[Product][documentId][$eq]",
      options.categoryDocumentId,
    );
  }

  if (
    typeof options.minPrice === "number" &&
    Number.isFinite(options.minPrice) &&
    options.minPrice >= 0
  ) {
    params.append("filters[Price][$gte]", String(options.minPrice));
  }

  if (
    typeof options.maxPrice === "number" &&
    Number.isFinite(options.maxPrice) &&
    options.maxPrice >= 0
  ) {
    params.append("filters[Price][$lte]", String(options.maxPrice));
  }

  try {
    const res = await fetch(`${STRAPI_URL}/api/products?${params.toString()}`, {
      next: { revalidate },
    });

    if (!res.ok) {
      console.error(`Failed to fetch products page: HTTP ${res.status}`);
      return {
        products: [],
        pagination: { page, pageSize, pageCount: 1, total: 0 },
      };
    }

    const payload: StrapiApiResponse<Product> = await res.json();
    return {
      products: payload.data ?? [],
      pagination: payload.meta?.pagination ?? {
        page,
        pageSize,
        pageCount: 1,
        total: payload.data?.length ?? 0,
      },
    };
  } catch (error) {
    console.error("Failed to fetch products page:", error);
    return {
      products: [],
      pagination: { page, pageSize, pageCount: 1, total: 0 },
    };
  }
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  try {
    const res = await fetch(
      `${STRAPI_URL}/api/products?sort=updatedAt:desc&pagination[limit]=${limit}&populate=*`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return [];
    const payload: StrapiApiResponse<Product> = await res.json();
    return payload.data ?? [];
  } catch (error) {
    console.error("Failed to fetch featured products:", error);
    return [];
  }
}

export async function getProductByDocumentId(
  documentId: string,
): Promise<Product | null> {
  try {
    const res = await fetch(
      `${STRAPI_URL}/api/products?filters[documentId][$eq]=${encodeURIComponent(
        documentId,
      )}&populate=*`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return null;
    const payload: StrapiApiResponse<Product> = await res.json();
    return payload.data?.[0] ?? null;
  } catch (error) {
    console.error("Failed to fetch product by documentId:", error);
    return null;
  }
}

export async function getRelatedProducts(
  categoryDocumentId: string,
  excludeDocumentId: string,
  limit = 4,
): Promise<Product[]> {
  const params = new URLSearchParams({
    "filters[Product][documentId][$eq]": categoryDocumentId,
    "filters[documentId][$ne]": excludeDocumentId,
    "pagination[limit]": String(limit),
    populate: "*",
  });

  try {
    const res = await fetch(`${STRAPI_URL}/api/products?${params.toString()}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const payload: StrapiApiResponse<Product> = await res.json();
    return payload.data ?? [];
  } catch (error) {
    console.error("Failed to fetch related products:", error);
    return [];
  }
}

export async function fetchAllFromStrapi<T>(
  endpoint: string,
  fields: string[],
  revalidate = 3600,
): Promise<T[]> {
  const allItems: T[] = [];
  let currentPage = 1;
  let totalPages = 1;
  const pageSize = 100;
  const maxPagesGuard = 100;

  try {
    while (currentPage <= totalPages && currentPage <= maxPagesGuard) {
      const params = new URLSearchParams({
        "pagination[page]": String(currentPage),
        "pagination[pageSize]": String(pageSize),
        sort: "updatedAt:desc",
      });

      fields.forEach((field, index) => {
        params.append(`fields[${index}]`, field);
      });

      const res = await fetch(
        `${STRAPI_URL}/api/${endpoint}?${params.toString()}`,
        { next: { revalidate } },
      );

      if (!res.ok) {
        console.error(
          `Strapi paginated fetch failed for "${endpoint}" (page ${currentPage}): HTTP ${res.status}`,
        );
        break;
      }

      const payload: StrapiApiResponse<T> = await res.json();
      allItems.push(...(payload.data ?? []));
      totalPages = payload.meta?.pagination?.pageCount ?? 1;
      currentPage += 1;
    }
  } catch (error) {
    console.error(`Strapi paginated fetch error for "${endpoint}":`, error);
  }

  return allItems;
}