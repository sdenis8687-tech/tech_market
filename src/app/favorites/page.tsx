'use client';

import Link from 'next/link';
import { Heart, ArrowRight } from 'lucide-react';
import { useFavorites } from '@/components/FavoritesProvider';
import { ProductCard } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { getAllProducts } from '@/lib/products';

const allProducts = getAllProducts();

export default function FavoritesPage() {
  const { skus } = useFavorites();

  const favoriteProducts = skus
    .map((sku) => allProducts.find((p) => p.sku === sku))
    .filter(Boolean);

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-6">Избранное</h1>

        {favoriteProducts.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="w-12 h-12 text-foreground-hint mx-auto mb-4" />
            <p className="text-foreground-muted mb-4">В избранном пока ничего нет</p>
            <Link href="/catalog">
              <Button variant="secondary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Перейти в каталог
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favoriteProducts.map((product, i) => product && (
              <ProductCard key={product.sku} product={product} index={i} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
