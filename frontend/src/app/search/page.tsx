// frontend/src/app/search/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/app/components/ProductCard";
import RecentlyViewed from "@/app/components/RecentlyViewed";
import SearchClient from "./SearchClient";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  getCategoryPath,
  getProductPath,
} from "@/lib/seo";
import {
  getProductTypes,
  getProductsPage,
  getStrapiMediaUrl,
  sanitizeSort,
} from "@/lib/strapi";

const PAGE_SIZE = 12;

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
    type?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    page?: string;
  }>;
};

function parseOptionalPrice(raw?: string): number | undefined {
  if (!raw?.trim()) return undefined;
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = (params.q || "").trim();
  const type = (params.type || "").trim();
  const minPrice = parseOptionalPrice(params.minPrice);
  const maxPrice = parseOptionalPrice(params.maxPrice);
  const sort = params.sort || "";
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);

  const hasDynamicFilters = Boolean(
    query ||
      type ||
      minPrice !== undefined ||
      maxPrice !== undefined ||
      (sort && sort !== "createdAt:desc"),
  );

  const title = query
    ? `Search: "${query}"`
    : page > 1
      ? `Browse Collection — Page ${page}`
      : "Browse Diecast Cars, Antiques & Collectibles";

  const description =
    "Search and browse our Ottawa catalog of diecast model cars, vintage toys, antiques, and rare collectibles available for local pickup at AlpialCanada.";

  const canonicalPath =
    !hasDynamicFilters && page > 1 ? `/search?page=${page}` : "/search";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    robots: hasDynamicFilters
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      locale: "en_CA",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

function buildPaginationUrl(options: {
  q: string;
  type: string;
  minPrice: string;
  maxPrice: string;
  sort: string;
  page: number;
}): string {
  const params = new URLSearchParams();
  if (options.q) params.set("q", options.q);
  if (options.type) params.set("type", options.type);
  if (options.minPrice) params.set("minPrice", options.minPrice);
  if (options.maxPrice) params.set("maxPrice", options.maxPrice);
  if (options.sort && options.sort !== "createdAt:desc") {
    params.set("sort", options.sort);
  }
  if (options.page > 1) params.set("page", String(options.page));
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolved = await searchParams;
  const q = (resolved.q || "").trim();
  const type = (resolved.type || "").trim();
  const minPriceNum = parseOptionalPrice(resolved.minPrice);
  const maxPriceNum = parseOptionalPrice(resolved.maxPrice);
  const minPriceStr = minPriceNum !== undefined ? String(minPriceNum) : "";
  const maxPriceStr = maxPriceNum !== undefined ? String(maxPriceNum) : "";
  const sort = sanitizeSort(resolved.sort);
  const page = Math.max(1, Number.parseInt(resolved.page || "1", 10) || 1);

  const [productTypes, { products, pagination }] = await Promise.all([
    getProductTypes(),
    getProductsPage({
      query: q || undefined,
      categoryDocumentId: type || undefined,
      minPrice: minPriceNum,
      maxPrice: maxPriceNum,
      sort,
      page,
      pageSize: PAGE_SIZE,
      revalidate: 60,
    }),
  ]);

  const showingStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const showingEnd = Math.min(
    pagination.page * pagination.pageSize,
    pagination.total,
  );

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Browse Collection",
        item: `${SITE_URL}/search`,
      },
    ],
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "AlpialCanada Catalog",
    url: `${SITE_URL}${buildPaginationUrl({
      q: "",
      type: "",
      minPrice: "",
      maxPrice: "",
      sort: "createdAt:desc",
      page,
    })}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: pagination.total,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: (pagination.page - 1) * pagination.pageSize + index + 1,
        url: `${SITE_URL}${getProductPath(product)}`,
        name: product.Name,
        image: getStrapiMediaUrl(product.Images?.[0]?.url) || undefined,
      })),
    },
  };

  const pageNumbers = Array.from(
    { length: pagination.pageCount },
    (_, i) => i + 1,
  );

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />

      <header className="text-center mb-8">
        <h1 className="font-serif text-3xl md:text-4xl font-bold text-gray-800 dark:text-gray-200 tracking-tight">
          Browse Collection
        </h1>
        <p className="mt-2 text-sm md:text-base text-gray-500 dark:text-gray-400 font-light">
          Curated diecast models, antiques &amp; collectibles available for
          local pickup in Ottawa.
        </p>

        {productTypes.length > 0 && (
          <nav
            aria-label="Browse categories"
            className="mt-6 flex flex-wrap justify-center gap-2"
          >
            {productTypes.map((pt) => (
              <Link
                key={pt.documentId}
                href={getCategoryPath(pt.Name)}
                className="px-3.5 py-1.5 text-xs sm:text-sm rounded-sm border border-stone-300 bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
              >
                {pt.Name}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <SearchClient
        productTypes={productTypes}
        initialQuery={q}
        initialType={type}
        initialMinPrice={minPriceStr}
        initialMaxPrice={maxPriceStr}
        initialSort={sort}
        totalItems={pagination.total}
        showingStart={showingStart}
        showingEnd={showingEnd}
      >
        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3 animate-fade-in-up">
              {products.map((product) => (
                <ProductCard key={product.documentId} product={product} />
              ))}
            </div>

            {pagination.pageCount > 1 && (
              <nav
                aria-label="Catalog pagination"
                className="mt-14 flex flex-wrap items-center justify-center gap-2"
              >
                {pagination.page > 1 && (
                  <Link
                    href={buildPaginationUrl({
                      q,
                      type,
                      minPrice: minPriceStr,
                      maxPrice: maxPriceStr,
                      sort,
                      page: pagination.page - 1,
                    })}
                    className="px-4 py-2 text-sm border border-stone-300 rounded-sm bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
                  >
                    ← Previous
                  </Link>
                )}

                {pageNumbers.map((num) => (
                  <Link
                    key={num}
                    href={buildPaginationUrl({
                      q,
                      type,
                      minPrice: minPriceStr,
                      maxPrice: maxPriceStr,
                      sort,
                      page: num,
                    })}
                    aria-current={num === pagination.page ? "page" : undefined}
                    className={`px-3.5 py-2 text-sm border rounded-sm transition-colors ${
                      num === pagination.page
                        ? "bg-red-900 text-white border-red-900 font-semibold"
                        : "bg-white text-gray-700 border-stone-300 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {num}
                  </Link>
                ))}

                {pagination.page < pagination.pageCount && (
                  <Link
                    href={buildPaginationUrl({
                      q,
                      type,
                      minPrice: minPriceStr,
                      maxPrice: maxPriceStr,
                      sort,
                      page: pagination.page + 1,
                    })}
                    className="px-4 py-2 text-sm border border-stone-300 rounded-sm bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
                  >
                    Next →
                  </Link>
                )}
              </nav>
            )}
          </>
        ) : (
          <div className="space-y-12">
            <div className="text-center py-16 border border-stone-200 bg-stone-50 dark:bg-gray-800 dark:border-gray-700 rounded-sm">
              <h2 className="font-serif text-xl text-gray-800 dark:text-gray-200 mb-2">
                No Products Found
              </h2>
              <p className="text-gray-500 dark:text-gray-400 font-light">
                We couldn&apos;t find any items matching your criteria.
              </p>
              <Link
                href="/search"
                className="mt-6 inline-block text-amber-700 hover:underline font-medium"
              >
                Clear all filters
              </Link>
            </div>
            <RecentlyViewed />
          </div>
        )}
      </SearchClient>
    </div>
  );
}