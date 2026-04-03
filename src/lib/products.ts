import productsData from '@/data/products.json';
import categoriesData from '@/data/categories.json';
import type { Product, Category, ProductsData } from '@/types/product';

const data = productsData as ProductsData;
const categories = categoriesData as Category[];

export function getAllProducts(): Product[] {
  return data.products;
}

export function getProductBySku(sku: string): Product | null {
  return data.products.find((p) => p.sku === sku) ?? null;
}

export function getProductsByCategory(slug: string): Product[] {
  return data.products.filter((p) => p.categorySlug === slug);
}

export function searchProducts(query: string): Product[] {
  const q = query.toLowerCase();
  return data.products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.sku.includes(q) ||
      (p.aiDescription && p.aiDescription.toLowerCase().includes(q)) ||
      (p.specs?.brand && String(p.specs.brand).toLowerCase().includes(q)) ||
      (p.specs?.model && String(p.specs.model).toLowerCase().includes(q)) ||
      (p.specs?.type && String(p.specs.type).toLowerCase().includes(q))
  );
}

export function getCategories(): Category[] {
  return categories;
}

export function getCategoryBySlug(slug: string): Category | null {
  return categories.find((c) => c.slug === slug) ?? null;
}

export function getPriceRange(): { min: number; max: number } {
  const prices = data.products.map((p) => p.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function getProductsMeta() {
  return data.meta;
}
