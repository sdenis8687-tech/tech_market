import Link from 'next/link';
import { MapPin, Phone, Clock, Shield } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';

const categoryLinks = [
  { name: 'Смартфоны', slug: 'sotovye-telefony' },
  { name: 'Ноутбуки', slug: 'noutbuki' },
  { name: 'Телевизоры', slug: 'televizory' },
  { name: 'Мониторы', slug: 'monitory' },
  { name: 'Игровые приставки', slug: 'igrovye-pristavki' },
  { name: 'Фотоаппараты', slug: 'fotoapparaty' },
];

export function Footer() {
  return (
    <footer className="bg-background-secondary border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Logo size="md" />
              <span className="text-xs font-medium text-foreground-muted uppercase">Tech</span>
            </div>
            <p className="text-sm text-foreground-muted leading-relaxed">
              Проверенная б/у техника с гарантией возврата. Каждый товар проходит проверку специалистом.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-4">Категории</h3>
            <ul className="space-y-2">
              {categoryLinks.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/catalog?category=${cat.slug}`}
                    className="text-sm text-foreground-muted hover:text-brand-red transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Info */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-4">Покупателям</h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2 text-sm text-foreground-muted">
                <Shield className="w-4 h-4 shrink-0 mt-0.5 text-grade-excellent" />
                Гарантия возврата 14 дней
              </li>
              <li className="text-sm text-foreground-muted">
                Все товары проверены специалистом
              </li>
              <li className="text-sm text-foreground-muted">
                Товар маркирован как б/у
              </li>
              <li className="text-xs text-foreground-hint mt-3">
                Претензии по скрытым дефектам — до 2 лет (ст. 19 ЗоЗПП)
              </li>
            </ul>
          </div>

          {/* Contacts */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-4">Контакты</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-foreground-muted">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-brand-red" />
                Санкт-Петербург, ул. Мебельная, 12
              </li>
              <li className="flex items-center gap-2 text-sm text-foreground-muted">
                <Phone className="w-4 h-4 shrink-0 text-brand-red" />
                <a href="tel:+79045134886" className="hover:text-foreground transition-colors">
                  +7 (904) 513-48-86
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-foreground-muted">
                <Clock className="w-4 h-4 shrink-0 text-brand-red" />
                Ежедневно, 10:00–20:00
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-foreground-hint">
            &copy; {new Date().getFullYear()} ПРОСТО 585 TECH. Все товары бывшие в употреблении.
          </p>
          <p className="text-xs text-foreground-hint">
            СПб, Мебельная, 12
          </p>
        </div>
      </div>
    </footer>
  );
}
