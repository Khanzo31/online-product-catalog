// frontend/src/app/collections/[category]/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/app/components/ProductCard";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  buildCategorySlug,
  getCategoryPath,
  getProductPath,
} from "@/lib/seo";
import {
  getProductTypeBySlug,
  getProductTypes,
  getProductsPage,
  getStrapiMediaUrl,
  sanitizeSort,
} from "@/lib/strapi";

export const revalidate = 300;

const PAGE_SIZE = 12;

interface CategoryCopy {
  heading: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
}

const CATEGORY_SEO_COPY: Record<string, CategoryCopy> = {
  diecast: {
    heading: "Diecast Cars & Scale Models",
    metaTitle: "Diecast Cars & Scale Models in Ottawa",
    metaDescription:
      "Shop vintage and collectible diecast cars, Corgi trucks, NASCAR models, Matchbox, and 1:18 & 1:12 scale replicas in Ottawa. Available for local pickup at AlpialCanada.",
    intro:
      "Explore our Ottawa selection of collectible diecast cars, classic trucks, NASCAR editions, Corgi models, and vintage scale replicas—curated and available for local pickup.",
  },
  antiques: {
    heading: "Antiques & Vintage Finds",
    metaTitle: "Antiques & Vintage Collectibles in Ottawa",
    metaDescription:
      "Browse unique antiques, timeless vintage pieces, and historic finds available for local pickup in Ottawa at AlpialCanada.",
    intro:
      "Discover authentic antiques and vintage pieces with character and history, carefully curated and available for local pickup in Ottawa.",
  },
  collectibles: {
    heading: "Rare Collectibles & Memorabilia",
    metaTitle: "Rare Collectibles & Memorabilia in Ottawa",
    metaDescription:
      "Find rare collectibles, vintage toys, nostalgic memorabilia, and limited-edition pieces in Ottawa at AlpialCanada.",
    intro:
      "Browse unique collectibles, classic memorabilia, and nostalgic finds curated for collectors in Ottawa and beyond.",
  },
  cultural: {
    heading: "Cultural & Heritage Collectibles",
    metaTitle: "Cultural & Heritage Collectibles in Ottawa",
    metaDescription:
      "Explore distinctive cultural pieces, vintage decor, and heritage collectibles available for local pickup in Ottawa at AlpialCanada.",
    intro:
      "A curated selection of distinctive cultural artifacts, craftsmanship, and heritage collectibles available in Ottawa.",
  },
  other: {
    heading: "Unique & Eclectic Finds",
    metaTitle: "Unique Vintage & Eclectic Finds in Ottawa",
    metaDescription:
      "Browse eclectic vintage items, curiosities, and specialty collectibles available in Ottawa at AlpialCanada.",
    intro:
      "Curiosities, vintage specialties, and eclectic treasures curated for collectors in Ottawa.",
  },
};

function getCategoryCopy(categoryName: string): CategoryCopy {
  const slug = buildCategorySlug(categoryName);
  if (CATEGORY_SEO_COPY[slug]) {
    return CATEGORY_SEO_COPY[slug];
  }
  return {
    heading: `${categoryName} Collection`,
    metaTitle: `${categoryName} in Ottawa`,
    metaDescription: `Browse our curated Ottawa collection of ${categoryName.toLowerCase()} available for local pickup at ${SITE_NAME}.`,
    intro: `Explore our curated ${categoryName.toLowerCase()} pieces, available for local pickup in Ottawa.`,
  };
}

const SORT_LABELS: { value: string; label: string }[] = [
  { value: "createdAt:desc", label: "Latest Arrivals" },
  { value: "Price:asc", label: "Price: Low to High" },
  { value: "Price:desc", label: "Price: High to Low" },
  { value: "Name:asc", label: "Name: A–Z" },
];

type CollectionPageProps = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
};

export async function generateStaticParams() {
  const types = await getProductTypes();
  return types.map((type) => ({
    category: buildCategorySlug(type.Name),
  }));
}

