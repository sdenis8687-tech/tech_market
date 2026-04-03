import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, ShieldCheck, RotateCcw, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { getAllProducts, getProductBySku, getProductsByCategory } from '@/lib/products';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductSpecsTable } from '@/components/product/ProductSpecs';
import { GradeBadge } from '@/components/ui/Badge';
import { PriceTag } from '@/components/ui/PriceTag';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductActions } from './ProductActions';

export function generateStaticParams() {
  return getAllProducts().map((p) => ({ sku: p.sku }));
}

export function generateMetadata({ params }: { params: Promise<{ sku: string }> }) {
  return params.then(({ sku }) => {
    const product = getProductBySku(sku);
    if (!product) return { title: 'Товар не найден' };
    return {
      title: `${product.name} — ПРОСТО 585 TECH`,
      description: `${product.name} за ${product.price} ₽. ${product.conditionText}. Гарантия возврата 14 дней.`,
    };
  });
}

export default async function ProductPage({ params }: { params: Promise<{ sku: string }> }) {
  const { sku } = await params;
  const product = getProductBySku(sku);

  if (!product) notFound();

  const similar = getProductsByCategory(product.categorySlug)
    .filter((p) => p.sku !== product.sku)
    .slice(0, 4);

  const checklist = product.checklist || {
    screen: true,
    battery: true,
    camera: true,
    buttons: true,
    ports: true,
  };

  const phone = process.env.NEXT_PUBLIC_STORE_PHONE || '+7(904)513-48-86';
  const whatsappNumber = phone.replace(/[^0-9]/g, '');

  return (
    <main className="flex-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-sm text-foreground-muted mb-6 overflow-x-auto">
          <Link href="/" className="hover:text-foreground transition-colors shrink-0">Главная</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link href="/catalog" className="hover:text-foreground transition-colors shrink-0">Каталог</Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link
            href={`/catalog?category=${product.categorySlug}`}
            className="hover:text-foreground transition-colors shrink-0"
          >
            {product.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-foreground truncate">{product.name}</span>
        </nav>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Gallery */}
          <ProductGallery
            mainImage={product.mainImage}
            additionalImages={product.additionalImages}
            damageImage={product.hasDamageReport ? product.damageImage : null}
            productName={product.name}
          />

          {/* Info */}
          <div className="space-y-6">
            <div>
              <p className="text-sm text-foreground-muted mb-1">{product.category}</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{product.name}</h1>
              <p className="text-xs text-foreground-hint mt-1">Артикул: {product.sku}</p>
            </div>

            {/* Grade */}
            <GradeBadge grade={product.conditionGrade} className="text-sm px-3 py-1" />

            {/* Price */}
            <PriceTag
              price={product.price}
              oldPrice={product.estimatedNewPrice}
              savingsPercent={product.savingsPercent}
              size="lg"
            />

            {/* Trust bar */}
            <div className="flex flex-wrap gap-4 py-4 border-y border-border">
              <div className="flex items-center gap-1.5 text-sm text-grade-excellent">
                <ShieldCheck className="w-4 h-4" />
                Проверено
              </div>
              <div className="flex items-center gap-1.5 text-sm text-foreground-muted">
                <RotateCcw className="w-4 h-4" />
                14 дней гарантия
              </div>
              <div className="flex items-center gap-1.5 text-sm text-foreground-muted">
                <MapPin className="w-4 h-4" />
                Мебельная, 12
              </div>
            </div>

            {/* Checklist */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Проверка специалистом</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {Object.entries(checklist).map(([key, value]) => {
                  const labels: Record<string, string> = {
                    screen: 'Экран',
                    battery: 'Батарея',
                    camera: 'Камера',
                    buttons: 'Кнопки',
                    ports: 'Порты',
                    wifi: 'Wi-Fi',
                    batteryHealth: 'Здоровье АКБ',
                  };
                  if (key === 'batteryHealth' && typeof value === 'number') {
                    return (
                      <div key={key} className="flex items-center gap-1.5 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-grade-excellent" />
                        <span className="text-foreground-secondary">АКБ {value}%</span>
                      </div>
                    );
                  }
                  return (
                    <div key={key} className="flex items-center gap-1.5 text-sm">
                      {value ? (
                        <CheckCircle2 className="w-4 h-4 text-grade-excellent" />
                      ) : (
                        <XCircle className="w-4 h-4 text-grade-fair" />
                      )}
                      <span className="text-foreground-secondary">{labels[key] || key}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Defects */}
            {product.parsedDefects.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Обнаруженные дефекты</h3>
                <ul className="space-y-1">
                  {product.parsedDefects.map((d) => (
                    <li key={d} className="text-sm text-foreground-muted flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-grade-fair shrink-0" />
                      {d}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* CTA — Cart, Favorite, Reserve */}
            <ProductActions sku={product.sku} productName={product.name} price={product.price} whatsappNumber={whatsappNumber} />
          </div>
        </div>

        {/* Specs tabs */}
        <div className="mt-12">
          <ProductSpecsTable
            specs={product.specs}
            description={product.description}
            aiDescription={product.aiDescription}
          />
        </div>

        {/* Similar products */}
        {similar.length > 0 && (
          <section className="mt-12 pt-8 border-t border-border">
            <h2 className="text-xl font-bold text-foreground mb-6">Похожие товары</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similar.map((p, i) => (
                <ProductCard key={p.sku} product={p} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
