// frontend/src/app/sitemap.ts
import type { MetadataRoute } from "next";
import { SITE_URL, getCategoryPath, getProductPath } from "@/lib/seo";
import { fetchAllFromStrapi, getProductTypes } from "@/lib/strapi";

export const revalidate = 3600;

interface ProductSitemapItem {
  documentId: string;
  Name: string;
  updatedAt: string;
}

interface PageSitemapItem {
  Slug: string;
  updatedAt: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [rawProducts, rawPages, productTypes] = await Promise.all([
    fetchAllFromStrapi<ProductSitemapItem>(
      "products",
      ["documentId", "Name", "updatedAt"],
      3600,
    ),
    fetchAllFromStrapi<PageSitemapItem>("pages", ["Slug", "updatedAt"], 3600),
    getProductTypes(),
  ]);

  const seenProductIds = new Set<string>();
  const productEntries: MetadataRoute.Sitemap = [];

  for (const product of rawProducts) {
    if (!product.documentId || seenProductIds.has(product.documentId)) {
      continue;
    }
    seenProductIds.add(product.documentId);
    productEntries.push({
      url: `${SITE_URL}${getProductPath(product)}`,
      lastModified: product.updatedAt
        ? new Date(product.updatedAt)
        : new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    });
  }

  const latestUpdate = productEntries[0]?.lastModified ?? new Date();

  const seenCategories = new Set<string>();
  const categoryEntries: MetadataRoute.Sitemap = [];

  for (const type of productTypes) {
    if (!type.Name) continue;
    const categoryPath = getCategoryPath(type.Name);
    if (seenCategories.has(categoryPath)) continue;
    seenCategories.add(categoryPath);
    categoryEntries.push({
      url: `${SITE_URL}${categoryPath}`,
      lastModified: latestUpdate,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }

  const seenPageSlugs = new Set<string>();
  const pageEntries: MetadataRoute.Sitemap = [];

  for (const page of rawPages) {
    if (!page.Slug || seenPageSlugs.has(page.Slug)) {
      continue;
    }
    seenPageSlugs.add(page.Slug);
    pageEntries.push({
      url: `${SITE_URL}/${page.Slug}`,
      lastModified: page.updatedAt ? new Date(page.updatedAt) : new Date(),
      changeFrequency: "yearly",
      priority: 0.6,
    });
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: latestUpdate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/search`,
      lastModified: latestUpdate,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  return [
    ...staticRoutes,
    ...categoryEntries,
    ...pageEntries,
    ...productEntries,
  ];
}