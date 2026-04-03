# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Обзор проекта

Премиум витрина б/у техники из ломбарда "ПРОСТО 585" (СПб, Мебельная, 12). **Демо-витрина будущего**, не интернет-магазин с оплатой — showcase уровня BackMarket/Swappa с AI-механиками.

Референс по структуре каталога: https://tech.prosto585.ru/ (текущий сайт на Advantshop).

**ПРИОРИТЕТ #1 — ДИЗАЙН.** Bento Grid, Glassmorphism, анимации, Dark Mode. Каждый пиксель должен говорить "tech-магазин будущего, а не обычный ломбард".

## Команды

```bash
npm run dev            # Dev-сервер (localhost:3000)
npm run build          # Продакшн сборка (Next.js standalone)
npm start              # Запуск продакшн-сервера
npm run lint           # ESLint (next/core-web-vitals + TypeScript)
npm run parse-data     # Excel → JSON + scan/convert images to WebP
npm run gen-images     # AI-генерация фото (DALL-E 3, все 225 товаров)
npm run gen-specs      # AI-генерация описаний и грейдов (GPT-4o)
npm run gen-damage     # SVG-схемы повреждений (только товары с реальными фото)
npm run gen-all        # parse-data → gen-specs → gen-images → gen-damage
npm run validate       # Проверка данных и целостности
docker build -t sales-market .  # Docker образ
```

Скрипты генерации запускаются через `tsx` (TypeScript runner): `tsx scripts/<script>.ts`.

## Стек

- **Next.js 16** (App Router, standalone output, React 19)
- **TypeScript** strict
- **Tailwind CSS v4** + CSS custom properties через `@theme inline` (dark/light mode)
- **Framer Motion** (микроанимации, scroll effects, page transitions)
- **OpenAI** — DALL-E 3 (фото), GPT-4o (описания, чат, поиск)
- **sharp** (конвертация изображений, SVG-схемы повреждений)
- **xlsx** (парсинг Excel)
- **Docker + Caddy** → www.tech.dennstavcev.store (порт 3100)

## Архитектура

Path alias: `@/*` → `./src/*`

```
src/
├── app/                         # Next.js App Router
│   ├── globals.css              # CSS custom properties + Tailwind @theme inline + .glass/.skeleton
│   ├── layout.tsx               # Root layout (Inter font, ThemeProvider, Header/Footer/AIChat)
│   ├── page.tsx                 # Главная (hero bento grid, категории, рекомендации)
│   ├── not-found.tsx            # 404 страница
│   ├── catalog/page.tsx         # Каталог + CatalogClient.tsx (фильтры, сортировка)
│   ├── product/[sku]/page.tsx   # Страница товара (галерея, грейд, спеки, чат)
│   └── api/
│       ├── chat/route.ts        # AI-чат (streaming)
│       └── search/route.ts      # AI smart search (с кэшированием)
├── components/
│   ├── ThemeProvider.tsx         # Dark/light mode context
│   ├── layout/                  # Header, Footer, MobileMenu
│   ├── product/                 # ProductCard, ProductGallery, ProductSpecs
│   ├── catalog/                 # CatalogGrid, CategoryFilter, PriceFilter, SortDropdown
│   ├── ui/                      # Badge, Button, PriceTag, Skeleton
│   └── ai/                      # AIChat, SmartSearch
├── data/
│   ├── products.json            # 225 товаров (генерируется из Excel)
│   └── categories.json          # 23 категории с counts и icons
├── lib/
│   ├── cn.ts                    # clsx + tailwind-merge (cn(...classes))
│   ├── openai.ts                # OpenAI client
│   ├── products.ts              # Функции доступа к данным (getProductBySku, getCategories и т.д.)
│   └── catalog-context.ts       # System prompts для AI
├── types/
│   └── product.ts               # Product, Category, ConditionGrade, ProductSpecs
└── fonts/
    └── InterVariable.woff2      # Inter (основной шрифт)

scripts/                         # Скрипты генерации (tsx)
├── parse-excel.ts               # Excel → products.json + image conversion
├── generate-images.ts           # DALL-E 3 фото
├── generate-specs.ts            # GPT-4o описания + спеки
├── generate-damage-svg.ts       # SVG-схемы повреждений
└── validate-data.ts             # Валидация данных

public/images/
├── products/                    # Главное фото: {артикул}.webp (AI-generated, 227 файлов)
├── additional/                  # Реальные доп. фото: {артикул}_N.jpg (62 файла, 31 товар)
└── damage/                      # SVG-схемы: {артикул}_damage.svg (30 файлов)
```

Данные: `остатки мебельная для сайта.xlsx` → `src/data/products.json` (225 товаров, 23 категории). Артикул = уникальный ID товара во всей системе.

## Tailwind CSS v4 — CSS Design System

