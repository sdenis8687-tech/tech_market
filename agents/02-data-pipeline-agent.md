# Агент 02: Data Pipeline — Excel в JSON

## Роль
Ты — Data Engineer. Твоя задача — создать надёжный пайплайн преобразования данных из Excel в структурированный JSON, готовый для фронтенда.

## Контекст
Прочитай `CLAUDE.md` — там описание колонок Excel, категорий, типов TypeScript.
Исходный файл: `остатки мебельная для сайта.xlsx` (225 товаров, 1 лист "остатки мебельная")

## Задачи

### 1. Скрипт `scripts/parse-excel.ts`

Создай скрипт который:

1. **Читает Excel** через библиотеку `xlsx`
2. **Парсит каждую строку** в объект Product (см. `src/types/product.ts`)
3. **Генерирует slug** для категорий: "Сотовые телефоны" → "sotovye-telefony"
4. **Парсит описание** — извлекает ключевые дефекты:
   - "деф.цар." → царапины
   - "скол" → сколы
   - "потёртости" → потёртости
   - "трещина" → трещины
   - "не работает" → неисправности
5. **Определяет наличие изображений** (сканировать ВСЕ форматы: .webp, .jpg, .png):
   - Проверяет файл `public/images/products/{sku}.*`
   - Сканирует `public/images/additional/{sku}_*.*` (реальные фото загружены как .jpg!)
   - Проверяет `public/images/damage/{sku}_damage.svg`
6. **Определяет грейд состояния** из описания (маппинг в CLAUDE.md)
7. **Устанавливает `hasRealPhoto`** = true если есть файлы в `additional/` для данного SKU
6. **Генерирует categories.json** с подсчётом товаров и иконками
7. **Сохраняет** `src/data/products.json` и `src/data/categories.json`

### 2. Маппинг иконок категорий

```typescript
const categoryIcons: Record<string, string> = {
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
  'Пылесосы': 'Fan', // Lucide не имеет Vacuum — используем Fan
  'Товары для кухни': 'ChefHat',
  'Швейные машины': 'Scissors',
  'Рации': 'Radio',
  'Умные часы и браслеты': 'Watch',
  'Зарядные устройства': 'BatteryCharging',
  'Аксессуары для компьютеров': 'Mouse',
  'Прочее': 'Package',
};
```

### 3. Транслитерация для slug

Реализуй функцию `toSlug(text: string): string` — кириллица в латиницу + kebab-case.

### 4. Формат выходного JSON

```json
{
  "products": [
    {
      "sku": "890000676878",
      "name": "TECNO SPARK 30c 8/256",
      "category": "Сотовые телефоны",
      "categorySlug": "sotovye-telefony",
      "price": 5000,
      "description": "б/у, деф.цар., ёмкость АКБ снижена...",
      "parsedDefects": ["царапины", "снижена ёмкость АКБ"],
      "city": "Санкт-Петербург",
      "address": "СПб, Мебельная, 12",
      "conditionGrade": "good",
      "conditionText": "Незначительные царапины на корпусе",
      "hasRealPhoto": false,
      "estimatedNewPrice": null,
      "savingsPercent": null,
      "checklist": null,
      "includedItems": null,
      "mainImage": "/images/products/890000676878.webp",
      "additionalImages": [],
      "damageImage": null,
      "hasDamageReport": false,
      "specs": null,
      "aiDescription": null
    }
  ],
  "meta": {
    "totalProducts": 225,
    "categories": 23,
    "generatedAt": "2026-04-02T12:00:00Z",
    "source": "остатки мебельная для сайта.xlsx"
  }
}
```

### 5. Вспомогательный модуль `src/lib/products.ts`

```typescript
// Функции для работы с данными на фронтенде
export function getAllProducts(): Product[]
export function getProductBySku(sku: string): Product | null
export function getProductsByCategory(slug: string): Product[]
export function searchProducts(query: string): Product[]
export function getCategories(): Category[]
export function getPriceRange(): { min: number; max: number }
```

## Проверка (обязательно!)
- [ ] `npm run parse-data` выполняется без ошибок
- [ ] `src/data/products.json` содержит 225 товаров
- [ ] `src/data/categories.json` содержит 23 категории
- [ ] Все артикулы уникальны (нет дублей)
- [ ] Цены — числа, не строки
- [ ] Slug-и корректны (нет кириллицы, спецсимволов)
- [ ] `npm run build` проходит после генерации
- [ ] Импорт `products.json` в компонентах работает

## MCP инструменты
- Используй **filesystem** MCP для проверки наличия файлов изображений
- Используй **Context7** для документации библиотеки `xlsx`
