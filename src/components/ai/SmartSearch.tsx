'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Sparkles, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ProductCard } from '@/components/product/ProductCard';
import type { Product } from '@/types/product';
import { cn } from '@/lib/cn';

export function SmartSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setExplanation('');
      setShowResults(false);
      return;
    }

    setLoading(true);
    setShowResults(true);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      setResults(data.results || []);
      setExplanation(data.explanation || '');
    } catch {
      setResults([]);
      setExplanation('Ошибка поиска');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, search]);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl mx-auto">
      <div
        className={cn(
          'relative flex items-center rounded-2xl border transition-all duration-200',
          showResults
            ? 'border-brand-red shadow-lg shadow-brand-red/10'
            : 'border-border bg-background-secondary',
        )}
      >
        <Search className="absolute left-4 w-5 h-5 text-foreground-hint" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query && setShowResults(true)}
          placeholder="Умный поиск: «телефон до 10000», «ноутбук для учёбы»..."
          className="w-full pl-12 pr-12 py-3.5 bg-transparent text-base outline-none placeholder:text-foreground-hint"
        />
        <div className="absolute right-3 flex items-center gap-1">
          {loading && <Loader2 className="w-4 h-4 text-brand-red animate-spin" />}
          {query && !loading && (
            <button
              onClick={() => { setQuery(''); setResults([]); setShowResults(false); }}
              className="p-1 rounded-md text-foreground-hint hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <Sparkles className="w-4 h-4 text-brand-red/40" />
        </div>
      </div>

      {/* Results dropdown */}
      <AnimatePresence>
        {showResults && (query.trim().length > 0) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-2xl z-30 max-h-[60vh] overflow-y-auto"
          >
            {loading ? (
              <div className="p-6 text-center">
                <Loader2 className="w-6 h-6 text-brand-red animate-spin mx-auto mb-2" />
                <p className="text-sm text-foreground-muted">AI анализирует запрос...</p>
              </div>
            ) : results.length > 0 ? (
              <div className="p-4">
                {explanation && (
                  <p className="text-sm text-foreground-muted mb-4 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand-red" />
                    {explanation}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {results.slice(0, 6).map((product, i) => (
                    <ProductCard key={product.sku} product={product} index={i} />
                  ))}
                </div>
                {results.length > 6 && (
                  <p className="text-xs text-foreground-hint text-center mt-3">
                    и ещё {results.length - 6} товаров
                  </p>
                )}
              </div>
            ) : (
              <div className="p-6 text-center">
                <p className="text-sm text-foreground-muted">Ничего не найдено</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
