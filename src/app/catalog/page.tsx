import { Suspense } from 'react';
import { CatalogClient } from './CatalogClient';
import { getAllProducts, getCategories, getPriceRange } from '@/lib/products';

export const metadata = {
  title: 'Каталог — ПРОСТО 585 TECH',
  description: 'Б/У техника с гарантией: смартфоны, ноутбуки, телевизоры и другая техника по выгодным ценам.',
};

export default function CatalogPage() {
  const products = getAllProducts();
  const categories = getCategories();
  const priceRange = getPriceRange();

  return (
    <Suspense>
      <CatalogClient products={products} categories={categories} priceRange={priceRange} />
    </Suspense>
  );
}
