import { NextResponse } from "next/server";
import OpenAI from "openai";
import type { ChainStep, Recipe } from "@/lib/types";

export const runtime = "nodejs";

function getClient() {
  return new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: process.env.GEMINI_BASE_URL,
  });
}

function buildFallbackRecipe(chain: ChainStep[]): Recipe {
  const ingredient = chain.find((c) => c.type === "ingredient");
  const method = [...chain].reverse().find((c) => c.type === "method");
  const tool = chain.find((c) => c.type === "tool");
  const toppings = chain.filter((c) => c.type === "topping");

  const titleParts = [
    method?.label,
    ingredient?.label,
    tool ? `на ${tool.label.toLowerCase()}` : null,
  ].filter(Boolean);

  const title =
    titleParts.length > 0
      ? titleParts.join(" · ")
      : "Домашнее блюдо по твоей цепочке";

  const ingredients = [
    ...(ingredient
      ? [{ name: ingredient.label, grams: ingredient.id === "egg" ? 120 : 300 }]
      : []),
    ...toppings.map((t) => ({
      name: t.label,
      grams:
        t.id.startsWith("top_") &&
        [
          "top_soy",
          "top_herbs",
          "top_paprika",
          "top_rosemary",
          "top_ginger",
          "top_garlic",
        ].includes(t.id)
          ? 20
          : 100,
    })),
    { name: "Соль", grams: 5 },
    { name: "Растительное масло", grams: 15 },
  ];

  const toolHint = tool?.label ?? "удобной посуде";
  const methodHint = method?.label?.toLowerCase() ?? "приготовь";
  const toppingList =
    toppings.length > 0
      ? toppings.map((t) => t.label.toLowerCase()).join(", ")
      : "специи по вкусу";

  const steps = [
    `Подготовь ${ingredient?.label.toLowerCase() ?? "основу"}: промой и нарежь удобными кусками.`,
    `Разогрей ${toolHint.toLowerCase()} и добавь немного масла.`,
    `${methodHint.charAt(0).toUpperCase() + methodHint.slice(1)} основу до готовности, ориентируясь на текстуру.`,
    `Добавь ${toppingList} и перемешай, чтобы вкусы соединились.`,
    `Попробуй на соль, при необходимости доведи до вкуса.`,
    `Разложи на две порции и подавай сразу.`,
  ];

  const kcalBase = ingredient?.kcal ?? 150;
  const toppingsKcal = toppings.reduce((sum, t) => sum + (t.kcal ?? 40), 0);
  const kcalPerPortion = Math.round((kcalBase * 3 + toppingsKcal) / 2);

  return {
    title,
    ingredients,
    steps,
    timeMin: tool?.id === "tool_oven" ? 45 : tool?.id === "boil_pot" ? 40 : 25,
    kcalPerPortion,
    fallback: true,
    kcalSource: "computed",
  };
}

function extractJson(text: string): Recipe {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1].trim() : trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("No JSON object in model response");
  }
  const parsed = JSON.parse(raw.slice(start, end + 1)) as Recipe;
  if (
    !parsed.title ||
    !Array.isArray(parsed.ingredients) ||
    !Array.isArray(parsed.steps)
  ) {
    throw new Error("Invalid recipe shape");
  }
  return {
    title: String(parsed.title),
    ingredients: parsed.ingredients.map((i) => ({
      name: String(i.name),
      grams: Number(i.grams) || 0,
    })),
    steps: parsed.steps.map(String),
    timeMin: Number(parsed.timeMin) || 30,
    kcalPerPortion: Number(parsed.kcalPerPortion) || 400,
    kcalSource: "llm",
    fallback: false,
  };
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "development") {
    console.log(
      "[recipe] key loaded:",
      !!process.env.GEMINI_API_KEY,
      "baseURL:",
      process.env.GEMINI_BASE_URL
    );
  }

  let chain: ChainStep[] = [];

  try {
    const body = await req.json();
    chain = Array.isArray(body?.chain) ? body.chain : [];
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (chain.length === 0) {
    return NextResponse.json({ error: "Empty chain" }, { status: 400 });
  }

  const prompt = `Ты — шеф-повар. Составь пошаговый рецепт на основе выбранной цепочки.
Цепочка: ${chain.map((c) => c.label).join(" → ")}
Подсказки: ${chain.map((c) => c.recipeHint).filter(Boolean).join("; ")}
Требования: название блюда; ингредиенты с граммовками на 2 порции; 5–7 шагов, каждый — одно действие; общее время (мин) и примерная калорийность на порцию; если цепочка противоречива — логично скорректируй и укажи это.
Верни строго JSON: { "title": string, "ingredients": [{"name": string, "grams": number}], "steps": string[], "timeMin": number, "kcalPerPortion": number }`;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(buildFallbackRecipe(chain));
  }

  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      // gemini-2.5-flash недоступен новым ключам (404) → рекомендованный Google replacement
      model: "gemini-3.5-flash-lite",
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Ты шеф-повар. Отвечай только валидным JSON без markdown.",
        },
        { role: "user", content: prompt },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("Empty model response");

    const recipe = extractJson(content);
    return NextResponse.json(recipe);
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      const e = err as { message?: string; status?: number };
      console.error("[recipe] Gemini error:", e.message, "status:", e.status);
    } else {
      console.error("recipe generation failed:", err);
    }
    return NextResponse.json(buildFallbackRecipe(chain));
  }
}
