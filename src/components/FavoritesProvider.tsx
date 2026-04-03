'use client';

import { createContext, useCallback, useContext, useSyncExternalStore, useMemo } from 'react';

interface FavoritesContextType {
  skus: string[];
  count: number;
  toggle: (sku: string) => void;
  isFavorite: (sku: string) => boolean;
}

const FavoritesContext = createContext<FavoritesContextType>({
  skus: [],
  count: 0,
  toggle: () => {},
  isFavorite: () => false,
});

export function useFavorites() {
  return useContext(FavoritesContext);
}

const STORAGE_KEY = 'favorites';
const EMPTY_FAVS: string[] = [];
let favListeners: Array<() => void> = [];
let cachedFavs: string[] = EMPTY_FAVS;
let cachedFavsRaw: string | null = null;

function emitFavChange() {
  for (const l of favListeners) l();
}

function subscribeFav(listener: () => void) {
  favListeners = [...favListeners, listener];
  return () => { favListeners = favListeners.filter((l) => l !== listener); };
}

function getFavSnapshot(): string[] {
  if (typeof window === 'undefined') return EMPTY_FAVS;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === cachedFavsRaw) return cachedFavs;
    cachedFavsRaw = stored;
    cachedFavs = stored ? JSON.parse(stored) : EMPTY_FAVS;
    return cachedFavs;
  } catch { return EMPTY_FAVS; }
}

function getFavServerSnapshot(): string[] {
  return EMPTY_FAVS;
}

function setFavStorage(skus: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(skus));
  emitFavChange();
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const skus = useSyncExternalStore(subscribeFav, getFavSnapshot, getFavServerSnapshot);

  const toggle = useCallback((sku: string) => {
    const current = getFavSnapshot();
    setFavStorage(current.includes(sku) ? current.filter((s) => s !== sku) : [...current, sku]);
  }, []);

  const isFavorite = useCallback((sku: string) => skus.includes(sku), [skus]);

  const value = useMemo(() => ({
    skus,
    count: skus.length,
    toggle,
    isFavorite,
  }), [skus, toggle, isFavorite]);

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}
