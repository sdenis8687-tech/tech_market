'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '@/components/CartProvider';
import { Button } from '@/components/ui/Button';
import { GradeBadge } from '@/components/ui/Badge';
import { getAllProducts } from '@/lib/products';

const allProducts = getAllProducts();

function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU').format(price);
}

export default function CartPage() {
  const { items, removeItem, clearCart } = useCart();

  const cartProducts = items
    .map((item) => allProducts.find((p) => p.sku === item.sku))
    .filter(Boolean);

  const total = cartProducts.reduce((sum, p) => sum + (p?.price || 0), 0);

  return (
    <main className="flex-1">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-6">Корзина</h1>

        {cartProducts.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingBag className="w-12 h-12 text-foreground-hint mx-auto mb-4" />
            <p className="text-foreground-muted mb-4">Корзина пуста</p>
            <Link href="/catalog">
              <Button variant="secondary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Перейти в каталог
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-6">
              {cartProducts.map((product) => product && (
                <div key={product.sku} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border-light">
                  <Link href={`/product/${product.sku}`} className="relative w-20 h-20 rounded-lg bg-background-secondary overflow-hidden shrink-0">
                    <Image src={product.mainImage} alt={product.name} fill className="object-contain p-2" unoptimized />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${product.sku}`} className="text-sm font-medium text-foreground hover:text-brand-red transition-colors line-clamp-1">
                      {product.name}
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      <GradeBadge grade={product.conditionGrade} className="text-[10px] px-1.5 py-0" />
                      <span className="text-xs text-foreground-hint">{product.category}</span>
                    </div>
                  </div>
                  <p className="text-base font-bold text-brand-red shrink-0">{formatPrice(product.price)} ₽</p>
                  <button
                    onClick={() => removeItem(product.sku)}
                    className="p-2 text-foreground-hint hover:text-brand-red transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
              <div>
                <p className="text-sm text-foreground-muted">Итого ({cartProducts.length} шт.)</p>
                <p className="text-xl font-bold text-foreground">{formatPrice(total)} ₽</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={clearCart}>Очистить</Button>
                <Link href={`https://wa.me/79045134886?text=${encodeURIComponent(`Здравствуйте! Хочу забронировать товары из корзины (${cartProducts.length} шт.) на сумму ${formatPrice(total)} ₽`)}`} target="_blank" rel="noopener noreferrer">
                  <Button>Забронировать</Button>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
