import { getAllProducts, getCategories } from './products';

export function buildCatalogContext(): string {
  const categories = getCategories();
  const products = getAllProducts();

  const lines = categories.map((cat) => {
    const catProducts = products.filter((p) => p.category === cat.name);
    const prices = catProducts.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return `- ${cat.name}: ${cat.count} шт, от ${min} до ${max} ₽`;
  });

  return `Магазин: ПРОСТО 585 TECH, СПб, Мебельная, 12.
Всего ${products.length} товаров б/у с гарантией 14 дней.

Категории:
${lines.join('\n')}`;
}

export function buildProductList(): string {
  const products = getAllProducts();
  return products
    .map((p) => `[${p.sku}] ${p.name} | ${p.category} | ${p.price}₽ | ${p.conditionGrade}`)
    .join('\n');
}
