/**
 * AI Image Generation Script
 *
 * Generates product photos using OpenAI DALL-E 3 API.
 * Each product gets a studio-quality AI-generated main image.
 *
 * Usage:
 *   npm run gen-images                          # All products
 *   npm run gen-images -- --limit 5             # First 5 products
 *   npm run gen-images -- --category "Ноутбуки" # Only laptops
 *
 * Requires OPENAI_API_KEY in .env
 */

import * as fs from 'fs';
import * as path from 'path';
import OpenAI from 'openai';
import sharp from 'sharp';
import type { Product, ProductsData } from '../src/types/product';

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
const OUTPUT_DIR = path.join(ROOT, 'public/images/products');
const FAILED_LOG = path.join(ROOT, 'scripts/failed-images.json');

const MAX_CONCURRENT = 5;
const MAX_RETRIES = 5;
const BASE_DELAY_MS = 2000;

// --- Category-specific DALL-E prompts ---
const categoryPrompts: Record<string, (name: string) => string> = {
  'Сотовые телефоны': (name) =>
    `Professional product photo of smartphone ${name}, slightly used condition, clean white studio background, soft diffused lighting, e-commerce catalog style, front 3/4 angle view, high detail, no text or watermarks, photorealistic`,

  'Ноутбуки': (name) =>
    `Professional product photo of laptop ${name}, open at 120 degrees showing screen and keyboard, slightly used, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Телевизоры': (name) =>
    `Professional product photo of TV ${name}, front view showing screen, on minimal stand, clean white studio background, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Мониторы': (name) =>
    `Professional product photo of computer monitor ${name}, front view, on stand, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Фотоаппараты': (name) =>
    `Professional product photo of camera ${name}, 3/4 angle view showing lens and body, clean white studio background, soft diffused lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Колонки': (name) =>
    `Professional product photo of speaker ${name}, front 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Музыкальные центры': (name) =>
    `Professional product photo of music system ${name}, front view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Проекторы': (name) =>
    `Professional product photo of projector ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Игровые приставки': (name) =>
    `Professional product photo of gaming console ${name}, 3/4 angle view with controller, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Электроинструмент': (name) =>
    `Professional product photo of power tool ${name}, 3/4 angle view, clean white studio background, soft diffused lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Бензоинструмент': (name) =>
    `Professional product photo of gasoline-powered tool ${name}, side view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Ручной инструмент': (name) =>
    `Professional product photo of hand tool ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Строительный инструмент': (name) =>
    `Professional product photo of construction tool ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Пневмоинструмент': (name) =>
    `Professional product photo of pneumatic tool ${name}, side view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Сварочное оборудование': (name) =>
    `Professional product photo of welding equipment ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Пылесосы': (name) =>
    `Professional product photo of vacuum cleaner ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Товары для кухни': (name) =>
    `Professional product photo of kitchen appliance ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Швейные машины': (name) =>
    `Professional product photo of sewing machine ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Рации': (name) =>
    `Professional product photo of walkie-talkie radio ${name}, front view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Умные часы и браслеты': (name) =>
    `Professional product photo of smartwatch ${name}, 3/4 angle view showing watch face and band, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Зарядные устройства': (name) =>
    `Professional product photo of charger ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce catalog style, no text or watermarks, photorealistic`,

  'Аксессуары для компьютеров': (name) =>
    `Professional product photo of computer accessory ${name}, 3/4 angle view, clean white studio background, soft lighting, e-commerce style, no text or watermarks, photorealistic`,

  'Прочее': (name) =>
    `Professional product photo of ${name}, slightly used condition, clean white studio background, soft studio lighting, e-commerce catalog style, high detail, no text or watermarks, photorealistic`,
};

function getPrompt(category: string, productName: string): string {
  const fn = categoryPrompts[category] ?? categoryPrompts['Прочее'];
  return fn(productName);
}

// --- CLI argument parsing ---
function parseArgs(): { limit: number | null; category: string | null } {
  const args = process.argv.slice(2);
  let limit: number | null = null;
  let category: string | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit' && args[i + 1]) {
      limit = parseInt(args[i + 1], 10);
      i++;
    }
    if (args[i] === '--category' && args[i + 1]) {
      category = args[i + 1];
      i++;
    }
  }

  return { limit, category };
}

// --- Exponential backoff with jitter ---
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getBackoffDelay(attempt: number): number {
  const exponential = BASE_DELAY_MS * Math.pow(2, attempt);
  const jitter = Math.random() * 1000;
  return exponential + jitter;
}

// --- Concurrency pool ---
async function processWithConcurrency<T>(
  items: T[],
  maxConcurrent: number,
  processor: (item: T, index: number) => Promise<void>,
): Promise<void> {
  let currentIndex = 0;

  async function worker(): Promise<void> {
    while (currentIndex < items.length) {
      const index = currentIndex++;
      await processor(items[index], index);
    }
  }

  const workers = Array.from({ length: Math.min(maxConcurrent, items.length) }, () => worker());
  await Promise.all(workers);
}

// --- Single image generation with retry ---
async function generateImage(
  openai: OpenAI,
  product: Product,
  failedLog: FailedImage[],
): Promise<boolean> {
  const outputPath = path.join(OUTPUT_DIR, `${product.sku}.webp`);
  const prompt = getPrompt(product.category, product.name);

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      console.log(`  [${product.sku}] Generating image (attempt ${attempt + 1}/${MAX_RETRIES})...`);
      console.log(`    Prompt: ${prompt.substring(0, 80)}...`);

      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
        response_format: 'b64_json',
      });

      const imageData = response.data?.[0]?.b64_json;
      if (!imageData) {
        throw new Error('No image data in response');
      }

      // Convert base64 PNG to WebP via sharp
      const pngBuffer = Buffer.from(imageData, 'base64');
      await sharp(pngBuffer)
        .webp({ quality: 85 })
        .toFile(outputPath);

      console.log(`  [${product.sku}] Saved: ${outputPath}`);
      return true;
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error(`  [${product.sku}] Attempt ${attempt + 1} failed: ${errMsg}`);

      // Check for rate limit error specifically
      if (errMsg.includes('rate_limit') || errMsg.includes('429')) {
        const backoff = getBackoffDelay(attempt);
        console.log(`  [${product.sku}] Rate limited. Waiting ${Math.round(backoff / 1000)}s...`);
        await delay(backoff);
      } else if (attempt < MAX_RETRIES - 1) {
        const backoff = getBackoffDelay(attempt);
        console.log(`  [${product.sku}] Retrying in ${Math.round(backoff / 1000)}s...`);
        await delay(backoff);
      }
    }
  }

  // All retries exhausted
  console.error(`  [${product.sku}] FAILED after ${MAX_RETRIES} attempts.`);
  failedLog.push({
    sku: product.sku,
    name: product.name,
    category: product.category,
    error: `Failed after ${MAX_RETRIES} attempts`,
    timestamp: new Date().toISOString(),
  });
  return false;
}

// --- Types ---
interface FailedImage {
  sku: string;
  name: string;
  category: string;
  error: string;
  timestamp: string;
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
  const { limit, category } = parseArgs();

  // Load products
  console.log('Loading products...');
  const data: ProductsData = JSON.parse(fs.readFileSync(PRODUCTS_JSON, 'utf-8'));
  let products = data.products;

  // Filter by category if specified
  if (category) {
    products = products.filter((p) => p.category === category);
    console.log(`Filtered to category "${category}": ${products.length} products`);
  }

  // Apply limit
  if (limit !== null && limit > 0) {
    products = products.slice(0, limit);
    console.log(`Limited to ${limit} products`);
  }

  if (products.length === 0) {
    console.log('No products to process.');
    return;
  }

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log(`\nGenerating images for ${products.length} products...`);
  console.log(`Max concurrent: ${MAX_CONCURRENT}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  const failedLog: FailedImage[] = [];
  let successCount = 0;

  await processWithConcurrency(products, MAX_CONCURRENT, async (product, index) => {
    console.log(`\n[${index + 1}/${products.length}] ${product.name} (${product.category})`);
    const success = await generateImage(openai, product, failedLog);
    if (success) successCount++;
  });

  // Save failed log
  if (failedLog.length > 0) {
    fs.writeFileSync(FAILED_LOG, JSON.stringify(failedLog, null, 2), 'utf-8');
    console.log(`\nFailed images log saved: ${FAILED_LOG}`);
  } else if (fs.existsSync(FAILED_LOG)) {
    // Clear old failures if all succeeded
    fs.unlinkSync(FAILED_LOG);
  }

  // Summary
  console.log('\n========================================');
  console.log(`  Image generation complete!`);
  console.log(`  Success: ${successCount}/${products.length}`);
  console.log(`  Failed:  ${failedLog.length}`);
  console.log('========================================');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
