import { cn } from '@/lib/cn';

function formatPrice(price: number): string {
  return new Intl.NumberFormat('ru-RU').format(price);
}

interface PriceTagProps {
  price: number;
  oldPrice?: number | null;
  savingsPercent?: number | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function PriceTag({ price, oldPrice, savingsPercent, size = 'md', className }: PriceTagProps) {
  const sizeStyles = {
    sm: { price: 'text-base', old: 'text-xs', savings: 'text-xs' },
    md: { price: 'text-xl', old: 'text-sm', savings: 'text-sm' },
    lg: { price: 'text-3xl', old: 'text-base', savings: 'text-base' },
  };

  const s = sizeStyles[size];

  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className={cn(s.price, 'font-bold text-brand-red')}>
          {formatPrice(price)} ₽
        </span>
        {oldPrice && (
          <span className={cn(s.old, 'text-foreground-hint line-through')}>
            {formatPrice(oldPrice)} ₽
          </span>
        )}
      </div>
      {savingsPercent != null && savingsPercent > 0 && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-background-secondary rounded-full overflow-hidden max-w-24">
            <div
              className="h-full bg-grade-excellent rounded-full transition-all duration-500"
              style={{ width: `${Math.min(savingsPercent, 100)}%` }}
            />
          </div>
          <span className={cn(s.savings, 'font-semibold text-grade-excellent')}>
            -{savingsPercent}%
          </span>
        </div>
      )}
    </div>
  );
}