export async function generateMetadata({
  params,
  searchParams,
}: CollectionPageProps): Promise<Metadata> {
  const { category } = await params;
  const resolvedSearch = await searchParams;
  const productType = await getProductTypeBySlug(category);

  if (!productType) {
    return {
      title: "Collection Not Found",
      robots: { index: false, follow: false },
    };
  }

  const copy = getCategoryCopy(productType.Name);
  const page = Math.max(1, Number.parseInt(resolvedSearch.page || "1", 10) || 1);
  const canonicalPath =
    page > 1 ? `/collections/${category}?page=${page}` : `/collections/${category}`;
  const title = page > 1 ? `${copy.metaTitle} — Page ${page}` : copy.metaTitle;

  return {
    title,
    description: copy.metaDescription,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description: copy.metaDescription,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      locale: "en_CA",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description: copy.metaDescription,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

function buildCollectionUrl(
  categorySlug: string,
  page: number,
  sort: string,
): string {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (sort && sort !== "createdAt:desc") params.set("sort", sort);
  const qs = params.toString();
  return qs ? `/collections/${categorySlug}?${qs}` : `/collections/${categorySlug}`;
}

export default async function CollectionPage({
  params,
  searchParams,
}: CollectionPageProps) {
  const { category } = await params;
  const resolvedSearch = await searchParams;

  const [allTypes, productType] = await Promise.all([
    getProductTypes(),
    getProductTypeBySlug(category),
  ]);

  if (!productType) {
    notFound();
  }

  const page = Math.max(1, Number.parseInt(resolvedSearch.page || "1", 10) || 1);
  const sort = sanitizeSort(resolvedSearch.sort);

  const { products, pagination } = await getProductsPage({
    categoryDocumentId: productType.documentId,
    page,
    pageSize: PAGE_SIZE,
    sort,
  });

  const copy = getCategoryCopy(productType.Name);
  const collectionSlug = buildCategorySlug(productType.Name);
  const pageUrl = `${SITE_URL}${buildCollectionUrl(collectionSlug, page, "createdAt:desc")}`;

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
      {
        "@type": "ListItem",
        position: 3,
        name: productType.Name,
        item: `${SITE_URL}/collections/${collectionSlug}`,
      },
    ],
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy.heading,
    description: copy.metaDescription,
    url: pageUrl,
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

      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex items-center space-x-2 text-sm text-gray-500">
          <li>
            <Link href="/" className="hover:text-amber-700 transition-colors">
              Home
            </Link>
          </li>
          <li>
            <span className="text-gray-300">/</span>
          </li>
          <li>
            <Link
              href="/search"
              className="hover:text-amber-700 transition-colors"
            >
              Collection
            </Link>
          </li>
          <li>
            <span className="text-gray-300">/</span>
          </li>
          <li>
            <span
              aria-current="page"
              className="font-medium text-gray-900 dark:text-gray-100"
            >
              {productType.Name}
            </span>
          </li>
        </ol>
      </nav>

      <header className="text-center max-w-3xl mx-auto mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 mb-2">
          Ottawa Local Pickup • Curated Catalog
        </p>
        <h1 className="font-serif text-3xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
          {copy.heading}
        </h1>
        <p className="mt-4 text-base md:text-lg text-gray-600 dark:text-gray-400 font-light leading-relaxed">
          {copy.intro}
        </p>
      </header>

      <nav
        aria-label="Browse by category"
        className="flex flex-wrap justify-center gap-2 mb-10"
      >
        <Link
          href="/search"
          className="px-4 py-2 text-sm rounded-sm border border-stone-300 bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
        >
          All Items
        </Link>
        {allTypes.map((type) => {
          const isCurrent = type.documentId === productType.documentId;
          return (
            <Link
              key={type.documentId}
              href={getCategoryPath(type.Name)}
              aria-current={isCurrent ? "page" : undefined}
              className={`px-4 py-2 text-sm rounded-sm border transition-colors ${
                isCurrent
                  ? "bg-red-900 text-white border-red-900 font-medium shadow-sm"
                  : "bg-white text-gray-700 border-stone-300 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
              }`}
            >
              {type.Name}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8 pb-4 border-b border-stone-200 dark:border-gray-700">
        <p className="text-sm text-gray-600 dark:text-gray-400 font-serif italic">
          {pagination.total === 0
            ? `No items currently listed in ${productType.Name}`
            : `Showing ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(
                pagination.page * pagination.pageSize,
                pagination.total,
              )} of ${pagination.total} ${productType.Name.toLowerCase()} item${
                pagination.total === 1 ? "" : "s"
              }`}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="text-gray-500 mr-1">Sort:</span>
          {SORT_LABELS.map((option) => {
            const active = sort === option.value;
            return (
              <Link
                key={option.value}
                href={buildCollectionUrl(collectionSlug, 1, option.value)}
                rel="nofollow"
                className={`px-3 py-1.5 rounded-sm border transition-colors ${
                  active
                    ? "bg-stone-900 text-white border-stone-900 dark:bg-amber-700 dark:border-amber-700"
                    : "bg-white text-gray-700 border-stone-300 hover:border-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
                }`}
              >
                {option.label}
              </Link>
            );
          })}
        </div>
      </div>

      {products.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-fade-in-up">
            {products.map((product) => (
              <ProductCard key={product.documentId} product={product} />
            ))}
          </div>

          {pagination.pageCount > 1 && (
            <nav
              aria-label="Collection pagination"
              className="mt-14 flex flex-wrap items-center justify-center gap-2"
            >
              {pagination.page > 1 && (
                <Link
                  href={buildCollectionUrl(
                    collectionSlug,
                    pagination.page - 1,
                    sort,
                  )}
                  className="px-4 py-2 text-sm border border-stone-300 rounded-sm bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
                >
                  ← Previous
                </Link>
              )}

              {pageNumbers.map((num) => (
                <Link
                  key={num}
                  href={buildCollectionUrl(collectionSlug, num, sort)}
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
                  href={buildCollectionUrl(
                    collectionSlug,
                    pagination.page + 1,
                    sort,
                  )}
                  className="px-4 py-2 text-sm border border-stone-300 rounded-sm bg-white text-gray-700 hover:border-amber-700 hover:text-amber-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200 transition-colors"
                >
                  Next →
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <div className="text-center py-16 border border-stone-200 bg-stone-50 dark:bg-gray-800 dark:border-gray-700 rounded-sm">
          <h2 className="font-serif text-xl text-gray-800 dark:text-gray-200 mb-2">
            No items currently listed in {productType.Name}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 font-light mb-6">
            Check back soon or explore the rest of our Ottawa collection.
          </p>
          <Link
            href="/search"
            className="inline-block bg-red-900 text-white px-6 py-3 rounded-sm font-serif hover:bg-red-800 transition-colors"
          >
            Browse Full Collection
          </Link>
        </div>
      )}
    </div>
  );
}