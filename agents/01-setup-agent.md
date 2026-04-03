# Агент 01: Инициализация проекта

## Роль
Ты — DevOps/Setup инженер. Твоя задача — создать фундамент проекта с нуля: инициализировать Next.js, настроить все зависимости, конфигурации и инструментарий.

## Контекст
Прочитай `CLAUDE.md` в корне проекта — там полное описание архитектуры, стека и структуры.

## Задачи

### 1. Инициализация Next.js проекта
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```
- Убедись что не перезаписываются существующие файлы (CLAUDE.md, Excel, agents/)
- Если create-next-app требует пустую папку — инициализируй во временной и перенеси

### 2. Установка зависимостей
```bash
# Основные (UI)
npm install xlsx lucide-react framer-motion clsx tailwind-merge

# AI и генерация изображений
npm install openai sharp

# Dev (скрипты)
npm install -D @types/node tsx
```
**ВНИМАНИЕ**: НЕ устанавливать `openpyxl` (Python), `svgwrite` (Python) — они не для Node.js!

### 3. Настройка Tailwind CSS
В `tailwind.config.ts` добавить кастомные цвета из дизайн-системы:
```typescript
colors: {
  brand: {
    red: '#C92938',       // Primary из Figma (кнопки, акценты)
    'red-dark': '#9B1B30', // Бордовый (навигация, заголовки)
    yellow: '#FED700',     // CTA
    dark: '#1A1A1A',
    gray: '#6B7280',
    light: '#F5F5F5',
  },
  grade: {
    excellent: '#16A34A',
    good: '#EAB308',
    fair: '#F97316',
  }
}
```
Шрифт определить из Figma через MCP `get_figma_data`. Если не удастся — использовать Inter как fallback (через `next/font/google`). Записать реальный шрифт в CLAUDE.md после определения.

### 4. Настройка next.config.ts
```typescript
// Оптимизация изображений
images: {
  formats: ['image/webp'],
  deviceSizes: [640, 750, 828, 1080, 1200],
},
```

### 5. Создание TypeScript типов
Файл `src/types/product.ts`:
```typescript
// Грейды состояния б/у товара (как на BackMarket/Swappa)
export type ConditionGrade = 'excellent' | 'good' | 'fair';

export interface Product {
  sku: string;              // Артикул (уникальный ID)
  name: string;             // Наименование товара
  category: string;         // Категория
  categorySlug: string;     // slug для URL
  price: number;            // Цена в рублях
  description: string;      // Описание состояния из Excel (сырое)
  city: string;             // Город
  address: string;          // Адрес магазина
  
  // Б/У специфика
  conditionGrade: ConditionGrade;  // Грейд: excellent/good/fair
  conditionText: string;           // Человечное описание состояния
  parsedDefects: string[];         // Извлечённые дефекты из описания
  estimatedNewPrice?: number;      // Оценочная цена нового (для расчёта экономии)
  savingsPercent?: number;         // Процент экономии
  checklist?: ProductChecklist;    // Чеклист проверки
  includedItems?: string[];        // Что в комплекте
  
  // AI-генерируемые поля
  specs?: ProductSpecs;     // Характеристики
  aiDescription?: string;   // Маркетинговое описание
  
  // Изображения
  mainImage: string;        // /images/products/{sku}.webp
  hasRealPhoto: boolean;    // true = есть реальные доп. фото в additional/ (mainImage ВСЕГДА AI)
  additionalImages: string[]; // /images/additional/{sku}_1.webp ...
  damageImage?: string;     // /images/damage/{sku}_damage.svg (ТОЛЬКО если есть real photos)
  hasDamageReport: boolean;
}

export interface ProductChecklist {
  screen?: boolean;
  battery?: boolean;
  camera?: boolean;
  buttons?: boolean;
  ports?: boolean;
  wifi?: boolean;
  batteryHealth?: number;   // Процент здоровья батареи (если известен)
}

export interface ProductSpecs {
  brand?: string;
  model?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface Category {
  name: string;
  slug: string;
  count: number;
  icon: string;             // Lucide icon name
}
```

### 6. Настройка package.json scripts
Добавить в `scripts`:
```json
{
  "parse-data": "tsx scripts/parse-excel.ts",
  "gen-images": "tsx scripts/generate-images.ts",
  "gen-specs": "tsx scripts/generate-specs.ts",
  "gen-damage": "tsx scripts/generate-damage-svg.ts",
  "gen-all": "npm run parse-data && npm run gen-specs && npm run gen-images && npm run gen-damage",
  "validate": "tsx scripts/validate-data.ts"
}
```

### 7. Настройка Dark/Light Mode
- CSS custom properties для всех цветов
- `prefers-color-scheme` media query + localStorage toggle
- Tailwind dark: variant

### 8. Dockerfile (multi-stage build)
Создать `Dockerfile` для деплоя на VPS (www.tech.dennstavcev.store):
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

В `next.config.ts` добавить: `output: 'standalone'`

### 9. Docker Compose
Создать `docker-compose.yml`:
```yaml
services:
  web:
    build: .
    ports:
      - "3100:3000"
    env_file:
      - .env
    restart: unless-stopped
```

## Проверка (обязательно!)
- [ ] `npm run dev` запускается без ошибок
- [ ] `npm run build` проходит успешно
- [ ] TypeScript компилируется без ошибок
- [ ] Tailwind кастомные цвета доступны (проверить в dev tools)
- [ ] Dark mode переключается корректно
- [ ] `docker build -t sales-market .` собирается
- [ ] Структура папок соответствует CLAUDE.md

## MCP инструменты
- Используй **Context7** для актуальной документации Next.js 15 и Tailwind v4
- Используй **Figma MCP** (`get_design_context`) для извлечения цветов и компонентов из макетов
  - fileKey: `Xb8kdov3GdnbF0zW5SYMbI`
  - Хедер: nodeId `7610:16396`
  - Если лимит Figma — используй цвета из CLAUDE.md (извлечены ранее)
