// frontend/src/app/context/FavoritesContext.tsx
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface FavoriteItem {
  documentId: string;
  Name: string;
  Price: number;
  imageUrl?: string;
}

interface FavoritesContextType {
  favorites: FavoriteItem[];
  addFavorite: (product: FavoriteItem) => void;
  removeFavorite: (documentId: string) => void;
  isFavorite: (documentId: string) => boolean;
  favoritesCount: number;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(
  undefined,
);

const LOCAL_STORAGE_KEY = "product_favorites";
const FAVORITES_UPDATED_EVENT = "product_favorites_updated";
const EMPTY_FAVORITES: FavoriteItem[] = [];

let cachedRaw: string | null = null;
let cachedFavorites: FavoriteItem[] = EMPTY_FAVORITES;

function getFavoritesSnapshot(): FavoriteItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedFavorites;
    }

    cachedRaw = raw;
    if (!raw) {
      cachedFavorites = EMPTY_FAVORITES;
      return cachedFavorites;
    }

    const parsed: unknown = JSON.parse(raw);
    cachedFavorites = Array.isArray(parsed)
      ? (parsed as FavoriteItem[])
      : EMPTY_FAVORITES;
    return cachedFavorites;
  } catch (error) {
    console.error("Failed to parse favorites from local storage:", error);
    cachedRaw = null;
    cachedFavorites = EMPTY_FAVORITES;
    return cachedFavorites;
  }
}

function getServerFavoritesSnapshot(): FavoriteItem[] {
  return EMPTY_FAVORITES;
}

function subscribeFavorites(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === LOCAL_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(FAVORITES_UPDATED_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(FAVORITES_UPDATED_EVENT, onStoreChange);
  };
}

function writeFavorites(nextFavorites: FavoriteItem[]): void {
  try {
    const raw = JSON.stringify(nextFavorites);
    cachedRaw = raw;
    cachedFavorites = nextFavorites;
    window.localStorage.setItem(LOCAL_STORAGE_KEY, raw);
    window.dispatchEvent(new Event(FAVORITES_UPDATED_EVENT));
  } catch (error) {
    console.error("Failed to save favorites to local storage:", error);
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const favorites = useSyncExternalStore(
    subscribeFavorites,
    getFavoritesSnapshot,
    getServerFavoritesSnapshot,
  );

  const addFavorite = useCallback((product: FavoriteItem) => {
    const current = getFavoritesSnapshot();
    if (current.some((item) => item.documentId === product.documentId)) {
      return;
    }
    writeFavorites([...current, product]);
  }, []);

  const removeFavorite = useCallback((documentId: string) => {
    const current = getFavoritesSnapshot();
    const next = current.filter((item) => item.documentId !== documentId);
    if (next.length !== current.length) {
      writeFavorites(next);
    }
  }, []);

  const isFavorite = useCallback(
    (documentId: string) =>
      favorites.some((item) => item.documentId === documentId),
    [favorites],
  );

  const value = useMemo<FavoritesContextType>(
    () => ({
      favorites,
      addFavorite,
      removeFavorite,
      isFavorite,
      favoritesCount: favorites.length,
    }),
    [favorites, addFavorite, removeFavorite, isFavorite],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextType {
  const context = useContext(FavoritesContext);
  if (context === undefined) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return context;
}