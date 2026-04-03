/**
 * AI Specs & Description Generation Script
 *
 * Uses OpenAI GPT-4o to generate:
 *   - Marketing descriptions (aiDescription)
 *   - Technical specs (specs)
 *   - Condition text (conditionText)
 *   - Estimated new price + savings percentage
 *
 * Batches 10 products per API call for token efficiency.
 *
 * Usage:
 *   npm run gen-specs                 # All products
 *   npm run gen-specs -- --limit 20   # First 20 products
 *
 * Requires OPENAI_API_KEY in .env
 */

import * as fs from 'fs';
import * as path from 'path';
import OpenAI from 'openai';
import type { Product, ProductSpecs, ProductsData } from '../src/types/product';

// --- Load .env ---
const ROOT = path.resolve(__dirname, '..');
const envPath = path.join(ROOT, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

// --- Configuration ---
const PRODUCTS_JSON = path.join(ROOT, 'src/data/products.json');

const BATCH_SIZE = 1;
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 2000;

// --- Category-specific spec fields for the prompt ---
const categorySpecFields: Record<string, string[]> = {
  'Сотовые телефоны': ['brand', 'model', 'screen', 'processor', 'ram', 'storage', 'camera', 'battery', 'os'],
  'Ноутбуки': ['brand', 'model', 'screen', 'processor', 'ram', 'storage', 'gpu', 'os', 'weight'],
  'Телевизоры': ['brand', 'model', 'screenSize', 'resolution', 'smartTv', 'hdmi', 'year'],
  'Мониторы': ['brand', 'model', 'screenSize', 'resolution', 'panelType', 'refreshRate'],
  'Фотоаппараты': ['brand', 'model', 'sensorType', 'megapixels', 'lens', 'video'],
  'Колонки': ['brand', 'model', 'power', 'connectivity', 'batteryLife'],
  'Музыкальные центры': ['brand', 'model', 'power', 'connectivity', 'mediaFormats'],
  'Проекторы': ['brand', 'model', 'resolution', 'brightness', 'technology', 'connectivity'],
  'Игровые приставки': ['brand', 'model', 'storage', 'generation', 'connectivity'],
  'Электроинструмент': ['brand', 'model', 'power', 'type', 'weight', 'voltage'],
  'Бензоинструмент': ['brand', 'model', 'enginePower', 'engineVolume', 'weight', 'fuelType'],
  'Ручной инструмент': ['brand', 'model', 'type', 'material', 'size'],
  'Строительный инструмент': ['brand', 'model', 'type', 'power', 'weight'],
  'Пневмоинструмент': ['brand', 'model', 'type', 'pressure', 'airConsumption'],
  'Сварочное оборудование': ['brand', 'model', 'weldingType', 'current', 'voltage', 'weight'],
  'Пылесосы': ['brand', 'model', 'power', 'type', 'filterType', 'dustCapacity'],
  'Товары для кухни': ['brand', 'model', 'type', 'power', 'capacity'],
  'Швейные машины': ['brand', 'model', 'stitchTypes', 'speed', 'features'],
  'Рации': ['brand', 'model', 'range', 'channels', 'batteryLife'],
  'Умные часы и браслеты': ['brand', 'model', 'screen', 'battery', 'waterResistance', 'sensors'],
  'Зарядные устройства': ['brand', 'model', 'power', 'ports', 'fastCharging'],
  'Аксессуары для компьютеров': ['brand', 'model', 'type', 'connectivity', 'features'],
  'Прочее': ['brand', 'model', 'type', 'features'],
};

function getSpecFields(category: string): string[] {
  return categorySpecFields[category] ?? categorySpecFields['Прочее'];
}

// --- System prompt ---
const SYSTEM_PROMPT = `Ты — эксперт по цифровой и бытовой технике. Генерируй описания для карточек товаров интернет-магазина б/у техники "ПРОСТО 585 TECH".

Правила:
- Формат ответа — строго JSON массив.
- Не выдумывай характеристики, которых не может быть у данного товара.
- Если не уверен в характеристике — не включай её.
- Описание (aiDescription) — 2-3 предложения, привлекательное маркетинговое описание на русском языке.
- Состояние (conditionText) — переформулируй описание ломбарда в понятное покупателю описание на русском.
- Характеристики (specs) — только те, что реально соответствуют данной модели.
- Цена нового (estimatedNewPrice) — оценка рыночной цены нового аналога в рублях.
- Язык: русский.`;

// --- Build batch prompt ---
function buildBatchPrompt(batch: Product[]): string {
  const items = batch.map((p, i) => {
    const fields = getSpecFields(p.category);
    return `${i + 1}. Артикул (sku): "${p.sku}"
   Товар: "${p.name}"
   Категория: ${p.category}
   Состояние (из ломбарда): "${p.description}"
   Цена б/у: ${p.price} руб.
   Поля specs для этой категории: [${fields.join(', ')}]`;
  });

  return `Для каждого товара из списка ниже верни JSON массив объектов в том же порядке.

Каждый объект должен содержать:
{
  "sku": "артикул товара (скопируй из входных данных)",
  "aiDescription": "Маркетинговое описание 2-3 предложения на русском",
  "conditionText": "Понятное покупателю описание состояния на русском",
  "specs": { /* только релевантные поля из списка для категории */ },
  "estimatedNewPrice": число_или_null
}

Список товаров:
${items.join('\n\n')}

Верни ТОЛЬКО JSON массив, без markdown оформления, без \`\`\`json блоков.`;
}

// --- CLI argument parsing ---
function parseArgs(): { limit: number | null } {
  const args = process.argv.slice(2);
  let limit: number | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit' && args[i + 1]) {
      limit = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return { limit };
}

// --- Helpers ---
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBackoffDelay(attempt: number): number {
  return BASE_DELAY_MS * Math.pow(2, attempt) + Math.random() * 1000;
}

// --- Batch processing with GPT-4o ---
interface SpecsResult {
  sku: string;
  aiDescription: string;
  conditionText: string;
  specs: ProductSpecs;
  estimatedNewPrice: number | null;
}

async function processBatch(
  openai: OpenAI,
  batch: Product[],
  batchIndex: number,
  totalBatches: number,
): Promise<SpecsResult[]> {
  const prompt = buildBatchPrompt(batch);

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      console.log(`  Batch ${batchIndex + 1}/${totalBatches} (attempt ${attempt + 1})...`);

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
        response_format: { type: 'json_object' },
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content in GPT response');
      }

      // Parse the JSON response
      const parsed = JSON.parse(content);

      // GPT with response_format json_object wraps in an object; handle many cases
      let results: SpecsResult[];
      if (Array.isArray(parsed)) {
        results = parsed;
      } else if (parsed.products && Array.isArray(parsed.products)) {
        results = parsed.products;
      } else if (parsed.items && Array.isArray(parsed.items)) {
        results = parsed.items;
      } else if (parsed.results && Array.isArray(parsed.results)) {
        results = parsed.results;
      } else {
        // Try to find an array in the object values
        const arrayValue = Object.values(parsed).find((v) => Array.isArray(v));
        if (arrayValue) {
          results = arrayValue as SpecsResult[];
        } else if (parsed.sku && parsed.aiDescription) {
          // Single object returned instead of array
          results = [parsed as SpecsResult];
        } else {
          // Try interpreting keys as SKUs: { "890000...": {...}, "890000...": {...} }
          const skuEntries = Object.entries(parsed).filter(([k]) => /^\d{10,}$/.test(k));
          if (skuEntries.length > 0) {
            results = skuEntries.map(([sku, val]) => ({ sku, ...(val as object) } as SpecsResult));
          } else {
            console.warn('  Could not parse GPT response, using individual calls for this batch');
            results = [];
          }
        }
      }

      // Validate: ensure we got results for all batch items
      if (results.length !== batch.length) {
        console.warn(
          `  Warning: Expected ${batch.length} results, got ${results.length}. Matching by index...`,
        );
      }

      // Attach SKU from batch if missing in results
      return results.map((r, i) => ({
        ...r,
        sku: r.sku || batch[i]?.sku || '',
      }));
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`  Batch ${batchIndex + 1} attempt ${attempt + 1} failed: ${errMsg}`);

      if (attempt < MAX_RETRIES - 1) {
        const backoff = getBackoffDelay(attempt);
        console.log(`  Retrying in ${Math.round(backoff / 1000)}s...`);
        await delay(backoff);
      }
    }
  }

  console.error(`  Batch ${batchIndex + 1} FAILED after ${MAX_RETRIES} attempts.`);
  return [];
}

