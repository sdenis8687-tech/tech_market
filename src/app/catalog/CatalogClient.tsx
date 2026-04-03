'use client';

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SlidersHorizontal, X, Search, Loader2 } from 'lucide-react';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { CategoryFilter } from '@/components/catalog/CategoryFilter';
import { SortDropdown, type SortOption } from '@/components/catalog/SortDropdown';
import { PriceFilter } from '@/components/catalog/PriceFilter';
import type { Product, Category } from '@/types/product';

interface CatalogClientProps {
  products: Product[];
  categories: Category[];
  priceRange: { min: number; max: number };
}

export function CatalogClient({ products, categories, priceRange }: CatalogClientProps) {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const minPriceParam = searchParams.get('minPrice');
  const maxPriceParam = searchParams.get('maxPrice');
  const conditionParam = searchParams.get('condition');
  const searchQuery = searchParams.get('search');

  const initialMin = minPriceParam ? Math.max(Number(minPriceParam), priceRange.min) : priceRange.min;
  const initialMax = maxPriceParam ? Math.min(Number(maxPriceParam), priceRange.max) : priceRange.max;

  const [sort, setSort] = useState<SortOption>('price-asc');
  const [priceValue, setPriceValue] = useState<[number, number]>([initialMin, initialMax]);
  const [showFilters, setShowFilters] = useState(false);

  // AI search results — fetched from the same API as the overlay
  const [searchResults, setSearchResults] = useState<Product[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchExplanation, setSearchExplanation] = useState('');

  useEffect(() => {
    if (!searchQuery) {
      setSearchResults(null);
      setSearchExplanation('');
      return;
    }

    let cancelled = false;
    setSearchLoading(true);

    fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: searchQuery }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setSearchResults(data.results || []);
        setSearchExplanation(data.explanation || '');
      })
      .catch(() => {
        if (cancelled) return;
        // Fallback: local text search
        setSearchResults(localTextSearch(products, searchQuery));
        setSearchExplanation('');
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });

    return () => { cancelled = true; };
  }, [searchQuery, products]);

  const filtered = useMemo(() => {
    // If searching, use API results (not local filtering)
    let result = searchQuery && searchResults !== null ? searchResults : products;

    // Category filter
    if (categoryParam) {
      result = result.filter((p) => p.categorySlug === categoryParam);
    }

    // Condition filter
    if (conditionParam) {
      result = result.filter((p) => p.conditionGrade === conditionParam);
    }

    // Price filter
    result = result.filter((p) => p.price >= priceValue[0] && p.price <= priceValue[1]);

    // Sort (only if no search — search already sorted by relevance)
    if (!searchQuery) {
      result = [...result].sort((a, b) => {
        switch (sort) {
          case 'price-asc': return a.price - b.price;
          case 'price-desc': return b.price - a.price;
          case 'name-asc': return a.name.localeCompare(b.name);
          case 'name-desc': return b.name.localeCompare(a.name);
          default: return 0;
        }
      });
    }

    return result;
  }, [products, searchResults, searchQuery, categoryParam, conditionParam, priceValue, sort]);

  const activeCategory = categories.find((c) => c.slug === categoryParam);
  const hasActiveFilters = categoryParam || conditionParam || searchQuery ||
    priceValue[0] > priceRange.min || priceValue[1] < priceRange.max;

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Title + price filter + sort — one line */}
        <div className="flex items-center justify-between gap-4 mb-2">
          <h1 className="text-2xl font-bold text-foreground shrink-0">
            {searchQuery
              ? `Результаты: «${searchQuery}»`
              : activeCategory
                ? activeCategory.name
                : 'Все товары'}
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm text-foreground-secondary hover:border-foreground-muted transition-colors shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Фильтры
            </button>
            <div className="hidden sm:block">
              <PriceFilter
                min={priceRange.min}
                max={priceRange.max}
                value={priceValue}
                onChange={setPriceValue}
                variant="inline"
              />
            </div>
            <SortDropdown value={sort} onChange={setSort} />
          </div>
        </div>

        {/* Subtitle */}
        <div className="flex items-center gap-2 mb-4">
          {searchLoading ? (
            <span className="flex items-center gap-1.5 text-sm text-foreground-muted">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Поиск...
            </span>
          ) : (
            <p className="text-sm text-foreground-muted">{filtered.length} товаров</p>
          )}
          {searchExplanation && !searchLoading && (
            <span className="text-sm text-foreground-hint">· {searchExplanation}</span>
          )}
        </div>

        {/* Active filters bar */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {searchQuery && (
              <Link
                href="/catalog"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-red/10 text-brand-red border border-brand-red/20"
              >
                <Search className="w-3 h-3" />
                «{searchQuery}»
                <X className="w-3 h-3 ml-1" />
              </Link>
            )}
            {categoryParam && activeCategory && (
              <Link
                href={searchQuery ? `/catalog?search=${encodeURIComponent(searchQuery)}` : '/catalog'}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-red/10 text-brand-red border border-brand-red/20"
              >
                {activeCategory.name}
                <X className="w-3 h-3 ml-1" />
              </Link>
            )}
            {conditionParam && (
              <Link
                href="/catalog"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-red/10 text-brand-red border border-brand-red/20"
              >
                {conditionParam === 'excellent' ? 'Отличное' : conditionParam === 'good' ? 'Хорошее' : 'Удовлетв.'}
                <X className="w-3 h-3 ml-1" />
              </Link>
            )}
            <Link
              href="/catalog"
              className="text-xs text-foreground-hint hover:text-foreground transition-colors"
            >
              Сбросить все
            </Link>
          </div>
        )}

        <div className="flex gap-6">
          {/* Sidebar — categories only */}
          <aside className="hidden lg:block w-60 shrink-0">
            <div className="sticky top-24">
              <CategoryFilter categories={categories} activeSlug={categoryParam || undefined} />
            </div>
          </aside>

          {/* Mobile filters */}
          {showFilters && (
            <div className="lg:hidden fixed inset-0 z-50 bg-overlay" onClick={() => setShowFilters(false)}>
              <div
                className="absolute right-0 inset-y-0 w-80 max-w-full bg-background border-l border-border p-6 overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold">Фильтры</h2>
                  <button onClick={() => setShowFilters(false)}>
                    <X className="w-5 h-5 text-foreground-muted" />
                  </button>
                </div>
                <div className="space-y-6">
                  <CategoryFilter categories={categories} activeSlug={categoryParam || undefined} />
                  <div className="border-t border-border pt-4">
                    <PriceFilter
                      min={priceRange.min}
                      max={priceRange.max}
                      value={priceValue}
                      onChange={setPriceValue}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Product grid */}
          <div className="flex-1 min-w-0">
            <CatalogGrid products={filtered} loading={searchLoading} />
          </div>
        </div>
      </div>
    </main>
  );
}

function localTextSearch(products: Product[], query: string): Product[] {
  const q = query.toLowerCase();
  return products
    .map((p) => {
      let score = 0;
      if (p.name.toLowerCase().includes(q)) score += 100;
      if (p.category.toLowerCase().includes(q)) score += 50;
      if (p.specs?.brand && String(p.specs.brand).toLowerCase().includes(q)) score += 60;
      if (p.specs?.model && String(p.specs.model).toLowerCase().includes(q)) score += 60;
      if (p.aiDescription && p.aiDescription.toLowerCase().includes(q)) score += 20;
      return { product: p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.product);
}
