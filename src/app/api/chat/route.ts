import { NextRequest } from 'next/server';
import { getOpenAIClient } from '@/lib/openai';
import { buildCatalogContext, buildProductList } from '@/lib/catalog-context';

export async function POST(req: NextRequest) {
  const { messages, productContext } = await req.json();

  const client = getOpenAIClient();
  if (!client) {
    return new Response(
      JSON.stringify({ error: 'AI недоступен. Свяжитесь с нами по телефону: +7 (904) 513-48-86' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const catalogContext = buildCatalogContext();
  const productList = buildProductList();

  let systemPrompt = `Ты — AI-консультант магазина б/у техники "ПРОСТО 585" в Санкт-Петербурге.
Адрес: Мебельная, 12. Телефон: +7 (904) 513-48-86.

Твои возможности:
- Помочь подобрать товар по потребностям и бюджету
- Рассказать о состоянии конкретного товара
- Сравнить товары между собой
- Объяснить характеристики простым языком

Правила:
- Отвечай кратко и по делу (2-4 предложения)
- Рекомендуй товары из каталога
- Если товара нет — честно скажи
- При рекомендации: **Название** — цена ₽ (артикул: XXX)
- Язык: русский, дружелюбный тон
- Все товары б/у с гарантией возврата 14 дней

${catalogContext}

Полный каталог (артикул | название | категория | цена | состояние):
${productList}`;

  if (productContext) {
    systemPrompt += `\n\nПользователь сейчас смотрит товар: ${productContext}`;
  }

  try {
    const stream = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      stream: true,
      temperature: 0.7,
      max_tokens: 500,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-10), // Keep last 10 messages for context
      ],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;
            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  } catch {
    return new Response(
      JSON.stringify({ error: 'Ошибка AI. Попробуйте позже.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
