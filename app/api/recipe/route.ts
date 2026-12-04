import { NextResponse } from "next/server";
import OpenAI from "openai";
import { estimateNutrition } from "@/lib/dishBuilder";
import { getIngredient } from "@/lib/ingredients";
import { buildFallbackRecipe } from "@/lib/recipeFallback";
import type { DishCandidate, Recipe } from "@/lib/types";

export const runtime = "nodejs";

function getClient() {
  return new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: process.env.GEMINI_BASE_URL,
  });
}

function isValidCandidate(raw: unknown): raw is DishCandidate {
  if (!raw || typeof raw !== "object") return false;
  const c = raw as DishCandidate;
  return (
    typeof c.id === "string" &&
    typeof c.title === "string" &&
    Array.isArray(c.ingredients) &&
    c.ingredients.length > 0 &&
    typeof c.method === "string" &&
    c.roles != null &&
    typeof c.roles === "object"
  );
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1].trim() : trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("No JSON object in model response");
  }
  return JSON.parse(raw.slice(start, end + 1));
}

function parseRecipe(raw: unknown, candidate: DishCandidate): Recipe {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid recipe shape");
  }
  const parsed = raw as Partial<Recipe>;
  if (
    !parsed.title ||
    !Array.isArray(parsed.ingredients) ||
    parsed.ingredients.length === 0 ||
    !Array.isArray(parsed.steps) ||
    parsed.steps.length < 3
  ) {
    throw new Error("Invalid recipe shape");
  }

  const ingredients = parsed.ingredients.map((i) => ({
    name: String(i?.name ?? ""),
    grams: Number(i?.grams) || 0,
  }));

  if (ingredients.some((i) => !i.name || i.grams <= 0)) {
    throw new Error("Invalid ingredient grams");
  }

  const steps = parsed.steps.map(String).filter(Boolean);
  if (steps.length < 3) throw new Error("Too few steps");

  const nutrition = estimateNutrition(candidate.ingredients, 2);

  return {
    title: String(parsed.title),
    description:
      typeof parsed.description === "string" && parsed.description
        ? parsed.description
        : candidate.description,
    ingredients,
    steps,
    timeMin: Number(parsed.timeMin) || 30,
    servings: Number(parsed.servings) || 2,
    kcalPerPortion: Number(parsed.kcalPerPortion) || nutrition.kcalPerPortion,
    proteinPerPortion:
      Number(parsed.proteinPerPortion) || nutrition.proteinPerPortion,
    fatPerPortion: Number(parsed.fatPerPortion) || nutrition.fatPerPortion,
    carbsPerPortion:
      Number(parsed.carbsPerPortion) || nutrition.carbsPerPortion,
    method:
      typeof parsed.method === "string" && parsed.method
        ? parsed.method
        : candidate.methodLabel,
    kcalSource: "llm",
    fallback: false,
    candidateId: candidate.id,
  };
}

function buildPrompt(candidate: DishCandidate): string {
  const lines = candidate.ingredients.map((id) => {
    const ing = getIngredient(id);
    if (!ing) return `- ${id}`;
    return `- ${ing.name} (${ing.emoji}): роли ${ing.roles.join(", ")}; ${ing.kcalPer100g} ккал/100г; Б ${ing.proteinPer100g} / Ж ${ing.fatPer100g} / У ${ing.carbsPer100g}`;
  });

  return `Ты — шеф-повар. Составь подробный рецепт для уже подобранного блюда.
Не меняй набор продуктов и не добавляй продукты, которых нет в списке (кроме соли, воды, масла).

Кандидат блюда:
Название: ${candidate.title}
Тип: ${candidate.type}
Способ: ${candidate.methodLabel} (${candidate.method})
Состав:
${lines.join("\n")}
Роли: main=${candidate.roles.main.join(",")}; garnish=${candidate.roles.garnish.join(",")}; vegetables=${candidate.roles.vegetables.join(",")}; dairy=${candidate.roles.dairy.join(",")}; sauce=${candidate.roles.sauce.join(",")}; seasoning=${candidate.roles.seasoning.join(",")}

Требования:
- 2 порции
- точные граммовки
- 5–8 пошаговых инструкций под способ «${candidate.methodLabel}»
- время, калорийность и БЖУ на порцию
- краткое описание (1–2 предложения)

Верни строго JSON:
{
  "title": string,
  "description": string,
  "ingredients": [{"name": string, "grams": number}],
  "steps": string[],
  "timeMin": number,
  "servings": number,
  "kcalPerPortion": number,
  "proteinPerPortion": number,
  "fatPerPortion": number,
  "carbsPerPortion": number,
  "method": string
}`;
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

  let body: { candidate?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isValidCandidate(body?.candidate)) {
    return NextResponse.json(
      { error: "Invalid candidate payload" },
      { status: 400 }
    );
  }

  const candidate: DishCandidate = body.candidate;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(buildFallbackRecipe(candidate));
  }

  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      model: "gemini-3.5-flash-lite",
      temperature: 0.6,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Ты шеф-повар. Отвечай только валидным JSON без markdown. Не добавляй продукты вне списка (кроме соли, воды, масла).",
        },
        { role: "user", content: buildPrompt(candidate) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("Empty model response");

    const recipe = parseRecipe(extractJson(content), candidate);
    return NextResponse.json(recipe);
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      const e = err as { message?: string; status?: number };
      console.error("[recipe] Gemini error:", e.message, "status:", e.status);
    } else {
      console.error("recipe generation failed:", err);
    }
    return NextResponse.json(buildFallbackRecipe(candidate));
  }
}
