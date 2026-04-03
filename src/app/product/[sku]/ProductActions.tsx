'use client';

import { Heart, ShoppingBag, Phone, MessageCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/components/CartProvider';
import { useFavorites } from '@/components/FavoritesProvider';
import { cn } from '@/lib/cn';

interface ProductActionsProps {
  sku: string;
  productName: string;
  price: number;
  whatsappNumber: string;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU').format(price);
}

export function ProductActions({ sku, productName, price, whatsappNumber }: ProductActionsProps) {
  const { addItem, removeItem, isInCart } = useCart();
  const { toggle, isFavorite } = useFavorites();

  const inCart = isInCart(sku);
  const fav = isFavorite(sku);

  const whatsappText = encodeURIComponent(
    `Здравствуйте! Хочу забронировать: ${productName} (арт. ${sku}) за ${formatPrice(price)} ₽`
  );
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${whatsappText}`;
  const phoneUrl = `tel:+${whatsappNumber}`;

  return (
    <div className="space-y-3">
      {/* Primary: Reserve via WhatsApp */}
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="block">
        <Button size="lg" fullWidth leftIcon={<MessageCircle className="w-5 h-5" />}>
          Забронировать
        </Button>
      </a>

      <div className="flex gap-2">
        {/* Add to cart */}
        <Button
          variant={inCart ? 'secondary' : 'outline'}
          size="lg"
          fullWidth
          leftIcon={inCart ? <Check className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
          onClick={() => inCart ? removeItem(sku) : addItem(sku)}
        >
          {inCart ? 'В корзине' : 'В корзину'}
        </Button>

        {/* Favorite */}
        <Button
          variant="outline"
          size="lg"
          onClick={() => toggle(sku)}
          className={cn(fav && 'border-brand-red/30 text-brand-red')}
          aria-label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
        >
          <Heart className={cn('w-5 h-5', fav && 'fill-current')} />
        </Button>
      </div>

      {/* Phone call */}
      <a
        href={phoneUrl}
        className="flex items-center justify-center gap-2 text-sm text-foreground-muted hover:text-foreground transition-colors py-1"
      >
        <Phone className="w-4 h-4" />
        Позвонить в магазин
      </a>
    </div>
  );
}
