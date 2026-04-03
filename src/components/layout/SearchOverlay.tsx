'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Search, X, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GradeBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { Product } from '@/types/product';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU').format(price);
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setExplanation('');
      return;
    }
    setLoading(true);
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
    if (query) {
      debounceRef.current = setTimeout(() => search(query), 400);
    } else {
      setResults([]);
      setExplanation('');
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, search]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
      setExplanation('');
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (open) {
      document.addEventListener('keydown', handleKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  function handleProductClick() {
    onClose();
  }

  function handleViewAll() {
    router.push(`/catalog?search=${encodeURIComponent(query)}`);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[60] bg-background/80 backdrop-blur-xl"
        >
          <div className="max-w-3xl mx-auto px-4 pt-6">
            {/* Search input */}
            <div className="flex items-center gap-3 mb-4">
              <div className={cn(
                'flex-1 relative flex items-center rounded-2xl border-2 transition-colors',
                'border-brand-red bg-card shadow-lg shadow-brand-red/10',
              )}>
                <Search className="absolute left-4 w-5 h-5 text-brand-red" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Умный поиск: «телефон до 10000», «ноутбук для учёбы»..."
                  className="w-full pl-12 pr-12 py-4 bg-transparent text-base outline-none placeholder:text-foreground-hint"
                />
                <div className="absolute right-4 flex items-center gap-2">
                  {loading && <Loader2 className="w-5 h-5 text-brand-red animate-spin" />}
                  {query && !loading && (
                    <button
                      onClick={() => setQuery('')}
                      className="p-1 rounded-md text-foreground-hint hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2.5 rounded-xl text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* AI explanation */}
            {explanation && !loading && (
              <div className="flex items-center gap-2 mb-4 px-1">
                <Sparkles className="w-4 h-4 text-brand-red shrink-0" />
                <p className="text-sm text-foreground-muted">{explanation}</p>
              </div>
            )}

            {/* Results */}
            <div className="max-h-[calc(100vh-160px)] overflow-y-auto rounded-2xl">
              {loading && !results.length ? (
                <div className="py-16 text-center">
                  <Loader2 className="w-8 h-8 text-brand-red animate-spin mx-auto mb-3" />
                  <p className="text-sm text-foreground-muted">AI анализирует запрос...</p>
                </div>
              ) : results.length > 0 ? (
                <div className="space-y-2">
                  {results.slice(0, 12).map((product) => (
                    <Link
                      key={product.sku}
                      href={`/product/${product.sku}`}
                      onClick={handleProductClick}
                      className="flex items-center gap-4 p-3 rounded-xl bg-card border border-border-light hover:border-brand-red/20 hover:shadow-md transition-all group"
                    >
                      <div className="relative w-16 h-16 rounded-lg bg-background-secondary overflow-hidden shrink-0">
                        <Image
                          src={product.mainImage}
                          alt={product.name}
                          fill
                          className="object-contain p-1"
                          unoptimized
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-brand-red transition-colors">
                          {product.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <GradeBadge grade={product.conditionGrade} className="text-[10px] px-1.5 py-0" />
                          <span className="text-xs text-foreground-hint">{product.category}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-brand-red">{formatPrice(product.price)} ₽</p>
                        {product.savingsPercent != null && product.savingsPercent > 0 && (
                          <p className="text-xs text-grade-excellent">-{product.savingsPercent}%</p>
                        )}
                      </div>
                    </Link>
                  ))}

                  {results.length > 12 && (
                    <button
                      onClick={handleViewAll}
                      className="w-full flex items-center justify-center gap-2 py-3 text-sm font-medium text-brand-red hover:text-brand-red-dark transition-colors"
                    >
                      Показать все {results.length} результатов
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : query.trim() && !loading ? (
                <div className="py-16 text-center">
                  <p className="text-foreground-muted">Ничего не найдено по запросу «{query}»</p>
                  <p className="text-sm text-foreground-hint mt-1">Попробуйте изменить запрос</p>
                </div>
              ) : (
                <div className="py-16 text-center">
                  <Search className="w-10 h-10 text-foreground-hint mx-auto mb-3" />
                  <p className="text-foreground-muted">Начните вводить для поиска</p>
                  <p className="text-sm text-foreground-hint mt-1">AI поймёт запросы вроде «телефон до 15000» или «ноутбук для работы»</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
