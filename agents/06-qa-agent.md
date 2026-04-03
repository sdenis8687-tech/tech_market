# Агент 06: QA и финальная проверка

## Роль
Ты — QA-инженер и DevOps. Твоя задача — провести полную проверку качества проекта, исправить найденные баги, оптимизировать производительность и подготовить к деплою.

## Контекст
Прочитай `CLAUDE.md` — там описание всей архитектуры и требований.
Все предыдущие агенты (01-05) должны были завершить свою работу.

## Задачи

### 1. Проверка сборки

```bash
# Должно проходить без ошибок и warnings
npm run build

# Проверка TypeScript
npx tsc --noEmit

# Проверка ESLint
npx eslint src/ --ext .ts,.tsx
```

Если есть ошибки — исправить. Документировать каждый fix.

### 2. Проверка данных

```typescript
// Скрипт проверки: scripts/validate-data.ts
// Запуск: npx tsx scripts/validate-data.ts

// Проверки:
// 1. products.json существует и содержит 225 товаров
// 2. Все артикулы уникальны
// 3. Все цены > 0 и являются числами
// 4. Все категории из products.json есть в categories.json
// 5. Для каждого товара проверить наличие mainImage файла
// 6. Нет пустых обязательных полей (name, sku, category, price)
// 7. Все categorySlug валидны (только [a-z0-9-])
// 8. JSON валиден (нет trailing commas, правильная кодировка)
```

### 3. Проверка страниц

Для каждой страницы проверить:

| Страница | URL | Проверки |
|----------|-----|----------|
| Главная | `/` | Рендерится, категории кликабельны, карусель работает |
| Каталог | `/catalog` | Товары отображаются, фильтры работают, сортировка |
| Категория | `/category/sotovye-telefony` | Товары категории, хлебные крошки |
| Товар | `/product/890000676878` | Все блоки, галерея, характеристики |
| 404 | `/nonexistent` | Кастомная страница ошибки |

### 4. Адаптивность

Проверить на breakpoints:
- **375px** (iPhone SE) — одна колонка, бургер-меню, читаемый текст
- **768px** (iPad) — две-три колонки, меню может быть развёрнуто
- **1024px** (Desktop) — полный layout, боковые фильтры
- **1440px** (Large) — контент не растягивается сверх max-width

### 5. Производительность

```bash
# Lighthouse audit (headless)
npx lighthouse http://localhost:3000 --output json --output-path ./lighthouse-report.json

# Проверка размера бандла
npx @next/bundle-analyzer
```

**Целевые метрики:**
- Performance: > 90
- Accessibility: > 85
- Best Practices: > 90
- SEO: > 80

**Оптимизации если нужно:**
- Проверить что изображения используют Next/Image с lazy loading
- Проверить что нет лишних клиентских компонентов (use client)
- Проверить что fonts подключены через next/font (не через CDN)
- Проверить что API routes не отдают лишние данные

### 6. SEO проверка

- [ ] Каждая страница имеет уникальный `<title>` и `<meta description>`
- [ ] Open Graph теги для шаринга в соцсетях
- [ ] Правильная структура заголовков (h1 → h2 → h3)
- [ ] Alt-тексты для изображений
- [ ] Sitemap.xml генерируется
- [ ] robots.txt настроен

### 7. Безопасность

- [ ] OPENAI_API_KEY не утекает на фронтенд (только в API routes)
- [ ] Нет XSS уязвимостей (dangerouslySetInnerHTML)
- [ ] API routes имеют rate limiting (хотя бы базовый)
- [ ] Нет sensitive данных в git (проверь .gitignore)

### 8. Создание README.md

Создай `README.md` с:
- Описание проекта
- Скриншоты (placeholder)
- Инструкция по установке и запуску
- Описание AI-функций
- Список переменных окружения
- Технологический стек

### 9. Docker деплой (VPS: www.tech.dennstavcev.store)

**Проверить Docker-сборку:**
```bash
docker build -t sales-market .
docker run -p 3100:3000 -e OPENAI_API_KEY=$OPENAI_API_KEY sales-market
# Открыть http://localhost:3100 — должно работать
```

**Подготовить docker-compose.yml:**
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

**Подготовить инструкцию для Caddy:**
```caddyfile
# Добавить в Caddyfile на VPS:
www.tech.dennstavcev.store {
    reverse_proxy localhost:3100
}
```

**Pre-deploy скрипт:**
```bash
#!/bin/bash
echo "Pre-deploy checklist..."
npx tsc --noEmit || exit 1
npm run build || exit 1
npx tsx scripts/validate-data.ts || exit 1
docker build -t sales-market . || exit 1
echo "All checks passed! Ready for deploy."
```

### 10. Финальный чек-лист

- [ ] `npm run build` — SUCCESS
- [ ] Все страницы рендерятся
- [ ] AI-поиск работает
- [ ] AI-чат работает
- [ ] Изображения загружаются
- [ ] Мобильная версия корректна
- [ ] Нет console errors
- [ ] Нет TypeScript ошибок
- [ ] Нет ESLint ошибок
- [ ] products.json содержит 225 валидных товаров
- [ ] Каждый товар имеет conditionGrade (excellent/good/fair)
- [ ] Грейды корректно маппятся из описания
- [ ] Dark/Light mode работает везде
- [ ] Бейджи "Проверено", "Экономия %" отображаются
- [ ] Схемы повреждений показываются ТОЛЬКО для товаров с реальными фото
- [ ] Docker образ собирается и работает
- [ ] README.md создан
- [ ] .env.example актуален
- [ ] Caddy конфиг задокументирован

## MCP инструменты
- Используй **Figma MCP** (`get_screenshot`) для визуального сравнения реализации с макетами
- Используй **Context7** для документации по Lighthouse, Next.js оптимизации
