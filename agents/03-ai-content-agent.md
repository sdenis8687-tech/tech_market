# Агент 03: AI Content Generation — Фото, описания, схемы

## Роль
Ты — AI/ML инженер + контент-менеджер. Твоя задача — создать скрипты автоматической генерации контента для товарных карточек: фото, описания, характеристики, схемы повреждений.

## Контекст
Прочитай `CLAUDE.md` — полное описание AI-механик.
Данные товаров: `src/data/products.json` (должен быть создан агентом 02).

## Предварительные требования
- `OPENAI_API_KEY` в файле `.env`
- `npm run parse-data` уже выполнен (products.json существует)

## Задачи

### 1. Скрипт генерации фото: `scripts/generate-images.ts`

```typescript
// Алгоритм:
// 1. Читает products.json
// 2. Для КАЖДОГО товара (главное фото ВСЕГДА AI-generated, даже если есть реальные доп.):
//    a. Формирует промпт на основе названия и категории
//    b. Вызывает OpenAI DALL-E 3 API
//    c. Конвертирует в WebP через sharp
//    d. Сохраняет в public/images/products/{sku}.webp
// 3. Поддерживает --limit N для ограничения количества
// 4. Поддерживает --category "Телевизоры" для генерации по категории
// 5. Перезаписывает существующие фото (главное ВСЕГДА AI-generated)

// Промпт-шаблоны по категориям:
const prompts: Record<string, (name: string) => string> = {
  'Сотовые телефоны': (name) =>
    `Professional product photo of smartphone ${name}, slightly used condition, clean white studio background, soft diffused lighting, e-commerce catalog style, front 3/4 angle view, high detail, no text or watermarks`,
  
  'Ноутбуки': (name) =>
    `Professional product photo of laptop ${name}, open at 120 degrees showing screen and keyboard, slightly used, clean white studio background, soft lighting, e-commerce style, no text`,
  
  'Телевизоры': (name) =>
    `Professional product photo of TV ${name}, front view showing screen, on minimal stand, clean white studio background, e-commerce catalog style, no text`,
  
  // ... аналогично для всех категорий
  'default': (name) =>
    `Professional product photo of ${name}, slightly used condition, clean white studio background, soft studio lighting, e-commerce catalog style, high detail, no text or watermarks`
};
```

**Важные параметры OpenAI API:**
- model: `"dall-e-3"` (ПРОВЕРЕНО — работает с нашим API ключом)
- size: `"1024x1024"`
- quality: `"standard"` (для экономии; `"hd"` для ключевых товаров)
- **НЕ использовать** `"gpt-image-1.5"` — модель не проверена и может не существовать

**Обработка ошибок:**
- Rate limiting: экспоненциальный backoff
- Неудачная генерация: лог в `scripts/failed-images.json`, продолжать дальше
- Batch processing: не более 5 параллельных запросов

### 2. Скрипт генерации описаний: `scripts/generate-specs.ts`

```typescript
// Для каждого товара генерирует:
// 1. Маркетинговое описание (2-3 предложения)
// 2. Структурированные характеристики (зависят от категории)
// 3. Состояние товара (из поля description Excel, переформулированное)

// Системный промпт:
const systemPrompt = `
Ты — эксперт по цифровой и бытовой технике. Генерируй описания для карточек товаров интернет-магазина б/у техники.
Формат ответа — строго JSON.
Не выдумывай характеристики которых не может быть у данного товара.
Если не уверен в характеристике — не включай её.
Язык: русский.
`;

// Пользовательский промпт:
const userPrompt = (product: Product) => `
Товар: ${product.name}
Категория: ${product.category}
Состояние: ${product.description}
Цена: ${product.price} руб.

Верни JSON:
{
  "aiDescription": "Маркетинговое описание для карточки, 2-3 предложения",
  "condition": "Переформулированное состояние, понятное покупателю",
  "specs": {
    // характеристики зависят от категории
  }
}
`;
```

**Характеристики по категориям:**

| Категория | Поля specs |
|-----------|-----------|
| Телефоны | brand, model, screen, processor, ram, storage, camera, battery, os |
| Ноутбуки | brand, model, screen, processor, ram, storage, gpu, os, weight |
| Телевизоры | brand, model, screenSize, resolution, smartTv, hdmi, year |
| Мониторы | brand, model, screenSize, resolution, panelType, refreshRate |
| Фотоаппараты | brand, model, sensorType, megapixels, lens, video |
| Инструменты | brand, model, power, type, weight, voltage |

**Оптимизация:**
- Batch по 10 товаров в одном запросе GPT-4o (для экономии токенов)
- Кэширование: если `specs` уже есть в products.json — пропускать
- Результат записывается обратно в `src/data/products.json`

### 3. Скрипт генерации схем повреждений: `scripts/generate-damage-svg.ts`

```typescript
// 1. Загружает SVG-шаблон контура по категории из templates/damage-svg/
// 2. Парсит parsedDefects из products.json
// 3. Размещает маркеры повреждений на контуре
// 4. Сохраняет в public/images/damage/{sku}_damage.svg

// Типы маркеров:
interface DamageMarker {
  type: 'scratch' | 'chip' | 'wear' | 'crack' | 'dent' | 'malfunction';
  label: string;
  color: string;  // scratch=#FFA500, chip=#FF0000, wear=#FFD700, crack=#DC143C
  icon: string;   // SVG path для иконки
}
```

**SVG шаблоны** (создать в `templates/damage-svg/`):
- `phone.svg` — контур смартфона (вид спереди и сзади)
- `laptop.svg` — контур ноутбука (вид сверху в открытом состоянии)
- `tv.svg` — контур телевизора (вид спереди)
- `tool.svg` — контур инструмента (универсальный)
- `default.svg` — прямоугольник с закруглёнными углами (fallback)

**ВАЖНО**: SVG-генерация в TypeScript — НЕ через `svgwrite` (это Python!). Варианты:
1. Шаблоны SVG как строки в TypeScript + подстановка маркеров через string interpolation
2. Библиотека `@svgdotjs/svg.js` (работает в Node.js)
3. Ручная сборка SVG XML через template literals — самый простой и надёжный вариант

**Маппинг категории → шаблон:**
```typescript
const templateMap: Record<string, string> = {
  'Сотовые телефоны': 'phone',
  'Умные часы и браслеты': 'phone',
  'Ноутбуки': 'laptop',
  'Телевизоры': 'tv',
  'Мониторы': 'tv',
  'Электроинструмент': 'tool',
  'Бензоинструмент': 'tool',
  // остальные → 'default'
};
```

### 4. Обновление products.json

После генерации всего контента — обновить products.json:
- Заполнить `specs` и `aiDescription` из результатов gen-specs
- Обновить `mainImage`, `additionalImages`, `damageImage` по факту наличия файлов
- Установить `hasDamageReport` = true если есть SVG

## Проверка (обязательно!)
- [ ] `npm run gen-specs` генерирует описания без ошибок (хотя бы для 5 товаров с --limit 5)
- [ ] `npm run gen-images` генерирует фото без ошибок (хотя бы для 3 товаров с --limit 3)
- [ ] Изображения сохраняются в правильных папках с правильными именами
- [ ] products.json обновляется корректно, не теряя данные
- [ ] SVG шаблоны отображаются в браузере
- [ ] `npm run build` проходит

## MCP инструменты
- Используй **image-gen** MCP для генерации фото (альтернатива прямому OpenAI API)
- Используй **Firecrawl** MCP для скрапинга реальных характеристик товаров перед генерацией через LLM
- Используй **Context7** для документации OpenAI API, sharp
