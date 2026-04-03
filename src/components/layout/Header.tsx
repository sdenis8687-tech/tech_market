'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search, Menu, Sun, Moon, ShoppingBag, Heart } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { useCart } from '@/components/CartProvider';
import { useFavorites } from '@/components/FavoritesProvider';
import { Logo } from '@/components/ui/Logo';
import { MobileMenu } from './MobileMenu';
import { SearchOverlay } from './SearchOverlay';
import { cn } from '@/lib/cn';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { totalItems } = useCart();
  const { count: favCount } = useFavorites();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border transition-shadow duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Top row */}
          <div className="flex items-center h-16 gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-foreground-muted hover:text-foreground transition-colors"
              aria-label="Меню"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <Logo size="md" />
              <span className="hidden sm:inline text-xs font-medium text-foreground-muted uppercase tracking-widest">
                Tech
              </span>
            </Link>

            {/* Search trigger (desktop) */}
            <div className="flex-1 max-w-xl mx-auto hidden sm:block">
              <button
                onClick={() => setSearchOpen(true)}
                className={cn(
                  'w-full relative flex items-center rounded-xl border transition-all duration-200 cursor-text',
                  'border-border bg-background-secondary hover:border-foreground-hint',
                )}
              >
                <Search className="absolute left-3 w-4 h-4 text-foreground-hint" />
                <span className="w-full pl-10 pr-4 py-2.5 text-sm text-foreground-hint text-left">
                  Найти технику...
                </span>
              </button>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors"
                aria-label="Переключить тему"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <Link
                href="/favorites"
                className="relative p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors hidden sm:flex"
                aria-label="Избранное"
              >
                <Heart className="w-5 h-5" />
                {favCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold bg-brand-red text-white rounded-full px-1">
                    {favCount}
                  </span>
                )}
              </Link>
              <Link
                href="/cart"
                className="relative p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors"
                aria-label="Корзина"
              >
                <ShoppingBag className="w-5 h-5" />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold bg-brand-red text-white rounded-full px-1">
                    {totalItems}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-6 pb-3 text-sm">
            <Link href="/catalog" className="font-medium text-foreground hover:text-brand-red transition-colors">
              Каталог
            </Link>
            <Link href="/catalog?category=sotovye-telefony" className="text-foreground-muted hover:text-foreground transition-colors">
              Смартфоны
            </Link>
            <Link href="/catalog?category=noutbuki" className="text-foreground-muted hover:text-foreground transition-colors">
              Ноутбуки
            </Link>
            <Link href="/catalog?category=televizory" className="text-foreground-muted hover:text-foreground transition-colors">
              Телевизоры
            </Link>
            <Link href="/catalog?category=igrovye-pristavki" className="text-foreground-muted hover:text-foreground transition-colors">
              Игровые приставки
            </Link>
          </nav>

          {/* Mobile search trigger */}
          <div className="sm:hidden pb-3">
            <button
              onClick={() => setSearchOpen(true)}
              className="w-full relative flex items-center rounded-xl border border-border bg-background-secondary"
            >
              <Search className="absolute left-3 w-4 h-4 text-foreground-hint" />
              <span className="w-full pl-10 pr-4 py-2 text-sm text-foreground-hint text-left">
                Найти технику...
              </span>
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
