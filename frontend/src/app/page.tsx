// frontend/src/app/page.tsx
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ProductCard from "@/app/components/ProductCard";
import { getCategoryPath } from "@/lib/seo";
import { getFeaturedProducts, getProductTypes } from "@/lib/strapi";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const [featuredProducts, productTypes] = await Promise.all([
    getFeaturedProducts(4),
    getProductTypes(),
  ]);

  const images = [
    {
      src: "/product-collage-1.webp",
      alt: "A collage of collectible diecast cars in Ottawa, including NASCAR and Volkswagen models.",
    },
    {
      src: "/product-collage-2.webp",
      alt: "A collage of vintage collectibles, toy trucks, Ontario license plates, and themed diecast cars.",
    },
    {
      src: "/product-collage-3.webp",
      alt: "A collage featuring NASCAR memorabilia, collectible pipes, and vintage Matchbox cars.",
    },
    {
      src: "/product-collage-4.webp",
      alt: "A diverse collage of diecast scale models, vintage toys, and collector items.",
    },
  ];

  return (
    <main className="container mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 mb-3">
          Ottawa, Canada • Local Pickup Available
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-gray-900 dark:text-gray-100 tracking-tight">
          Diecast Cars, Antiques &amp; Collectibles in Ottawa
        </h1>
        <p className="mt-4 text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto font-light">
          Explore AlpialCanada&apos;s curated catalog of vintage diecast model
          cars, Corgi trucks, NASCAR memorabilia, antiques, and rare
          collectibles.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 animate-fade-in-up">
        {images.map((image, index) => (
          <div
            key={image.src}
            className="overflow-hidden rounded-sm shadow-lg border border-stone-200 dark:border-gray-700"
          >
            <Image
              src={image.src}
              alt={image.alt}
              width={500}
              height={500}
              className="h-full w-full object-cover object-center hover:scale-105 transition-transform duration-700"
              priority={index < 2}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          </div>
        ))}
      </div>

      <div className="text-center my-16">
        <Link
          href="/search"
          className="inline-block bg-red-900 text-white px-10 py-4 rounded-sm text-xl font-serif tracking-wide hover:bg-red-800 transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
        >
          Browse Full Collection
        </Link>
      </div>

      {/* Crawlable Category Collection Strip */}
      {productTypes.length > 0 && (
        <section className="py-16 border-t border-stone-200 dark:border-gray-800">
          <div className="max-w-7xl mx-auto text-center">
            <h2 className="font-serif text-3xl font-bold text-gray-900 dark:text-gray-100">
              Explore by Collection
            </h2>
            <p className="mt-3 text-base sm:text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto font-light">
              Jump straight to the pieces you collect most.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              {productTypes.map((type) => (
                <Link
                  key={type.documentId}
                  href={getCategoryPath(type.Name)}
                  className="group min-w-[160px] px-6 py-5 rounded-sm border border-stone-200 bg-white dark:bg-gray-800 dark:border-gray-700 shadow-sm hover:border-amber-700 hover:shadow-md transition-all"
                >
                  <span className="block font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 group-hover:text-amber-700 transition-colors">
                    {type.Name}
                  </span>
                  <span className="mt-1 block text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
                    View Collection →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {featuredProducts.length > 0 && (
        <section className="py-16 border-t border-stone-200 dark:border-gray-800">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 text-center">
            <h2 className="font-serif text-3xl font-bold text-gray-900 dark:text-gray-100">
              Featured Acquisitions
            </h2>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto font-light">
              Highlights from our latest arrivals.
            </p>
            <div className="mt-12 grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
              {featuredProducts.map((product) => (
                <ProductCard key={product.documentId} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="mt-8 py-20 bg-stone-50 dark:bg-gray-800/50 rounded-sm border border-stone-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-serif text-3xl font-bold text-gray-900 dark:text-gray-100">
            A Passion for Collecting in Ottawa
          </h2>
          <div className="prose prose-lg mx-auto mt-8 dark:prose-invert text-gray-600 dark:text-gray-300 font-light leading-relaxed">
            <p>
              At AlpialCanada, we believe that every object has a story. Our
              Ottawa catalog reflects a lifelong passion for uncovering vintage
              diecast model cars, classic Corgi and Matchbox toys, NASCAR
              memorabilia, cultural pieces, and rare antiques.
            </p>
            <p>
              Each listing is carefully curated and available for convenient
              local pickup in Ottawa, Canada. Browse the full catalog online,
              save your favorites, and reach out directly on any item you would
              like to inspect or reserve.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}