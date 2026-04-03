'use client';

import Link from 'next/link';
import * as LucideIcons from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Category } from '@/types/product';

interface CategoryFilterProps {
  categories: Category[];
  activeSlug?: string;
}

function getCategoryIcon(iconName: string) {
  const Icon = (LucideIcons as unknown as Record<string, LucideIcons.LucideIcon>)[iconName];
  return Icon || LucideIcons.Package;
}

export function CategoryFilter({ categories, activeSlug }: CategoryFilterProps) {
  return (
    <nav className="space-y-1">
      <Link
        href="/catalog"
        className={cn(
          'flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors',
          !activeSlug
            ? 'bg-brand-red/10 text-brand-red font-medium'
            : 'text-foreground-secondary hover:bg-background-secondary',
        )}
      >
        <span>Все товары</span>
        <span className="text-xs text-foreground-hint">
          {categories.reduce((sum, c) => sum + c.count, 0)}
        </span>
      </Link>

      {categories.map((cat) => {
        const Icon = getCategoryIcon(cat.icon);
        const isActive = activeSlug === cat.slug;
        return (
          <Link
            key={cat.slug}
            href={`/catalog?category=${cat.slug}`}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-brand-red/10 text-brand-red font-medium'
                : 'text-foreground-secondary hover:bg-background-secondary',
            )}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{cat.name}</span>
            <span className="text-xs text-foreground-hint">{cat.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}