Тема задаётся через CSS custom properties в `globals.css`, НЕ через `tailwind.config.js`. Tailwind v4 подхватывает их через `@theme inline`:

- Цвета в Tailwind: `bg-background`, `text-foreground`, `text-brand-red`, `bg-grade-excellent` и т.д.
- Glassmorphism: CSS-класс `.glass` (backdrop-filter: blur(40px) saturate(180%))
- Skeleton shimmer: CSS-класс `.skeleton` (анимированный градиент)
- Dark mode: класс `.dark` на `<html>`, переключает CSS variables

При добавлении новых цветов — добавить в `:root`, `.dark` и в `@theme inline` блок.

## Данные товаров (Excel → JSON)

Колонки: Город | Адрес магазина | Наименование товара | Артикул | Категория товаров | Описание | Цена (руб).

23 категории: Сотовые телефоны, Ноутбуки, Телевизоры, Мониторы, Фотоаппараты, Колонки, Музыкальные центры, Проекторы, Игровые приставки, Электроинструмент, Бензоинструмент, Ручной инструмент, Строительный инструмент, Пневмоинструмент, Сварочное оборудование, Пылесосы, Товары для кухни, Швейные машины, Рации, Умные часы и браслеты, Зарядные устройства, Аксессуары для компьютеров, Прочее.

Product type (`src/types/product.ts`): `sku`, `name`, `category`, `categorySlug`, `price`, `conditionGrade` (`'excellent' | 'good' | 'fair'`), `parsedDefects[]`, `estimatedNewPrice`, `savingsPercent`, `specs`, `aiDescription`, `mainImage`, `hasRealPhoto`, `additionalImages[]`, `hasDamageReport`.

Доступ к данным через `src/lib/products.ts`: `getAllProducts()`, `getProductBySku(sku)`, `getProductsByCategory(slug)`, `searchProducts(query)`, `getCategories()`, `getCategoryBySlug(slug)`, `getPriceRange()`.

## Figma — первоисточник дизайна

**Файл**: fileKey `Xb8kdov3GdnbF0zW5SYMbI` — 23 страницы.
**Скриншоты**: `docs/figma-exports/` (ui-kit-final, homepage-final, catalog-desktop, labels, product-card).

| Страница | Page ID | Содержит |
|----------|---------|----------|
| UI KIT (NEW) | `5382:6477` | Дизайн-система, стили, иконки |
| Карточка товара (NEW) | `5574:7685` | Детальная карточка, 250+ элементов |
| Главная | `476:2558` | Hero + секции (узел `12451:7296`) |
| Каталог | `714:3420` | Каталог desktop (`10654:53386`) |
| Лейблы | `5535:7685` | Бейджи, цветовые индикаторы |
| ФУТЕР | `5512:7170` | Footer, адреса |
| Ломбарды | `422:1856` | Отзывы, FAQ, хедер |

**MCP**: figma-free (figma-developer-mcp, без лимита) — основной. Встроенный Figma MCP — backup (~20/день). При сверке дизайна ОБЯЗАТЕЛЬНО вызвать MCP, не работать "по памяти".

### Дизайн-система (извлечена из Figma)

**Цвета** (определены в `globals.css` как CSS custom properties):
- Primary: `--brand-red: #C92938` / `--brand-red-bright: #E31E24` (кнопки, акценты, лого)
- Secondary: `--brand-red-dark: #9B1B30` (заголовки, навигация)
- Грейды: `--grade-excellent: #16A34A`, `--grade-good: #EAB308`, `--grade-fair: #F97316`
- Light/Dark фоны и текст — через `--background`, `--foreground` и производные

**Типографика**: Inter (локальный `InterVariable.woff2`, weight 100-900). Заголовки Bold 24-48px, текст Regular 14-16px, цена Bold 18-24px красным.

**Компоненты**: хедер с логотипом "GOLD/585" + поиск; карточки с фото/ценой/кнопкой "В корзину" (красная); развёрнутая карточка с галереей слева; лейблы с цветными точками.

### Обязательные элементы дизайна

1. **Bento Grid** — главная в стиле Apple: hero-блоки + карточки характеристик (CSS Grid, `grid-template-areas`)
2. **Glassmorphism** — `.glass` класс в globals.css для модалок, AI-чата, overlay
3. **Микроанимации** (Framer Motion): hover `scale(1.02)`, scroll fade-in, skeleton shimmer (не спиннеры), View Transitions
4. **Dark/Light Mode** — переключатель в хедере, `.dark` класс на `<html>`, CSS custom properties
5. **Gradient Mesh** — hero, 404, пустые состояния
6. **View Transitions API** — карточка "раскрывается" в страницу товара
7. **Partial Prerendering** — статический shell, динамика через Suspense + streaming
8. **Scroll-driven animations** — параллакс, sticky фильтры

