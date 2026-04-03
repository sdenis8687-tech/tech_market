'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import type { Category } from '@/types/product';

interface QuickFiltersProps {
  categories: Category[];
  priceRange: { min: number; max: number };
}

const pricePresets = [
  { label: 'до 5 000 ₽', max: 5000 },
  { label: '5 000 — 15 000 ₽', min: 5000, max: 15000 },
  { label: '15 000 — 30 000 ₽', min: 15000, max: 30000 },
  { label: 'от 30 000 ₽', min: 30000 },
];

const conditionPresets = [
  { label: 'Отличное', value: 'excellent' },
  { label: 'Хорошее', value: 'good' },
  { label: 'Удовлетв.', value: 'fair' },
];

export function QuickFilters({ categories }: QuickFiltersProps) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activePrice, setActivePrice] = useState<number | null>(null);
  const [activeCondition, setActiveCondition] = useState<string | null>(null);

  const topCategories = categories.slice(0, 6);

  function buildUrl() {
    const params = new URLSearchParams();
    if (activeCategory) params.set('category', activeCategory);
    if (activePrice !== null) {
      const preset = pricePresets[activePrice];
      if (preset.min) params.set('minPrice', String(preset.min));
      if (preset.max) params.set('maxPrice', String(preset.max));
    }
    if (activeCondition) params.set('condition', activeCondition);
    return `/catalog?${params.toString()}`;
  }

  function applyFilters() {
    router.push(buildUrl());
  }

  const hasAnyFilter = activeCategory || activePrice !== null || activeCondition;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 mb-1">
        <SlidersHorizontal className="w-5 h-5 text-brand-red" />
        <h2 className="text-lg font-bold text-foreground">Быстрый подбор</h2>
      </div>

      {/* Category chips */}
      <div>
        <p className="text-xs font-medium text-foreground-muted mb-2 uppercase tracking-wider">Категория</p>
        <div className="flex flex-wrap gap-2">
          {topCategories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setActiveCategory(activeCategory === cat.slug ? null : cat.slug)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                activeCategory === cat.slug
                  ? 'bg-brand-red text-white border-brand-red'
                  : 'bg-card text-foreground-secondary border-border hover:border-brand-red/30',
              )}
            >
              {cat.name}
              <span className={cn(
                'ml-1 text-xs',
                activeCategory === cat.slug ? 'text-white/70' : 'text-foreground-hint',
              )}>
                {cat.count}
              </span>
            </button>
          ))}
          <button
            onClick={() => { setActiveCategory(null); router.push('/catalog'); }}
            className="px-3 py-1.5 rounded-lg text-sm font-medium text-brand-red border border-brand-red/20 hover:bg-brand-red/5 transition-all"
          >
            Все категории
          </button>
        </div>
      </div>

      {/* Price chips */}
      <div>
        <p className="text-xs font-medium text-foreground-muted mb-2 uppercase tracking-wider">Цена</p>
        <div className="flex flex-wrap gap-2">
          {pricePresets.map((preset, i) => (
            <button
              key={i}
              onClick={() => setActivePrice(activePrice === i ? null : i)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                activePrice === i
                  ? 'bg-brand-red text-white border-brand-red'
                  : 'bg-card text-foreground-secondary border-border hover:border-brand-red/30',
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Condition chips */}
      <div>
        <p className="text-xs font-medium text-foreground-muted mb-2 uppercase tracking-wider">Состояние</p>
        <div className="flex flex-wrap gap-2">
          {conditionPresets.map((preset) => (
            <button
              key={preset.value}
              onClick={() => setActiveCondition(activeCondition === preset.value ? null : preset.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                activeCondition === preset.value
                  ? 'bg-brand-red text-white border-brand-red'
                  : 'bg-card text-foreground-secondary border-border hover:border-brand-red/30',
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Apply */}
      {hasAnyFilter && (
        <div className="flex items-center gap-3 pt-1">
          <Button size="sm" onClick={applyFilters} rightIcon={<ArrowRight className="w-4 h-4" />}>
            Показать товары
          </Button>
          <button
            onClick={() => { setActiveCategory(null); setActivePrice(null); setActiveCondition(null); }}
            className="text-sm text-foreground-muted hover:text-foreground transition-colors"
          >
            Сбросить
          </button>
        </div>
      )}
    </div>
  );
}
