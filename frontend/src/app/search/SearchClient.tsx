// frontend/src/app/search/SearchClient.tsx
"use client";

import {
  useState,
  useEffect,
  useCallback,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ProductType } from "@/types";
import { getCategoryPath } from "@/lib/seo";
import { trackCatalogSearch } from "@/lib/analytics";

interface FilterContentProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
  minPrice: string;
  onMinPriceChange: (value: string) => void;
  maxPrice: string;
  onMaxPriceChange: (value: string) => void;
  productTypes: ProductType[];
  activeFiltersCount: number;
  onClearAll: () => void;
}

// Defined outside main component so React preserves input focus across re-renders
function FilterContent({
  searchTerm,
  onSearchChange,
  selectedType,
  onTypeChange,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  productTypes,
  activeFiltersCount,
  onClearAll,
}: FilterContentProps) {
  return (
    <>
      <div className="space-y-6">
        <div>
          <label
            htmlFor="search-keyword"
            className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2"
          >
            Keyword
          </label>
          <input
            type="text"
            id="search-keyword"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="e.g. 'Corgi', 'Ford GT', 'NASCAR'"
            className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-sm shadow-sm focus:ring-1 focus:ring-amber-600 focus:border-amber-600 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all"
          />
        </div>

        <div>
          <label
            htmlFor="product-type"
            className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2"
          >
            Category
          </label>
          <select
            id="product-type"
            value={selectedType}
            onChange={(e) => onTypeChange(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-stone-300 rounded-sm shadow-sm focus:ring-1 focus:ring-amber-600 focus:border-amber-600 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all"
          >
            <option value="">All Categories</option>
            {productTypes.map((type) => (
              <option key={type.documentId} value={type.documentId}>
                {type.Name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
            Price Range (CAD)
          </span>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="min-price" className="sr-only">
                Minimum Price
              </label>
              <input
                type="number"
                id="min-price"
                min={0}
                step="1"
                inputMode="numeric"
                value={minPrice}
                onChange={(e) => onMinPriceChange(e.target.value)}
                placeholder="Min $"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-sm shadow-sm focus:ring-1 focus:ring-amber-600 focus:border-amber-600 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all text-sm"
              />
            </div>
            <div>
              <label htmlFor="max-price" className="sr-only">
                Maximum Price
              </label>
              <input
                type="number"
                id="max-price"
                min={0}
                step="1"
                inputMode="numeric"
                value={maxPrice}
                onChange={(e) => onMaxPriceChange(e.target.value)}
                placeholder="Max $"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-sm shadow-sm focus:ring-1 focus:ring-amber-600 focus:border-amber-600 dark:bg-gray-700 dark:border-gray-600 dark:text-white transition-all text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {activeFiltersCount > 0 && (
        <button
          type="button"
          onClick={onClearAll}
          className="w-full text-center text-sm font-medium text-amber-700 hover:text-amber-900 dark:hover:text-amber-500 hover:underline transition-colors mt-6"
        >
          Clear All Filters
        </button>
      )}

      {productTypes.length > 0 && (
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-gray-700">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-3">
            Dedicated Collections
          </h3>
          <ul className="space-y-2 text-sm">
            {productTypes.map((type) => (
              <li key={type.documentId}>
                <Link
                  href={getCategoryPath(type.Name)}
                  className="text-gray-700 dark:text-gray-300 hover:text-amber-700 dark:hover:text-amber-500 hover:underline transition-colors"
                >
                  {type.Name} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

interface SearchClientProps {
  productTypes: ProductType[];
  initialQuery: string;
  initialType: string;
  initialMinPrice: string;
  initialMaxPrice: string;
  initialSort: string;
  totalItems: number;
  showingStart: number;
  showingEnd: number;
  children: ReactNode;
}

function buildSearchUrl(params: {
  q?: string;
  type?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
}): string {
  const searchParams = new URLSearchParams();
  const trimmedQ = params.q?.trim();
  const trimmedMin = params.minPrice?.trim();
  const trimmedMax = params.maxPrice?.trim();

  if (trimmedQ) searchParams.set("q", trimmedQ);
  if (params.type) searchParams.set("type", params.type);
  if (trimmedMin && !Number.isNaN(Number(trimmedMin)) && Number(trimmedMin) >= 0) {
    searchParams.set("minPrice", trimmedMin);
  }
  if (trimmedMax && !Number.isNaN(Number(trimmedMax)) && Number(trimmedMax) >= 0) {
    searchParams.set("maxPrice", trimmedMax);
  }
  if (params.sort && params.sort !== "createdAt:desc") {
    searchParams.set("sort", params.sort);
  }
  const qs = searchParams.toString();
  return qs ? `/search?${qs}` : "/search";
}

export default function SearchClient({
  productTypes,
  initialQuery,
  initialType,
  initialMinPrice,
  initialMaxPrice,
  initialSort,
  totalItems,
  showingStart,
  showingEnd,
  children,
}: SearchClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const [localSearch, setLocalSearch] = useState(initialQuery);
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);
  const [lastPushedQuery, setLastPushedQuery] = useState(initialQuery);

  const [localMinPrice, setLocalMinPrice] = useState(initialMinPrice);
  const [syncedMinPrice, setSyncedMinPrice] = useState(initialMinPrice);
  const [lastPushedMinPrice, setLastPushedMinPrice] = useState(initialMinPrice);

  const [localMaxPrice, setLocalMaxPrice] = useState(initialMaxPrice);
  const [syncedMaxPrice, setSyncedMaxPrice] = useState(initialMaxPrice);
  const [lastPushedMaxPrice, setLastPushedMaxPrice] = useState(initialMaxPrice);

  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    if (initialQuery !== lastPushedQuery) {
      setLocalSearch(initialQuery);
    }
  }

  if (initialMinPrice !== syncedMinPrice) {
    setSyncedMinPrice(initialMinPrice);
    if (initialMinPrice !== lastPushedMinPrice) {
      setLocalMinPrice(initialMinPrice);
    }
  }

  if (initialMaxPrice !== syncedMaxPrice) {
    setSyncedMaxPrice(initialMaxPrice);
    if (initialMaxPrice !== lastPushedMaxPrice) {
      setLocalMaxPrice(initialMaxPrice);
    }
  }

  const navigateWithParams = useCallback(
    (next: {
      q?: string;
      type?: string;
      minPrice?: string;
      maxPrice?: string;
      sort?: string;
    }) => {
      const targetUrl = buildSearchUrl(next);
      startTransition(() => {
        router.push(targetUrl, { scroll: false });
      });
    },
    [router],
  );

  // Debounce keyword & price inputs -> update URL
  useEffect(() => {
    const trimmedQ = localSearch.trim();
    const trimmedMin = localMinPrice.trim();
    const trimmedMax = localMaxPrice.trim();

    if (
      trimmedQ === initialQuery.trim() &&
      trimmedMin === initialMinPrice.trim() &&
      trimmedMax === initialMaxPrice.trim()
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setLastPushedQuery(trimmedQ);
      setLastPushedMinPrice(trimmedMin);
      setLastPushedMaxPrice(trimmedMax);

      if (trimmedQ && trimmedQ !== initialQuery.trim()) {
        trackCatalogSearch(trimmedQ);
      }

      navigateWithParams({
        q: trimmedQ,
        type: initialType,
        minPrice: trimmedMin,
        maxPrice: trimmedMax,
        sort: initialSort,
      });
    }, 550);

    return () => window.clearTimeout(timer);
  }, [
    localSearch,
    localMinPrice,
    localMaxPrice,
    initialQuery,
    initialMinPrice,
    initialMaxPrice,
    initialType,
    initialSort,
    navigateWithParams,
  ]);

  const handleTypeChange = (newType: string) => {
    navigateWithParams({
      q: localSearch,
      type: newType,
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
      sort: initialSort,
    });
  };

  const handleSortChange = (newSort: string) => {
    navigateWithParams({
      q: localSearch,
      type: initialType,
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
      sort: newSort,
    });
  };

  const handleClearSearch = () => {
    setLocalSearch("");
    setLastPushedQuery("");
    navigateWithParams({
      q: "",
      type: initialType,
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
      sort: initialSort,
    });
  };

  const handleClearType = () => {
    navigateWithParams({
      q: localSearch,
      type: "",
      minPrice: localMinPrice,
      maxPrice: localMaxPrice,
      sort: initialSort,
    });
  };

  const handleClearPrice = () => {
    setLocalMinPrice("");
    setLocalMaxPrice("");
    setLastPushedMinPrice("");
    setLastPushedMaxPrice("");
    navigateWithParams({
      q: localSearch,
      type: initialType,
      minPrice: "",
      maxPrice: "",
      sort: initialSort,
    });
  };

  const handleClearAll = () => {
    setLocalSearch("");
    setLastPushedQuery("");
    setLocalMinPrice("");
    setLastPushedMinPrice("");
    setLocalMaxPrice("");
    setLastPushedMaxPrice("");
    startTransition(() => {
      router.push("/search", { scroll: false });
    });
  };

  const selectedTypeName =
    productTypes.find((pt) => pt.documentId === initialType)?.Name || "";

  const activeFilters: { label: string; onClear: () => void }[] = [];
  if (initialQuery) {
    activeFilters.push({
      label: `Keyword: "${initialQuery}"`,
      onClear: handleClearSearch,
    });
  }
  if (initialType && selectedTypeName) {
    activeFilters.push({
      label: `Category: ${selectedTypeName}`,
      onClear: handleClearType,
    });
  }
  if (initialMinPrice || initialMaxPrice) {
    const priceLabel =
      initialMinPrice && initialMaxPrice
        ? `Price: $${initialMinPrice} – $${initialMaxPrice}`
        : initialMinPrice
          ? `Price: $${initialMinPrice}+`
          : `Price: Up to $${initialMaxPrice}`;
    activeFilters.push({
      label: priceLabel,
      onClear: handleClearPrice,
    });
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
      {/* Mobile Filter Toggle */}
      <div className="lg:hidden mb-2">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(true)}
          className="w-full flex items-center justify-center gap-2 bg-white dark:bg-gray-800 border border-stone-300 dark:border-gray-700 px-4 py-3 rounded-sm shadow-sm text-gray-800 dark:text-gray-100 font-serif tracking-wide hover:bg-stone-50 dark:hover:bg-gray-700 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-amber-700"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
            />
          </svg>
          Refine Collection
          {activeFilters.length > 0 && (
            <span className="ml-1 inline-flex items-center justify-center px-2 py-0.5 text-xs font-sans font-bold rounded-full bg-red-900 text-white">
              {activeFilters.length}
            </span>
          )}
        </button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-1">
        <div className="sticky top-36 bg-stone-50 dark:bg-gray-800 p-6 rounded-sm border border-stone-200 dark:border-gray-700 shadow-sm">
          <h2 className="text-lg font-serif font-semibold text-gray-900 dark:text-gray-100 border-b border-stone-200 dark:border-gray-600 pb-3 mb-6 tracking-wide uppercase">
            Refine Search
          </h2>
          <FilterContent
            searchTerm={localSearch}
            onSearchChange={setLocalSearch}
            selectedType={initialType}
            onTypeChange={handleTypeChange}
            minPrice={localMinPrice}
            onMinPriceChange={setLocalMinPrice}
            maxPrice={localMaxPrice}
            onMaxPriceChange={setLocalMaxPrice}
            productTypes={productTypes}
            activeFiltersCount={activeFilters.length}
            onClearAll={handleClearAll}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileFiltersOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-white dark:bg-gray-900 shadow-xl flex flex-col animate-slide-in-right">
            <div className="flex items-center justify-between p-6 border-b border-stone-200 dark:border-gray-700">
              <h2 className="text-xl font-serif font-semibold text-gray-900 dark:text-gray-100">
                Refine Search
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-500"
              >
                <span className="sr-only">Close</span>
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <FilterContent
                searchTerm={localSearch}
                onSearchChange={setLocalSearch}
                selectedType={initialType}
                onTypeChange={handleTypeChange}
                minPrice={localMinPrice}
                onMinPriceChange={setLocalMinPrice}
                maxPrice={localMaxPrice}
                onMaxPriceChange={setLocalMaxPrice}
                productTypes={productTypes}
                activeFiltersCount={activeFilters.length}
                onClearAll={handleClearAll}
              />
            </div>
            <div className="p-6 border-t border-stone-200 dark:border-gray-700">
              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(false)}
                className="w-full bg-red-900 text-white px-4 py-3 rounded-sm text-lg font-serif hover:bg-red-800 transition-colors"
              >
                View Results ({totalItems})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Column */}
      <div className="lg:col-span-3">
        {activeFilters.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2 items-center">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 mr-2">
              Active filters:
            </span>
            {activeFilters.map((filter) => (
              <span
                key={filter.label}
                className="inline-flex items-center gap-x-2 bg-stone-100 border border-stone-200 text-gray-800 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 text-sm px-3 py-1.5 rounded-full"
              >
                {filter.label}
                <button
                  type="button"
                  onClick={filter.onClear}
                  aria-label={`Remove filter: ${filter.label}`}
                  className="flex-shrink-0 h-4 w-4 rounded-full inline-flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-stone-200 dark:hover:bg-gray-600 transition-colors focus:outline-none"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {totalItems > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center mb-8 pb-4 border-b border-stone-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 sm:mb-0 font-serif italic">
              {isPending
                ? "Updating results..."
                : `Showing ${showingStart}–${showingEnd} of ${totalItems} item${
                    totalItems === 1 ? "" : "s"
                  }`}
            </p>
            <div className="flex items-center">
              <label htmlFor="sort-by" className="sr-only">
                Sort by
              </label>
              <span className="text-sm text-gray-500 mr-3">Sort by:</span>
              <select
                id="sort-by"
                value={initialSort}
                onChange={(e) => handleSortChange(e.target.value)}
                className="block w-48 pl-3 pr-8 py-2 text-sm bg-white border border-stone-300 focus:outline-none focus:ring-amber-600 focus:border-amber-600 rounded-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="createdAt:desc">Latest Arrivals</option>
                <option value="Price:asc">Price: Low to High</option>
                <option value="Price:desc">Price: High to Low</option>
                <option value="Name:asc">Name: A to Z</option>
                <option value="Name:desc">Name: Z to A</option>
              </select>
            </div>
          </div>
        )}

        <div
          className={`transition-opacity duration-200 ${
            isPending ? "opacity-60" : "opacity-100"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}