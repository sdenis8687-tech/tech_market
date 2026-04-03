'use client';

import Link from 'next/link';
import { X, Smartphone, Laptop, Tv, Monitor, Gamepad2, Wrench, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Logo } from '@/components/ui/Logo';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
}

const menuCategories = [
  { name: 'Смартфоны', slug: 'sotovye-telefony', icon: Smartphone },
  { name: 'Ноутбуки', slug: 'noutbuki', icon: Laptop },
  { name: 'Телевизоры', slug: 'televizory', icon: Tv },
  { name: 'Мониторы', slug: 'monitory', icon: Monitor },
  { name: 'Игровые приставки', slug: 'igrovye-pristavki', icon: Gamepad2 },
  { name: 'Инструмент', slug: 'elektroinstrument', icon: Wrench },
  { name: 'Все категории', slug: '', icon: Package },
];

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-overlay"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] bg-background border-r border-border shadow-2xl"
          >
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Logo size="sm" />
                <span className="text-xs font-medium text-foreground-muted uppercase">Tech</span>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-background-secondary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-4">
              <Link
                href="/catalog"
                onClick={onClose}
                className="block py-3 text-base font-semibold text-foreground hover:text-brand-red transition-colors"
              >
                Весь каталог
              </Link>

              <div className="mt-4 mb-2 text-xs font-medium text-foreground-hint uppercase tracking-wider">
                Категории
              </div>

              <div className="space-y-1">
                {menuCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={cat.slug ? `/catalog?category=${cat.slug}` : '/catalog'}
                    onClick={onClose}
                    className="flex items-center gap-3 py-2.5 px-2 rounded-lg text-sm text-foreground-secondary hover:bg-background-secondary hover:text-foreground transition-colors"
                  >
                    <cat.icon className="w-4 h-4 text-foreground-muted" />
                    {cat.name}
                  </Link>
                ))}
              </div>

              <div className="mt-6 pt-6 border-t border-border space-y-1">
                <Link
                  href="#"
                  onClick={onClose}
                  className="block py-2.5 px-2 rounded-lg text-sm text-foreground-secondary hover:bg-background-secondary transition-colors"
                >
                  О магазине
                </Link>
                <Link
                  href="#"
                  onClick={onClose}
                  className="block py-2.5 px-2 rounded-lg text-sm text-foreground-secondary hover:bg-background-secondary transition-colors"
                >
                  Контакты
                </Link>
              </div>
            </nav>

            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border bg-background-secondary">
              <p className="text-xs text-foreground-hint">СПб, Мебельная, 12</p>
              <p className="text-xs text-foreground-hint mt-1">+7 (904) 513-48-86</p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
