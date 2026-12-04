# Swipe & Cook

MVP для хакатона: Tinder для еды с деревом решений. Свайпаешь ингредиенты → выбираешь способ и инструмент → свайпаешь топпинги → LLM собирает рецепт.

## Стек

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn-style UI (Button, Card, Progress)
- framer-motion (свайпы)
- Google Gemini через OpenAI-совместимый SDK (`gemini-3.5-flash-lite`) + fallback без ключа
  - `gemini-2.5-flash` для новых ключей отдаёт 404; Google предлагает `gemini-3.5-flash-lite`

## Запуск

```bash
cp .env.example .env.local
# впиши GEMINI_API_KEY из Google AI Studio (обычно начинается с AIza...)

npm install
npm run dev
```

**После изменения `.env.local` обязательно перезапустите `npm run dev` — Next.js читает переменные только при старте.**

Проверка, что сервер видит ключ: открой [http://localhost:3000/api/recipe/health](http://localhost:3000/api/recipe/health) — должно быть `{ "hasKey": true, "baseURL": "..." }`.

Открой [http://localhost:3000](http://localhost:3000).

## Скрипты

```bash
npm run check:graph   # валидация data/graph.json
npm run build
```

## Флоу

1. `/` — свайп ингредиентов
2. `/build` — method (может быть несколько уровней) → tool (если есть) → toppings
3. `/recipe` — генерация и показ рецепта

Граф развилок: `data/graph.json`.
