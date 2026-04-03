'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/lib/cn';

interface PriceFilterProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  variant?: 'default' | 'inline';
}

function formatPrice(n: number) {
  return new Intl.NumberFormat('ru-RU').format(n);
}

export function PriceFilter({ min, max, value, onChange, variant = 'default' }: PriceFilterProps) {
  const [localMin, setLocalMin] = useState(String(value[0]));
  const [localMax, setLocalMax] = useState(String(value[1]));

  useEffect(() => {
    setLocalMin(String(value[0]));
    setLocalMax(String(value[1]));
  }, [value]);

  function apply() {
    const newMin = Math.max(min, parseInt(localMin) || min);
    const newMax = Math.min(max, parseInt(localMax) || max);
    onChange([newMin, Math.max(newMin, newMax)]);
  }

  if (variant === 'inline') {
    return (
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-foreground-muted whitespace-nowrap">Цена:</span>
        <input
          type="number"
          value={localMin}
          onChange={(e) => setLocalMin(e.target.value)}
          onBlur={apply}
          placeholder={`от ${formatPrice(min)}`}
          className="w-20 px-2 py-1.5 rounded-lg border border-border bg-background text-xs outline-none focus:border-brand-red transition-colors"
        />
        <span className="text-foreground-hint text-xs">—</span>
        <input
          type="number"
          value={localMax}
          onChange={(e) => setLocalMax(e.target.value)}
          onBlur={apply}
          placeholder={`до ${formatPrice(max)}`}
          className="w-20 px-2 py-1.5 rounded-lg border border-border bg-background text-xs outline-none focus:border-brand-red transition-colors"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">Цена, ₽</h3>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={localMin}
          onChange={(e) => setLocalMin(e.target.value)}
          onBlur={apply}
          placeholder={`от ${formatPrice(min)}`}
          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-brand-red transition-colors"
        />
        <span className="text-foreground-hint text-sm">—</span>
        <input
          type="number"
          value={localMax}
          onChange={(e) => setLocalMax(e.target.value)}
          onBlur={apply}
          placeholder={`до ${formatPrice(max)}`}
          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm outline-none focus:border-brand-red transition-colors"
        />
      </div>
      {/* Range bar */}
      <div className={cn('h-1 bg-background-secondary rounded-full overflow-hidden')}>
        <div
          className="h-full bg-brand-red rounded-full"
          style={{
            marginLeft: `${((value[0] - min) / (max - min)) * 100}%`,
            width: `${((value[1] - value[0]) / (max - min)) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}
