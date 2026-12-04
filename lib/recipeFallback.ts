import { estimateNutrition } from "./dishBuilder";
import { getIngredient, hasRole } from "./ingredients";
import type { DishCandidate, Recipe } from "./types";

const METHOD_STEPS: Record<
  string,
  (ctx: {
    main: string;
    garnish: string;
    veg: string;
    dairy: string;
    sauce: string;
    seasoning: string;
    tool: string;
  }) => string[]
> = {
  bake: ({ main, garnish, veg, dairy, seasoning, tool }) => [
    `Разогрей духовку до 180–200 °C. Подготовь ${tool}.`,
    `Нарежь ${main} порционными кусками, посоли и добавь ${seasoning}.`,
    garnish
      ? `Отдельно подготовь ${garnish}: промой и отвари/запеки до полуготовности.`
      : `Подготовь противень: слегка смажь маслом.`,
    veg
      ? `Нарежь ${veg}, выложи к основе и сбрызни маслом.`
      : `Выложи основу на противень.`,
    dairy
      ? `Запекай 20–35 минут. За 5 минут до конца добавь ${dairy}.`
      : `Запекай 20–35 минут до готовности основы.`,
    `Проверь готовность, дай отдохнуть 2–3 минуты и разложи на порции.`,
  ],
  stew: ({ main, garnish, veg, sauce, seasoning, tool }) => [
    `Подготовь ${main}: нарежь и слегка обжарь на ${tool} 3–4 минуты.`,
    veg
      ? `Добавь ${veg} и обжаривай ещё 3–5 минут, помешивая.`
      : `Продолжай обжаривать основу до лёгкой румяности.`,
    sauce
      ? `Влей ${sauce} и немного воды, добавь ${seasoning}.`
      : `Добавь немного воды или бульона и ${seasoning}.`,
    `Туши под крышкой 15–25 минут на среднем огне до мягкости.`,
    garnish
      ? `Параллельно приготовь ${garnish} и подай как гарнир.`
      : `Упари жидкость до густого соуса.`,
    `Попробуй на соль, разложи на порции и подавай горячим.`,
  ],
  fry: ({ main, garnish, veg, sauce, seasoning, dairy, tool }) => [
    `Разогрей ${tool} с небольшим количеством масла.`,
    `Обжарь ${main} до румяной корочки, посоли и добавь ${seasoning}.`,
    veg
      ? `Добавь ${veg} и готовь 5–8 минут, пока овощи не станут мягкими.`
      : `Доведи основу до полной готовности.`,
    sauce || dairy
      ? `Добавь ${[sauce, dairy].filter(Boolean).join(" и ")}, перемешай и прогрей 1–2 минуты.`
      : `Сними с огня и дай настояться минуту.`,
    garnish
      ? `Подай с заранее приготовленным гарниром (${garnish}).`
      : `Разложи на тарелки.`,
    `Подавай сразу, пока блюдо горячее.`,
  ],
};

function listNames(ids: string[]): string {
  return ids
    .map((id) => getIngredient(id)?.name.toLowerCase() ?? id)
    .join(", ");
}

function defaultGrams(id: string): number {
  const ing = getIngredient(id);
  if (!ing) return 50;
  if (hasRole(ing, "seasoning") || hasRole(ing, "aromatic")) return 8;
  if (hasRole(ing, "sauce")) return 25;
  if (hasRole(ing, "fat")) return 15;
  if (hasRole(ing, "dairy")) return 40;
  if (ing.id === "egg") return 120;
  if (hasRole(ing, "protein") || hasRole(ing, "seafood")) return 250;
  if (hasRole(ing, "starch") || hasRole(ing, "grain")) return 180;
  if (hasRole(ing, "vegetable")) return 120;
  return 80;
}

export function buildFallbackRecipe(candidate: DishCandidate): Recipe {
  const main = listNames(candidate.roles.main) || "основу";
  const garnish = listNames(candidate.roles.garnish);
  const veg = listNames(candidate.roles.vegetables);
  const dairy = listNames(candidate.roles.dairy);
  const sauce = listNames(candidate.roles.sauce);
  const seasoning =
    listNames([...candidate.roles.seasoning, ...candidate.roles.extras]) ||
    "специи по вкусу";

  const tool =
    candidate.method === "bake"
      ? "противень или форму для запекания"
      : candidate.method === "stew"
        ? "сотейник или казан"
        : "сковороду";

  const builder =
    METHOD_STEPS[candidate.method] ?? METHOD_STEPS.fry;
  const steps = builder({
    main,
    garnish,
    veg,
    dairy,
    sauce,
    seasoning,
    tool,
  });

  const ingredients = [
    ...candidate.ingredients.map((id) => ({
      name: getIngredient(id)?.name ?? id,
      grams: defaultGrams(id),
    })),
    { name: "Соль", grams: 5 },
    { name: "Растительное масло", grams: 15 },
  ];

  const nutrition = estimateNutrition(candidate.ingredients, 2);
  const timeMin =
    candidate.method === "bake" ? 45 : candidate.method === "stew" ? 40 : 25;

  return {
    title: candidate.title,
    description: candidate.description,
    ingredients,
    steps,
    timeMin,
    servings: 2,
    kcalPerPortion: nutrition.kcalPerPortion,
    proteinPerPortion: nutrition.proteinPerPortion,
    fatPerPortion: nutrition.fatPerPortion,
    carbsPerPortion: nutrition.carbsPerPortion,
    method: candidate.methodLabel,
    fallback: true,
    kcalSource: "computed",
    candidateId: candidate.id,
  };
}
