// frontend/src/app/products/[slug]/not-found.tsx
import Link from "next/link";
import ProductCard from "@/app/components/ProductCard";
import { getCategoryPath } from "@/lib/seo";
import { getFeaturedProducts, getProductTypes } from "@/lib/strapi";

export default async function ProductNotFound() {
  const [availableProducts, productTypes] = await Promise.all([
    getFeaturedProducts(4),
    getProductTypes(),
  ]);

  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto text-center pb-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 mb-3">
          Listing Unavailable
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100">
          This Item Is No Longer Available
        </h1>
        <p className="mt-4 text-base sm:text-lg text-gray-600 dark:text-gray-400 font-light">
          This listing has likely been sold or removed from our Ottawa catalog.
          Explore our currently available diecast models, antiques, and
          collectibles below.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/search"
            className="px-8 py-3 rounded-sm bg-red-900 text-white font-serif tracking-wide hover:bg-red-800 transition-colors shadow-md"
          >
            Browse All Available Items
          </Link>
          <Link
            href="/"
            className="px-8 py-3 rounded-sm bg-white dark:bg-gray-800 border border-stone-300 dark:border-gray-700 text-gray-800 dark:text-gray-200 hover:bg-stone-50 dark:hover:bg-gray-700 transition-colors"
          >
            Return Home
          </Link>
        </div>

        {productTypes.length > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {productTypes.map((type) => (
              <Link
                key={type.documentId}
                href={getCategoryPath(type.Name)}
                className="px-4 py-1.5 text-sm rounded-sm border border-stone-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-amber-700 hover:text-amber-700 transition-colors"
              >
                {type.Name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {availableProducts.length > 0 && (
        <section className="py-14 border-t border-stone-200 dark:border-gray-800">
          <h2 className="font-serif text-2xl font-bold text-center text-gray-900 dark:text-gray-100 mb-10">
            Available Now in Our Collection
          </h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {availableProducts.map((product) => (
              <ProductCard key={product.documentId} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}