## Специфика б/у товаров

### Грейды состояния (автоматический маппинг из описания Excel)

| Грейд | Цвет | Маппинг |
|-------|------|---------|
| Отличное ★★★★★ | `#16A34A` | "отл.сост." |
| Хорошее ★★★★☆ | `#EAB308` | "деф.цар.", "потертости" |
| Удовлетворительное ★★★☆☆ | `#F97316` | "скол", "трещина", "не работает" |

### Trust Signals (на КАЖДОЙ карточке)

- Бейдж "Проверено специалистом" (щит + галочка)
- Возврат 14 дней (добровольная гарантия)
- Чеклист проверки: Экран | Батарея | Камера | Кнопки | Порты
- Блок "Что в комплекте"
- Сравнение с ценой нового: ~~45 990~~ → **29 990** | Экономия 35%

### Юридическая информация (footer + "О нас")

- Товар маркирован как "бывший в употреблении", все дефекты в описании
- Возврат 14 дней (добровольная гарантия, сверх 7 дней по ст. 26.1 ЗоЗПП)
- Претензии по скрытым дефектам — до 2 лет (ст. 19 ЗоЗПП)

## AI-механики

1. **Генерация фото** (`scripts/generate-images.ts`) — DALL-E 3, промпт по категории, всегда AI (даже если есть реальные)
2. **Описания + спеки** (`scripts/generate-specs.ts`) — GPT-4o: маркетинговое описание, характеристики, грейд, рыночная цена нового
3. **Схемы повреждений** (`scripts/generate-damage-svg.ts`) — SVG-контур + маркеры дефектов, ТОЛЬКО для товаров с реальными фото в `additional/`
4. **AI Smart Search** — NLP-запрос ("телефон до 10000 для подростка") → фильтры → результаты
5. **AI-чат** — streaming-виджет, знает каталог, контекст товара
6. **Рекомендации + Price Insight** — похожие товары, "экономия N% от нового"

## Изображения

- Главное фото в `products/` — ВСЕГДА AI-generated (`.webp`)
- Реальные доп. фото в `additional/` — 31 товар, формат `{артикул}_N.jpg` (31-й артикул `890000654260` вне Excel — игнорировать)
- `hasRealPhoto` в products.json = есть доп. фото в `additional/`; `mainImage` всегда AI-generated
- Схемы повреждений в `damage/` — только для товаров с `hasRealPhoto`
- `npm run parse-data` автоконвертирует jpg/png → webp через sharp

## Агенты разработки

```
Фаза 1 (ПОСЛЕДОВАТЕЛЬНО):  01-setup → 02-data-pipeline
Фаза 2 (ПАРАЛЛЕЛЬНО):       03-ai-content ‖ 04-frontend
Фаза 3 (после Фазы 2):      05-ai-features
Фаза 4 (финал):              06-qa-agent
```

Спецификации: `agents/01-setup-agent.md` ... `agents/06-qa-agent.md`. Руководство: `agents/GUIDE.md`.

## Деплой

- **GitHub**: https://github.com/sdenis8687-tech/tech_market (ветка `main`)
- **VPS**: Docker + Caddy, домен www.tech.dennstavcev.store, порт 3100
- **КРИТИЧНО**: на VPS уже крутятся другие Docker-проекты — не повредить!
- Dockerfile: multi-stage (node:20-alpine), standalone output, EXPOSE 3000
- docker-compose.yml: maps host port 3100 → container 3000
- Caddyfile: `reverse_proxy localhost:3100`

## MCP серверы

| Сервер | Назначение |
|--------|-----------|
| figma-free | Figma без лимита (основной) |
| Figma (встроенный) | Backup (~20/день) |
| Context7 | Docs: Next.js, React, Tailwind |
| filesystem | Работа с файлами |
| image-gen | Генерация фото (DALL-E) |
| firecrawl | Скрапинг (опционально) |

## Критические правила

- **Figma — первоисточник дизайна**: НЕ редактировать оригиналы, создать новый лист
- **НЕ хардкодить данные** — всё из products.json через `src/lib/products.ts`
- **Артикул = уникальный ID** товара во всей системе
- **Б/у специфика** — каждый UI-элемент учитывает: грейд, дефекты, сравнение с новым
- **WebP** — все изображения автоконвертируются
- **Damage SVG только для товаров с реальными фото** в additional/
- **Mobile-first** вёрстка
- **Русский язык** — весь UI на русском
- **Dark/Light mode** — обе темы обязательны, через CSS custom properties
- **SVG через template literals + sharp** (НЕ svgwrite — это Python!)
- **cn()** — использовать `cn()` из `@/lib/cn` для объединения Tailwind-классов
- Каждый агент: `npm run build` + `npm run validate` по завершении
