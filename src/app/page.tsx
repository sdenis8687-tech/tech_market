import Link from 'next/link';
import { ArrowRight, ShieldCheck, RotateCcw, Sparkles, MapPin, SlidersHorizontal } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { getAllProducts, getCategories } from '@/lib/products';
import { ProductCard } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';

function getCategoryIcon(iconName: string) {
  const Icon = (LucideIcons as unknown as Record<string, LucideIcons.LucideIcon>)[iconName];
  return Icon || LucideIcons.Package;
}

export default function Home() {
  const products = getAllProducts();
  const categories = getCategories();
  const featured = products.slice(0, 8);
  return (
    <main className="flex-1">
      {/* Hero — Bento Grid */}
      <section className="relative overflow-hidden bg-gradient-to-br from-background via-background to-brand-red/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 lg:gap-6">
            {/* Main hero block */}
            <div className="lg:col-span-3 rounded-3xl bg-card border border-border p-8 sm:p-12 flex flex-col justify-center min-h-[280px] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-red/5 to-transparent" />
              <div className="relative">
                <span className="inline-block px-3 py-1 text-xs font-medium bg-brand-red/10 text-brand-red rounded-full mb-4">
                  Б/У техника с гарантией
                </span>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground leading-tight">
                  Техника, проверенная
                  <br />
                  <span className="text-brand-red">специалистом</span>
                </h1>
                <p className="mt-4 text-foreground-muted max-w-lg text-base sm:text-lg">
                  {products.length} товаров с гарантией возврата 14 дней. Каждый проходит проверку перед продажей.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/catalog">
                    <Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                      Весь каталог
                    </Button>
                  </Link>
                  <Link href="/catalog">
                    <Button size="lg" variant="outline" leftIcon={<SlidersHorizontal className="w-4 h-4" />}>
                      Фильтры
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Side bento blocks */}
            <div className="lg:col-span-2 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-card border border-border p-5 flex flex-col justify-between">
                <ShieldCheck className="w-8 h-8 text-grade-excellent" />
                <div className="mt-4">
                  <p className="text-2xl font-bold text-foreground">100%</p>
                  <p className="text-xs text-foreground-muted mt-1">Товаров проверено</p>
                </div>
              </div>
              <div className="rounded-2xl bg-card border border-border p-5 flex flex-col justify-between">
                <RotateCcw className="w-8 h-8 text-brand-red" />
                <div className="mt-4">
                  <p className="text-2xl font-bold text-foreground">14 дней</p>
                  <p className="text-xs text-foreground-muted mt-1">Гарантия возврата</p>
                </div>
              </div>
              <div className="rounded-2xl bg-card border border-border p-5 flex flex-col justify-between">
                <Sparkles className="w-8 h-8 text-grade-good" />
                <div className="mt-4">
                  <p className="text-2xl font-bold text-foreground">{products.length}</p>
                  <p className="text-xs text-foreground-muted mt-1">Товаров в наличии</p>
                </div>
              </div>
              <div className="rounded-2xl bg-card border border-border p-5 flex flex-col justify-between">
                <MapPin className="w-8 h-8 text-brand-red-dark" />
                <div className="mt-4">
                  <p className="text-sm font-bold text-foreground">СПб</p>
                  <p className="text-xs text-foreground-muted mt-1">Мебельная, 12</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-foreground mb-6">Категории</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {categories.slice(0, 12).map((cat) => {
              const Icon = getCategoryIcon(cat.icon);
              return (
                <Link
                  key={cat.slug}
                  href={`/catalog?category=${cat.slug}`}
                  className="group flex flex-col items-center gap-2 p-4 rounded-2xl bg-card border border-border-light hover:border-brand-red/20 hover:shadow-md transition-all duration-200"
                >
                  <Icon className="w-6 h-6 text-foreground-muted group-hover:text-brand-red transition-colors" />
                  <span className="text-xs font-medium text-foreground text-center leading-tight">
                    {cat.name}
                  </span>
                  <span className="text-[10px] text-foreground-hint">{cat.count} шт</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="py-12 sm:py-16 bg-background-secondary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-foreground">Новые поступления</h2>
            <Link href="/catalog" className="text-sm text-brand-red hover:text-brand-red-dark font-medium flex items-center gap-1 transition-colors">
              Все товары <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((product, i) => (
              <ProductCard key={product.sku} product={product} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Advantages */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-foreground text-center mb-10">Почему мы</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: ShieldCheck, title: 'Проверено', desc: 'Каждый товар проходит проверку специалистом по 5+ параметрам' },
              { icon: RotateCcw, title: '14 дней возврат', desc: 'Добровольная гарантия возврата сверх требований закона' },
              { icon: Sparkles, title: 'Честная цена', desc: 'Экономия до 50% от цены нового при гарантированном качестве' },
              { icon: MapPin, title: 'Можно посмотреть', desc: 'Приходите в магазин на Мебельной, 12 и осмотрите товар вживую' },
            ].map((item) => (
              <div key={item.title} className="text-center p-6 rounded-2xl bg-card border border-border-light">
                <item.icon className="w-10 h-10 text-brand-red mx-auto" />
                <h3 className="text-base font-semibold text-foreground mt-4">{item.title}</h3>
                <p className="text-sm text-foreground-muted mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