// --- Merge results back into products ---
function mergeResults(products: Product[], allResults: SpecsResult[]): number {
  const resultMap = new Map<string, SpecsResult>();
  for (const r of allResults) {
    if (r.sku) {
      resultMap.set(r.sku, r);
    }
  }

  let updatedCount = 0;

  for (const product of products) {
    const result = resultMap.get(product.sku);
    if (!result) continue;

    if (result.aiDescription) {
      product.aiDescription = result.aiDescription;
    }
    if (result.conditionText) {
      product.conditionText = result.conditionText;
    }
    if (result.specs && Object.keys(result.specs).length > 0) {
      product.specs = result.specs;
    }
    if (result.estimatedNewPrice && result.estimatedNewPrice > 0) {
      product.estimatedNewPrice = result.estimatedNewPrice;
      // Calculate savings percent
      if (product.price < result.estimatedNewPrice) {
        product.savingsPercent = Math.round(
          ((result.estimatedNewPrice - product.price) / result.estimatedNewPrice) * 100,
        );
      }
    }

    updatedCount++;
  }

  return updatedCount;
}

// --- Main ---
async function main(): Promise<void> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes('ваш-ключ')) {
    console.error('ERROR: OPENAI_API_KEY is not set or is a placeholder.');
    console.error('Please set it in .env file. See .env.example for instructions.');
    process.exit(1);
  }

  const openai = new OpenAI({ apiKey });
  const { limit } = parseArgs();

  // Load products
  console.log('Loading products...');
  const data: ProductsData = JSON.parse(fs.readFileSync(PRODUCTS_JSON, 'utf-8'));
  const allProducts = data.products;

  // Filter out products that already have specs
  let productsToProcess = allProducts.filter(
    (p) => !p.specs || !p.aiDescription,
  );
  console.log(
    `Products needing specs: ${productsToProcess.length}/${allProducts.length}`,
  );

  // Apply limit
  if (limit !== null && limit > 0) {
    productsToProcess = productsToProcess.slice(0, limit);
    console.log(`Limited to ${limit} products`);
  }

  if (productsToProcess.length === 0) {
    console.log('All products already have specs. Nothing to do.');
    return;
  }

  // Split into batches
  const batches: Product[][] = [];
  for (let i = 0; i < productsToProcess.length; i += BATCH_SIZE) {
    batches.push(productsToProcess.slice(i, i + BATCH_SIZE));
  }

  console.log(`\nProcessing ${productsToProcess.length} products in ${batches.length} batches of up to ${BATCH_SIZE}...\n`);

  const allResults: SpecsResult[] = [];

  for (let i = 0; i < batches.length; i++) {
    const batchProducts = batches[i];
    console.log(
      `\nBatch ${i + 1}/${batches.length}: ${batchProducts.map((p) => p.sku).join(', ')}`,
    );

    const results = await processBatch(openai, batchProducts, i, batches.length);
    allResults.push(...results);

    // Small delay between batches to avoid rate limiting
    if (i < batches.length - 1) {
      await delay(1000);
    }
  }

  // Merge results back into all products (not just the filtered ones)
  console.log('\nMerging results into products.json...');
  const updatedCount = mergeResults(allProducts, allResults);

  // Update meta and save
  data.meta.generatedAt = new Date().toISOString();
  fs.writeFileSync(PRODUCTS_JSON, JSON.stringify(data, null, 2), 'utf-8');

  // Summary
  console.log('\n========================================');
  console.log(`  Specs generation complete!`);
  console.log(`  Processed: ${productsToProcess.length}`);
  console.log(`  Updated:   ${updatedCount}`);
  console.log(`  Skipped:   ${allProducts.length - productsToProcess.length} (already had specs)`);
  console.log(`  Saved:     ${PRODUCTS_JSON}`);
  console.log('========================================');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
