import { NextRequest, NextResponse } from 'next/server';
import { getOpenAIClient } from '@/lib/openai';
import { getAllProducts, getCategories } from '@/lib/products';
import type { Product } from '@/types/product';

const searchCache = new Map<string, { results: Product[]; explanation: string; ts: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 min

export async function POST(req: NextRequest) {
  const { query } = await req.json();
  if (!query || typeof query !== 'string') {
    return NextResponse.json({ results: [], explanation: 'Пустой запрос' }, { status: 400 });
  }

  const q = query.trim().toLowerCase();

  // Check cache
  const cached = searchCache.get(q);
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return NextResponse.json({ results: cached.results, explanation: cached.explanation });
  }

  const products = getAllProducts();

  // Always do text search first — it's fast and catches exact matches
  const textResults = textSearch(products, q);

  const client = getOpenAIClient();
  if (!client) {
    return NextResponse.json({
      results: textResults,
      explanation: `Найдено ${textResults.length} товаров по запросу "${query}"`,
    });
  }

  try {
    const categories = getCategories();
    const categoryNames = categories.map((c) => c.name).join(', ');

    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Ты — AI-ассистент магазина б/у техники "ПРОСТО 585". Пользователь ищет товар.
Проанализируй запрос и верни JSON:
{
  "categories": ["точные названия подходящих категорий из списка"],
  "minPrice": null или число,
  "maxPrice": null или число,
  "keywords": ["ключевые слова для поиска в названиях товаров — включи синонимы и вариации"],
  "explanation": "Краткое объяснение результатов на русском (1 предложение)"
}
Доступные категории: ${categoryNames}
Возвращай ТОЛЬКО существующие категории из списка!
ВАЖНО: в keywords добавляй все возможные варианты написания, транслитерацию и синонимы. Например для "триммер" добавь: ["триммер", "trimmer", "бензотриммер", "электротриммер", "коса"]. Для "ноут" добавь: ["ноутбук", "ноут", "laptop"]. Это увеличит точность поиска.`,
        },
        { role: 'user', content: query },
      ],
    });

    const parsed = JSON.parse(response.choices[0].message.content || '{}');

    let aiResults = products;

    // Filter by categories
    if (parsed.categories?.length > 0) {
      aiResults = aiResults.filter((p) =>
        parsed.categories.some((cat: string) => p.category.toLowerCase() === cat.toLowerCase()),
      );
    }

    // Filter by price
    if (parsed.minPrice != null) {
      aiResults = aiResults.filter((p) => p.price >= parsed.minPrice);
    }
    if (parsed.maxPrice != null) {
      aiResults = aiResults.filter((p) => p.price <= parsed.maxPrice);
    }

    // Filter by keywords
    if (parsed.keywords?.length > 0) {
      const keywords = parsed.keywords.map((k: string) => k.toLowerCase());
      const keywordFiltered = aiResults.filter((p) =>
        keywords.some((kw: string) =>
          p.name.toLowerCase().includes(kw) ||
          (p.aiDescription && p.aiDescription.toLowerCase().includes(kw)) ||
          (p.specs?.brand && String(p.specs.brand).toLowerCase().includes(kw)) ||
          (p.specs?.model && String(p.specs.model).toLowerCase().includes(kw)) ||
          (p.specs?.type && String(p.specs.type).toLowerCase().includes(kw))
        ),
      );
      if (keywordFiltered.length > 0) {
        aiResults = keywordFiltered;
      }
    }

    // Merge: text matches first (exact hits), then AI results that aren't duplicates
    const seenSkus = new Set<string>();
    const merged: Product[] = [];

    // Text results go first — these are exact name/category matches
    for (const p of textResults) {
      if (!seenSkus.has(p.sku)) {
        seenSkus.add(p.sku);
        merged.push(p);
      }
    }
    // Then AI results
    for (const p of aiResults) {
      if (!seenSkus.has(p.sku)) {
        seenSkus.add(p.sku);
        merged.push(p);
      }
    }

    const results = merged.slice(0, 20);
    const explanation = parsed.explanation || `Найдено ${results.length} товаров`;

    searchCache.set(q, { results, explanation, ts: Date.now() });

    return NextResponse.json({ results, explanation });
  } catch {
    return NextResponse.json({
      results: textResults,
      explanation: `Найдено ${textResults.length} товаров`,
    });
  }
}

function textSearch(products: Product[], query: string): Product[] {
  // Score-based search: exact name match first, then partial, then description/specs
  const scored: Array<{ product: Product; score: number }> = [];

  for (const p of products) {
    let score = 0;
    const name = p.name.toLowerCase();
    const cat = p.category.toLowerCase();
    const desc = p.aiDescription?.toLowerCase() || '';
    const brand = p.specs?.brand ? String(p.specs.brand).toLowerCase() : '';
    const model = p.specs?.model ? String(p.specs.model).toLowerCase() : '';
    const specType = p.specs?.type ? String(p.specs.type).toLowerCase() : '';

    // Exact name match is highest
    if (name.includes(query)) score += 100;
    // Category match
    if (cat.includes(query)) score += 50;
    // SKU match
    if (p.sku.includes(query)) score += 80;
    // Brand/model match
    if (brand.includes(query)) score += 60;
    if (model.includes(query)) score += 60;
    if (specType.includes(query)) score += 40;
    // Description match
    if (desc.includes(query)) score += 20;
    // Raw description
    if (p.description.toLowerCase().includes(query)) score += 10;

    if (score > 0) {
      scored.push({ product: p, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((s) => s.product)
    .slice(0, 20);
}
