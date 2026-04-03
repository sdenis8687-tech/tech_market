'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShieldCheck, Camera, Heart } from 'lucide-react';
import { GradeBadge } from '@/components/ui/Badge';
import { PriceTag } from '@/components/ui/PriceTag';
import { useFavorites } from '@/components/FavoritesProvider';
import { cn } from '@/lib/cn';
import type { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { toggle, isFavorite } = useFavorites();
  const fav = isFavorite(product.sku);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="h-full"
    >
      <Link href={`/product/${product.sku}`} className="group block h-full">
        <div className="h-full flex flex-col rounded-2xl bg-card border border-border-light overflow-hidden transition-all duration-200 group-hover:shadow-lg group-hover:shadow-brand-red/5 group-hover:border-brand-red/20 group-hover:-translate-y-0.5">
          {/* Image */}
          <div className="relative aspect-[4/3] bg-background-secondary overflow-hidden shrink-0">
            <Image
              src={product.mainImage}
              alt={product.name}
              fill
              className="object-contain p-4 transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              unoptimized
            />

            {/* Top badges */}
            <div className="absolute top-2 left-2 right-2 flex items-start justify-between">
              <GradeBadge grade={product.conditionGrade} />
              <div className="flex items-center gap-1">
                {product.hasRealPhoto && (
                  <span className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium bg-background/80 backdrop-blur-sm rounded-md text-foreground-muted">
                    <Camera className="w-3 h-3" />
                    Фото
                  </span>
                )}
              </div>
            </div>

            {/* Favorite button */}
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(product.sku); }}
              className={cn(
                'absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-sm transition-all',
                fav
                  ? 'bg-brand-red/10 text-brand-red'
                  : 'bg-background/60 text-foreground-hint hover:text-brand-red hover:bg-background/80',
              )}
            >
              <Heart className={cn('w-4 h-4', fav && 'fill-current')} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col p-4">
            {/* Category */}
            <p className="text-xs text-foreground-hint truncate">{product.category}</p>

            {/* Name */}
            <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-tight h-[2.5rem] mt-1">
              {product.name}
            </h3>

            {/* Trust signals */}
            <div className="flex items-center gap-1.5 text-[11px] text-grade-excellent mt-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Проверено</span>
              <span className="text-foreground-hint">·</span>
              <span className="text-foreground-hint">14 дн гарантия</span>
            </div>

            {/* Price — pushed to bottom */}
            <div className="mt-auto pt-2">
              <PriceTag
                price={product.price}
                oldPrice={product.estimatedNewPrice}
                savingsPercent={product.savingsPercent}
                size="sm"
              />
            </div>

            {/* CTA */}
            <div className="pt-2">
              <span className="block w-full text-center py-2.5 rounded-xl text-sm font-medium bg-brand-red text-white transition-colors duration-200 group-hover:bg-brand-red-dark">
                Подробнее
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
