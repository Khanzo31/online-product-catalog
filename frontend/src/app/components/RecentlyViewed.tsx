// frontend/src/app/components/RecentlyViewed.tsx
"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Product, ProductImage } from "@/types";
import ProductCard from "./ProductCard";

interface RecentlyViewedProps {
  currentProduct?: Product;
}

interface StoredProduct {
  id: number;
  documentId: string;
  Name: string;
  Price: number;
  Images: ProductImage[];
  createdAt: string;
}

const HISTORY_KEY = "recently_viewed_products";
const HISTORY_UPDATED_EVENT = "recently_viewed_updated";
const MAX_ITEMS = 4;
const EMPTY_HISTORY: StoredProduct[] = [];

let cachedRaw: string | null = null;
let cachedHistory: StoredProduct[] = EMPTY_HISTORY;

function getHistorySnapshot(): StoredProduct[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (raw === cachedRaw) {
      return cachedHistory;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedHistory = EMPTY_HISTORY;
      return cachedHistory;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedHistory = Array.isArray(parsed)
      ? (parsed as StoredProduct[])
      : EMPTY_HISTORY;
    return cachedHistory;
  } catch (error) {
    console.error("Failed to parse recently viewed history:", error);
    cachedRaw = null;
    cachedHistory = EMPTY_HISTORY;
    return cachedHistory;
  }
}

function getServerHistorySnapshot(): StoredProduct[] {
  return EMPTY_HISTORY;
}

function subscribeHistory(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === HISTORY_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(HISTORY_UPDATED_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(HISTORY_UPDATED_EVENT, onStoreChange);
  };
}

export default function RecentlyViewed({
  currentProduct,
}: RecentlyViewedProps) {
  const storedHistory = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getServerHistorySnapshot,
  );

  // Sync current product visit into localStorage (external store)
  useEffect(() => {
    if (!currentProduct) return;

    try {
      const existing = getHistorySnapshot();
      if (existing[0]?.documentId === currentProduct.documentId) {
        return;
      }

      const filtered = existing.filter(
        (item) => item.documentId !== currentProduct.documentId,
      );

      const newItem: StoredProduct = {
        id: currentProduct.id,
        documentId: currentProduct.documentId,
        Name: currentProduct.Name,
        Price: currentProduct.Price,
        Images: currentProduct.Images,
        createdAt: currentProduct.createdAt,
      };

      const nextItems = [newItem, ...filtered].slice(0, MAX_ITEMS + 1);
      const raw = JSON.stringify(nextItems);
      cachedRaw = raw;
      cachedHistory = nextItems;
      window.localStorage.setItem(HISTORY_KEY, raw);
      window.dispatchEvent(new Event(HISTORY_UPDATED_EVENT));
    } catch (error) {
      console.error("Failed to update recently viewed history:", error);
    }
  }, [currentProduct]);

  const history = useMemo(() => {
    const items = currentProduct
      ? storedHistory.filter(
          (item) => item.documentId !== currentProduct.documentId,
        )
      : storedHistory;
    return items.slice(0, MAX_ITEMS);
  }, [storedHistory, currentProduct]);

  if (history.length === 0) return null;

  return (
    <div className="mt-16 border-t border-gray-200 dark:border-gray-700 pt-10 animate-fade-in-up">
      <h2 className="font-serif text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100 mb-6">
        {currentProduct ? "Recently Viewed" : "Recently Viewed Items"}
      </h2>
      <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-x-8">
        {history.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </div>
  );
}