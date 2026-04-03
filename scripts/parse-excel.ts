import * as XLSX from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';
import type { Product, Category, ConditionGrade, ProductsData } from '../src/types/product';

const ROOT = path.resolve(__dirname, '..');
const EXCEL_FILE = path.join(ROOT, 'остатки мебельная для сайта.xlsx');
const PRODUCTS_OUT = path.join(ROOT, 'src/data/products.json');
const CATEGORIES_OUT = path.join(ROOT, 'src/data/categories.json');

// --- Transliteration ---
const TRANSLIT_MAP: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
  'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
  'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
  'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
  'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
};

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .split('')
    .map((ch) => TRANSLIT_MAP[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// --- Condition grading ---
function parseConditionGrade(description: string): ConditionGrade {
  const d = description.toLowerCase();
  if (d.includes('скол') || d.includes('трещин') || d.includes('не работает') || d.includes('не раб.')) {
    return 'fair';
  }
  if (d.includes('деф.цар') || d.includes('царап') || d.includes('потерт')) {
    return 'good';
  }
  if (d.includes('отл.сост') || d.includes('отличн')) {
    return 'excellent';
  }
  // Default: if "б/у" without specific damage markers → good
  return 'good';
}

function conditionGradeText(grade: ConditionGrade): string {
  switch (grade) {
    case 'excellent': return 'Практически без следов использования';
    case 'good': return 'Незначительные следы эксплуатации, не влияют на работу';
    case 'fair': return 'Заметные следы использования. Полностью работоспособен';
  }
}

// --- Defect parsing ---
function parseDefects(description: string): string[] {
  const defects: string[] = [];
  const d = description.toLowerCase();
  if (d.includes('деф.цар') || d.includes('царап')) defects.push('царапины');
  if (d.includes('потерт')) defects.push('потёртости');
  if (d.includes('скол')) defects.push('сколы');
  if (d.includes('трещин')) defects.push('трещины');
  if (d.includes('не работает') || d.includes('не раб.')) defects.push('неисправность');
  if (d.includes('ёмкость акб снижена') || d.includes('емкость акб')) defects.push('снижена ёмкость АКБ');
  if (d.includes('вмятин')) defects.push('вмятины');
  return defects;
}

// --- Image scanning ---
function findImages(sku: string): { mainImage: string; additionalImages: string[]; hasRealPhoto: boolean; damageImage: string | null; hasDamageReport: boolean } {
  const additionalDir = path.join(ROOT, 'public/images/additional');
  const damageDir = path.join(ROOT, 'public/images/damage');

  const mainImage = `/images/products/${sku}.webp`;

  // Scan additional photos — use actual file extension on disk
  const additionalImages: string[] = [];
  let hasRealPhoto = false;
  if (fs.existsSync(additionalDir)) {
    const files = fs.readdirSync(additionalDir);
    const skuFiles = files
      .filter((f) => f.startsWith(`${sku}_`))
      .sort();
    if (skuFiles.length > 0) {
      hasRealPhoto = true;
      for (const f of skuFiles) {
        additionalImages.push(`/images/additional/${f}`);
      }
    }
  }

  // Damage SVG
  let damageImage: string | null = null;
  let hasDamageReport = false;
  const damageFile = path.join(damageDir, `${sku}_damage.svg`);
  if (fs.existsSync(damageFile)) {
    damageImage = `/images/damage/${sku}_damage.svg`;
    hasDamageReport = true;
  }

  return { mainImage, additionalImages, hasRealPhoto, damageImage, hasDamageReport };
}

// --- Category icons (Lucide) ---
const CATEGORY_ICONS: Record<string, string> = {
  'Сотовые телефоны': 'Smartphone',
  'Ноутбуки': 'Laptop',
  'Телевизоры': 'Tv',
  'Мониторы': 'Monitor',
  'Фотоаппараты': 'Camera',
  'Колонки': 'Speaker',
  'Музыкальные центры': 'Music',
  'Проекторы': 'Projector',
  'Игровые приставки': 'Gamepad2',
  'Электроинструмент': 'Wrench',
  'Бензоинструмент': 'Fuel',
  'Ручной инструмент': 'Hammer',
  'Строительный инструмент': 'HardHat',
  'Пневмоинструмент': 'Wind',
  'Сварочное оборудование': 'Flame',
  'Пылесосы': 'Fan',
  'Товары для кухни': 'ChefHat',
  'Швейные машины': 'Scissors',
  'Рации': 'Radio',
  'Умные часы и браслеты': 'Watch',
  'Зарядные устройства': 'BatteryCharging',
  'Аксессуары для компьютеров': 'Mouse',
  'Прочее': 'Package',
};

// --- Main ---
function main() {
  console.log('📦 Parsing Excel...');
  const wb = XLSX.readFile(EXCEL_FILE);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 });

  // Skip header
  const dataRows = rows.slice(1).filter((row) => row.length >= 7 && row[3]);

  console.log(`  Found ${dataRows.length} products`);

  const categoryMap = new Map<string, number>();
  const skuSet = new Set<string>();

  // Orphan SKU to ignore
  const IGNORED_SKUS = new Set(['890000654260']);

  const products: Product[] = [];

  for (const row of dataRows) {
    const [city, address, name, skuRaw, category, description, priceRaw] = row;

    const sku = String(skuRaw).trim();
    if (IGNORED_SKUS.has(sku)) continue;

    if (skuSet.has(sku)) {
      console.warn(`  ⚠️  Duplicate SKU: ${sku}, skipping`);
      continue;
    }
    skuSet.add(sku);

    const price = typeof priceRaw === 'number' ? priceRaw : parseInt(String(priceRaw).replace(/\s/g, ''), 10);
    const categoryName = String(category).trim();
    const desc = String(description || '').trim();

    categoryMap.set(categoryName, (categoryMap.get(categoryName) || 0) + 1);

    const conditionGrade = parseConditionGrade(desc);
    const images = findImages(sku);

    products.push({
      sku,
      name: String(name).trim(),
      category: categoryName,
      categorySlug: toSlug(categoryName),
      price,
      description: desc,
      city: String(city).trim(),
      address: String(address).trim(),
      conditionGrade,
      conditionText: conditionGradeText(conditionGrade),
      parsedDefects: parseDefects(desc),
      estimatedNewPrice: null,
      savingsPercent: null,
      checklist: null,
      includedItems: null,
      specs: null,
      aiDescription: null,
      ...images,
    });
  }

  // Sort by category then name
  products.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  // Build categories
  const categories: Category[] = Array.from(categoryMap.entries())
    .map(([name, count]) => ({
      name,
      slug: toSlug(name),
      count,
      icon: CATEGORY_ICONS[name] || 'Package',
    }))
    .sort((a, b) => b.count - a.count);

  // Ensure output directories exist
  const dataDir = path.dirname(PRODUCTS_OUT);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const productsData: ProductsData = {
    products,
    meta: {
      totalProducts: products.length,
      categories: categories.length,
      generatedAt: new Date().toISOString(),
      source: 'остатки мебельная для сайта.xlsx',
    },
  };

  fs.writeFileSync(PRODUCTS_OUT, JSON.stringify(productsData, null, 2), 'utf-8');
  fs.writeFileSync(CATEGORIES_OUT, JSON.stringify(categories, null, 2), 'utf-8');

  console.log(`✅ Done!`);
  console.log(`  Products: ${products.length}`);
  console.log(`  Categories: ${categories.length}`);
  console.log(`  With real photos: ${products.filter((p) => p.hasRealPhoto).length}`);
  console.log(`  Output: ${PRODUCTS_OUT}`);
  console.log(`  Output: ${CATEGORIES_OUT}`);
}

main();
