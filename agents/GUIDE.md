# Руководство по запуску агентов разработки

## Предварительные требования

1. **Node.js 20+** установлен
2. **Claude Code CLI** установлен и авторизован
3. **OpenAI API Key** — получить на https://platform.openai.com/api-keys
4. **Figma MCP** — уже встроен в Claude (лимит на Starter: ~20 вызовов/день)

## Настройка MCP серверов

Перед началом разработки настрой MCP серверы. Из корня проекта:

```bash
# 1. Filesystem MCP (работа с файлами)
claude mcp add --transport stdio filesystem -- cmd /c npx -y @modelcontextprotocol/server-filesystem "c:/Users/sidorovnin.denis/source/repos/sales_market"

# 2. Image Generation (генерация фото через OpenAI)
claude mcp add --transport stdio image-gen --env OPENAI_API_KEY=sk-YOUR-KEY -- cmd /c npx -y @merlinrabens/image-gen-mcp-server

# 3. Firecrawl (скрапинг характеристик) — опционально
claude mcp add --transport stdio firecrawl --env FIRECRAWL_API_KEY=YOUR-KEY -- cmd /c npx -y firecrawl-mcp

# Проверить что серверы добавлены:
claude mcp list
```

## Настройка API ключа (ОБЯЗАТЕЛЬНО перед стартом)

```bash
# 1. Скопируй шаблон
cp .env.example .env

# 2. Открой .env в любом редакторе и впиши свой OpenAI API ключ:
#    OPENAI_API_KEY=sk-proj-ваш-реальный-ключ
#
#    Где взять: https://platform.openai.com/api-keys
#    Нужно пополнить баланс: https://platform.openai.com/settings/organization/billing
```

## Загрузка реальных фото товаров

Если есть реальные фото — загрузи их ДО запуска агентов:

```
public/images/products/{артикул}.webp    ← главное фото (заменит AI-generated)
public/images/additional/{артикул}_1.webp ← доп. фото №1
public/images/additional/{артикул}_2.webp ← доп. фото №2
...и так далее
```

Примеры: `890000676878.webp`, `890000676878_1.webp`, `890000676878_2.webp`
Форматы: .webp, .jpg, .png (скрипт конвертирует в webp автоматически)

**Схемы повреждений** генерируются ТОЛЬКО для товаров с реальными фото в additional/

## Порядок запуска агентов — ПАРАЛЛЕЛЬНО где возможно

Агенты организованы в фазы. Внутри фазы можно запускать параллельно.

### Фаза 1: Фундамент (ПОСЛЕДОВАТЕЛЬНО — 02 зависит от 01, ~15 мин)
```bash
# Сначала Setup:
claude --prompt "$(cat agents/01-setup-agent.md)"
# Дождись завершения! Проверь: npm run dev работает

# Потом Data Pipeline:
claude --prompt "$(cat agents/02-data-pipeline-agent.md)"
```
**Результат**: Next.js проект + products.json с 225 товарами
**Проверка**: `npm run dev` → localhost:3000, `npm run parse-data` без ошибок

### Фаза 2: Контент + UI (параллельно, ~30 мин)
```bash
# Терминал 1 — AI контент:
claude --prompt "$(cat agents/03-ai-content-agent.md)"

# Терминал 2 — Frontend (может начать с mock данных):
claude --prompt "$(cat agents/04-frontend-agent.md)"
```
**Результат**: UI компоненты + сгенерированные фото и описания
**Проверка**: страницы рендерятся, фото появились

### Фаза 3: AI фичи (после Фазы 2, ~20 мин)
```bash
claude --prompt "$(cat agents/05-ai-features-agent.md)"
```
**Результат**: AI-поиск, чат, рекомендации
**Проверка**: чат отвечает, поиск работает

### Фаза 4: QA + Docker (финал, ~15 мин)
```bash
claude --prompt "$(cat agents/06-qa-agent.md)"
```
**Результат**: баги исправлены, Docker собирается, README готов
**Проверка**: `docker build -t sales-market .` — SUCCESS

## Альтернативный запуск: интерактивный режим

Вместо автономных агентов можно работать интерактивно:

```bash
cd c:/Users/sidorovnin.denis/source/repos/sales_market
claude

# В интерактивном режиме:
> Прочитай CLAUDE.md и agents/01-setup-agent.md, выполни все задачи
```

## Использование Figma MCP в процессе

При работе с фронтендом (агент 04), Figma MCP вызывается автоматически.
Если лимит Figma Starter исчерпан — агент использует скриншоты, сохранённые ранее.

**Важно**: не редактируй оригиналы в Figma! Работай только на новом листе.

## Генерация изображений через ChatGPT Codex

Альтернативный вариант — использовать установленный ChatGPT Codex для генерации:

```bash
# Если Codex установлен и настроен:
codex "Прочитай файл src/data/products.json. Для каждого товара сгенерируй продуктовое фото через DALL-E и сохрани как public/images/products/{sku}.webp. Промпт: professional product photo of {name}, white background, e-commerce style."
```

## Стоимость AI-генерации (ориентировочно)

| Операция | Стоимость за 225 товаров |
|----------|-------------------------|
| Фото (DALL-E 3, standard) | ~$2-5 |
| Описания + спеки (GPT-4o-mini) | ~$0.20-0.50 |
| AI-чат (runtime) | ~$0.001-0.01 за запрос |
| **Итого на старт** | **~$3-6** |

## Решение проблем

| Проблема | Решение |
|----------|---------|
| Figma MCP rate limit | Подожди 24 часа или используй Figma MCP Free (open-source) |
| OpenAI API ошибки 429 | Экспоненциальный backoff, уменьши --limit |
| `npm run build` падает | Запусти `npx tsc --noEmit` для TypeScript ошибок |
| Изображения не грузятся | Проверь `public/images/products/` — файлы должны быть .webp |
| JSON parse error | Проверь кодировку: `file -i src/data/products.json` |
