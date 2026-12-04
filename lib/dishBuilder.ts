import { getIngredient, getIngredientsByIds, hasRole } from "./ingredients";
import type {
  DishCandidate,
  DishRoles,
  DishType,
  Ingredient,
  IngredientRole,
} from "./types";

const EMPTY_ROLES = (): DishRoles => ({
  main: [],
  garnish: [],
  vegetables: [],
  dairy: [],
  sauce: [],
  seasoning: [],
  extras: [],
});

type BuildResult = {
  candidates: DishCandidate[];
  missingSuggestions: string[];
};

const METHOD_BY_TYPE: Record<DishType, { method: string; label: string }> = {
  main_with_garnish_veg: { method: "bake", label: "Запекание" },
  main_with_veg: { method: "stew", label: "Тушение" },
  main_with_garnish: { method: "bake", label: "Запекание" },
  vegetable_bake: { method: "bake", label: "Запекание" },
  plant_protein: { method: "fry", label: "Обжаривание" },
  egg_dish: { method: "fry", label: "Жарка" },
};

const METHOD_OVERRIDES: Record<string, { method: string; label: string }> = {
  salmon: { method: "bake", label: "Запекание" },
  shrimp: { method: "fry", label: "Обжаривание" },
  tofu: { method: "fry", label: "Обжаривание" },
  egg: { method: "fry", label: "Жарка" },
  beef: { method: "stew", label: "Тушение" },
  pork: { method: "fry", label: "Обжаривание" },
  chicken: { method: "bake", label: "Запекание" },
};

/** Несовместимые пары белковых основ (не кладём в одно блюдо). */
const PROTEIN_CLASH = new Set([
  "chicken|beef",
  "chicken|pork",
  "beef|pork",
  "beef|salmon",
  "pork|salmon",
  "chicken|salmon",
  "beef|shrimp",
  "pork|shrimp",
  "salmon|shrimp",
]);

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

function isCompatiblePair(a: Ingredient, b: Ingredient): boolean {
  if (PROTEIN_CLASH.has(pairKey(a.id, b.id))) return false;
  if (a.compatibleWith?.includes(b.id) || b.compatibleWith?.includes(a.id)) {
    return true;
  }
  // seasoning/sauce/fat почти всегда ок
  const soft: IngredientRole[] = ["seasoning", "sauce", "aromatic", "fat", "dairy"];
  if (a.roles.some((r) => soft.includes(r)) || b.roles.some((r) => soft.includes(r))) {
    return true;
  }
  // овощи с белками/гарнирами — ок по умолчанию
  if (hasRole(a, "vegetable") || hasRole(b, "vegetable")) return true;
  if (hasRole(a, "starch") || hasRole(b, "starch")) return true;
  if (hasRole(a, "grain") || hasRole(b, "grain")) return true;
  return true;
}

function allCompatible(ings: Ingredient[]): boolean {
  for (let i = 0; i < ings.length; i++) {
    for (let j = i + 1; j < ings.length; j++) {
      if (!isCompatiblePair(ings[i], ings[j])) return false;
    }
  }
  return true;
}

function partition(selected: Ingredient[]) {
  const animalProtein = selected.filter(
    (i) =>
      hasRole(i, "protein") &&
      hasRole(i, "main") &&
      !hasRole(i, "seafood") &&
      i.category === "meat_poultry"
  );
  const seafood = selected.filter((i) => hasRole(i, "seafood"));
  const eggs = selected.filter((i) => i.id === "egg");
  const plantProtein = selected.filter((i) => i.id === "tofu");
  const starches = selected.filter(
    (i) =>
      (hasRole(i, "starch") || hasRole(i, "grain")) &&
      i.id !== "potato" // potato может быть и гарниром, и овощем
  );
  const potato = selected.filter((i) => i.id === "potato");
  const vegMains = selected.filter(
    (i) =>
      hasRole(i, "vegetable") &&
      hasRole(i, "main") &&
      i.id !== "potato"
  );
  const vegetables = selected.filter(
    (i) =>
      hasRole(i, "vegetable") &&
      !hasRole(i, "aromatic") &&
      i.id !== "potato"
  );
  const aromatics = selected.filter((i) => hasRole(i, "aromatic"));
  const dairy = selected.filter((i) => hasRole(i, "dairy"));
  const sauces = selected.filter((i) => hasRole(i, "sauce"));
  const seasonings = selected.filter(
    (i) => hasRole(i, "seasoning") && !hasRole(i, "sauce")
  );
  const fats = selected.filter((i) => hasRole(i, "fat") && i.id !== "butter");

  // potato как гарнир-кандидат
  const garnishCandidates = [
    ...starches.filter((i) => i.category === "grains_sides" || i.category === "pasta"),
    ...potato,
  ];
  // уникальные
  const garnishSeen = new Set<string>();
  const garnishes = garnishCandidates.filter((i) => {
    if (garnishSeen.has(i.id)) return false;
    garnishSeen.add(i.id);
    return true;
  });

  const vegSide = vegetables.filter((i) => !hasRole(i, "starch") || i.id === "corn");

  return {
    animalProtein,
    seafood,
    eggs,
    plantProtein,
    garnishes,
    vegetables: vegSide,
    vegMains,
    aromatics,
    dairy,
    sauces,
    seasonings,
    fats,
    potato,
  };
}

function pickUnique(items: Ingredient[], n: number, exclude = new Set<string>()): Ingredient[] {
  return items.filter((i) => !exclude.has(i.id)).slice(0, n);
}

function joinNames(ings: Ingredient[]): string {
  const names = ings.map((i) => i.name.toLowerCase());
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} и ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} и ${names[names.length - 1]}`;
}

function titleCaseRu(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildTitle(
  type: DishType,
  main: Ingredient[],
  garnish: Ingredient[],
  veg: Ingredient[],
  dairy: Ingredient[]
): string {
  const mainName = main.map((i) => i.name).join(" и ");
  const sideNames = [...garnish, ...veg].map((i) => i.name.toLowerCase());
  const sides =
    sideNames.length === 0
      ? ""
      : sideNames.length === 1
        ? sideNames[0]
        : sideNames.length === 2
          ? `${sideNames[0]} и ${sideNames[1]}`
          : `${sideNames.slice(0, -1).join(", ")} и ${sideNames[sideNames.length - 1]}`;

  switch (type) {
    case "main_with_garnish_veg":
      return sides ? `${mainName}, ${sides}` : mainName;
    case "main_with_veg":
      return `${mainName} с тушёными овощами`;
    case "main_with_garnish":
      return garnish.length
        ? `${mainName} и ${garnish.map((i) => i.name.toLowerCase()).join(" и ")}`
        : mainName;
    case "vegetable_bake": {
      const base = [...main, ...veg].map((i) => i.name.toLowerCase());
      const baseStr =
        base.length <= 2
          ? base.join(" и ")
          : `${base.slice(0, -1).join(", ")} и ${base[base.length - 1]}`;
      return dairy.length
        ? `Овощная запеканка (${baseStr}, ${dairy.map((d) => d.name.toLowerCase()).join(" и ")})`
        : `Запечённые овощи (${baseStr})`;
    }
    case "plant_protein":
      return sides ? `${mainName}, ${sides}` : mainName;
    case "egg_dish": {
      const extras = [...veg, ...dairy].map((i) => i.name.toLowerCase());
      if (extras.length === 0) return "Омлет";
      const extraStr =
        extras.length === 1
          ? extras[0]
          : extras.length === 2
            ? `${extras[0]} и ${extras[1]}`
            : `${extras.slice(0, -1).join(", ")} и ${extras[extras.length - 1]}`;
      return `Омлет с ${extraStr}`;
    }
    default:
      return mainName || "Домашнее блюдо";
  }
}

function buildDescription(
  type: DishType,
  methodLabel: string,
  main: Ingredient[],
  garnish: Ingredient[],
  veg: Ingredient[]
): string {
  const parts = [
    methodLabel,
    main.length ? `основа: ${joinNames(main)}` : null,
    garnish.length ? `гарнир: ${joinNames(garnish)}` : null,
    veg.length ? `овощи: ${joinNames(veg)}` : null,
  ].filter(Boolean);
  return titleCaseRu(parts.join(" · "));
}

function scoreCandidate(
  type: DishType,
  main: Ingredient[],
  garnish: Ingredient[],
  veg: Ingredient[],
  dairy: Ingredient[],
  extras: Ingredient[],
  selectedCount: number
): number {
  let score = 0.4;
  if (main.length > 0) score += 0.2;
  if (main.some((i) => hasRole(i, "protein"))) score += 0.15;
  if (veg.length > 0) score += 0.1;
  if (veg.length >= 2) score += 0.05;
  if (garnish.length > 0 && type !== "main_with_veg") score += 0.08;
  if (dairy.length > 0 && (type === "egg_dish" || type === "vegetable_bake")) {
    score += 0.05;
  }
  const used = new Set(
    [...main, ...garnish, ...veg, ...dairy, ...extras].map((i) => i.id)
  );
  const coverage = Math.min(1, used.size / Math.max(1, Math.min(selectedCount, 6)));
  score += coverage * 0.12;

  if (!allCompatible([...main, ...garnish, ...veg, ...dairy])) score -= 0.3;

  // штрафы за пустые/бедные
  if (type === "vegetable_bake" && veg.length + main.length < 2) score -= 0.25;
  if (type.startsWith("main_") && main.length === 0) score -= 0.5;
  if (used.size < 2) score -= 0.2;

  return Math.max(0, Math.min(1, Math.round(score * 100) / 100));
}

function makeCandidate(
  type: DishType,
  main: Ingredient[],
  garnish: Ingredient[],
  veg: Ingredient[],
  dairy: Ingredient[],
  sauce: Ingredient[],
  seasoning: Ingredient[],
  extras: Ingredient[],
  selectedCount: number,
  index: number
): DishCandidate | null {
  const usedIds = new Set<string>();
  const dedupe = (list: Ingredient[]) =>
    list.filter((i) => {
      if (usedIds.has(i.id)) return false;
      usedIds.add(i.id);
      return true;
    });

  const m = dedupe(main);
  const g = dedupe(garnish);
  const v = dedupe(veg);
  const d = dedupe(dairy);
  const s = dedupe(sauce);
  const sea = dedupe(seasoning);
  const e = dedupe(extras);

  const all = [...m, ...g, ...v, ...d, ...s, ...sea, ...e];
  if (all.length < 2 && type !== "egg_dish") return null;
  if (type === "egg_dish" && m.length === 0) return null;
  if (!allCompatible(all)) return null;

  const override = m[0] ? METHOD_OVERRIDES[m[0].id] : undefined;
  const methodInfo = override ?? METHOD_BY_TYPE[type];
  const roles = EMPTY_ROLES();
  roles.main = m.map((i) => i.id);
  roles.garnish = g.map((i) => i.id);
  roles.vegetables = v.map((i) => i.id);
  roles.dairy = d.map((i) => i.id);
  roles.sauce = s.map((i) => i.id);
  roles.seasoning = sea.map((i) => i.id);
  roles.extras = e.map((i) => i.id);

  const score = scoreCandidate(type, m, g, v, d, [...s, ...sea, ...e], selectedCount);
  if (score < 0.35) return null;

  const title = titleCaseRu(buildTitle(type, m, g, v, d));
  const ingredientIds = Array.from(usedIds);
  const id = `${type}__${ingredientIds.sort().join("_")}__${index}`;

  return {
    id,
    title,
    type,
    description: buildDescription(type, methodInfo.label, m, g, v),
    ingredients: ingredientIds,
    roles,
    method: methodInfo.method,
    methodLabel: methodInfo.label,
    score,
  };
}

function fingerprint(c: DishCandidate): string {
  return `${c.type}|${[...c.ingredients].sort().join(",")}`;
}

function diversityPenalty(a: DishCandidate, b: DishCandidate): number {
  const sa = new Set(a.ingredients);
  const sb = new Set(b.ingredients);
  let inter = 0;
  for (const id of a.ingredients) {
    if (sb.has(id)) inter++;
  }
  const unionIds = a.ingredients.concat(
    b.ingredients.filter((id) => !sa.has(id))
  );
  const union = unionIds.length;
  const jaccard = union === 0 ? 0 : inter / union;
  if (a.type === b.type && a.roles.main[0] === b.roles.main[0]) {
    return jaccard + 0.25;
  }
  return jaccard;
}

/**
 * Детерминированный подбор 3–5 блюд из выбранных ингредиентов.
 */
export function buildDishCandidates(selectedIds: string[]): BuildResult {
  const selected = getIngredientsByIds(selectedIds);
  if (selected.length === 0) {
    return {
      candidates: [],
      missingSuggestions: [
        "курица или тофу",
        "рис или картофель",
        "брокколи или другие овощи",
      ],
    };
  }

  const p = partition(selected);
  const proteinBases: Ingredient[] = [
    ...p.animalProtein,
    ...p.seafood,
    ...p.plantProtein,
  ];
  const raw: DishCandidate[] = [];
  let idx = 0;

  const support = [
    ...pickUnique(p.aromatics, 2),
    ...pickUnique(p.sauces, 1),
    ...pickUnique(p.seasonings, 2),
    ...pickUnique(p.dairy.filter((d) => d.id === "butter"), 1),
  ];

  // Type A / B / C — для каждой белковой основы
  for (const protein of proteinBases) {
    const exclude = new Set([protein.id]);
    const garnishes = pickUnique(p.garnishes, 2, exclude);
    const veg = pickUnique(
      p.vegetables.filter((v) => v.id !== protein.id),
      3,
      exclude
    );
    const dairy = pickUnique(p.dairy.filter((d) => d.id !== "butter"), 1, exclude);

    // A: main + garnish + veg
    if (garnishes.length > 0 && veg.length > 0) {
      const g = garnishes[0];
      const vs = veg.slice(0, 2);
      const c = makeCandidate(
        "main_with_garnish_veg",
        [protein],
        [g],
        vs,
        dairy,
        pickUnique(p.sauces, 1),
        pickUnique(p.seasonings, 2),
        support.filter((s) => s.id !== protein.id && s.id !== g.id),
        selected.length,
        idx++
      );
      if (c) raw.push(c);
    }

    // B: main + veg (без гарнира), нужно ≥2 овоща
    if (veg.length >= 2) {
      const c = makeCandidate(
        "main_with_veg",
        [protein],
        [],
        veg.slice(0, 3),
        dairy,
        pickUnique(p.sauces, 1),
        pickUnique(p.seasonings, 2),
        support,
        selected.length,
        idx++
      );
      if (c) raw.push(c);
    }

    // C: main + garnish
    if (garnishes.length > 0) {
      const c = makeCandidate(
        "main_with_garnish",
        [protein],
        [garnishes[0]],
        veg.slice(0, 1),
        [],
        pickUnique(p.sauces, 1),
        pickUnique(p.seasonings, 2),
        support,
        selected.length,
        idx++
      );
      if (c) raw.push(c);
    }
  }

  // Type E — тофу (если ещё не покрыт как proteinBases — уже покрыт; доп. вариант с рисом)
  for (const tofu of p.plantProtein) {
    const g = pickUnique(p.garnishes, 1, new Set([tofu.id]));
    const veg = pickUnique(p.vegetables, 3, new Set([tofu.id]));
    if (g.length || veg.length >= 1) {
      const c = makeCandidate(
        "plant_protein",
        [tofu],
        g,
        veg.slice(0, 3),
        [],
        pickUnique(p.sauces, 1),
        pickUnique(p.seasonings.filter((s) => ["soy", "ginger", "garlic"].includes(s.id)), 2),
        [],
        selected.length,
        idx++
      );
      if (c) raw.push(c);
    }
  }

  // Type F — яйца
  for (const egg of p.eggs) {
    const veg = pickUnique(
      [...p.vegetables, ...p.vegMains].filter((v) => v.id !== egg.id),
      3
    );
    const dairy = pickUnique(
      p.dairy.filter((d) => ["cheese", "parmesan", "cream"].includes(d.id)),
      1
    );
    const c = makeCandidate(
      "egg_dish",
      [egg],
      [],
      veg,
      dairy,
      [],
      pickUnique(p.seasonings, 1),
      pickUnique(p.aromatics, 1),
      selected.length,
      idx++
    );
    if (c) raw.push(c);
  }

  // Type D — овощное
  const vegPool = [
    ...p.vegMains,
    ...p.vegetables,
    ...p.potato.filter((x) => !proteinBases.length),
  ];
  const uniqueVeg: Ingredient[] = [];
  const vegSeen = new Set<string>();
  for (const v of vegPool) {
    if (vegSeen.has(v.id)) continue;
    vegSeen.add(v.id);
    uniqueVeg.push(v);
  }

  if (uniqueVeg.length >= 2 && (proteinBases.length === 0 || uniqueVeg.length >= 3)) {
    const dairy = pickUnique(
      p.dairy.filter((d) => ["cheese", "parmesan", "cream"].includes(d.id)),
      1
    );
    const mains = uniqueVeg.filter((v) => hasRole(v, "main")).slice(0, 2);
    const rest = uniqueVeg.filter((v) => !mains.includes(v)).slice(0, 3);
    const c = makeCandidate(
      "vegetable_bake",
      mains.length ? mains : rest.slice(0, 1),
      [],
      mains.length ? rest : rest.slice(1),
      dairy,
      pickUnique(p.sauces.filter((s) => s.id === "tomato_paste"), 1),
      pickUnique(p.seasonings, 2),
      pickUnique(p.aromatics, 2),
      selected.length,
      idx++
    );
    if (c) raw.push(c);
  }

  // Если есть только гарнир + овощи без белка — овощное / крупа с овощами
  if (raw.length === 0 && p.garnishes.length > 0 && uniqueVeg.length >= 1) {
    const g = p.garnishes[0];
    const c = makeCandidate(
      "plant_protein",
      [g],
      [],
      uniqueVeg.slice(0, 3),
      pickUnique(p.dairy, 1),
      pickUnique(p.sauces, 1),
      pickUnique(p.seasonings, 1),
      [],
      selected.length,
      idx++
    );
    if (c) {
      c.title = titleCaseRu(`${g.name} с овощами`);
      raw.push(c);
    }
  }

  // дедуп по fingerprint
  const byFp = new Map<string, DishCandidate>();
  for (const c of raw) {
    const fp = fingerprint(c);
    const prev = byFp.get(fp);
    if (!prev || c.score > prev.score) byFp.set(fp, c);
  }

  let ranked = Array.from(byFp.values()).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.id.localeCompare(b.id);
  });

  // разнообразие: жадно берём с штрафом за похожесть
  const picked: DishCandidate[] = [];
  for (const c of ranked) {
    if (picked.length >= 5) break;
    const tooSimilar = picked.some((p) => diversityPenalty(p, c) >= 0.72);
    if (tooSimilar) continue;
    // не больше двух вариантов с одной основой
    const sameMain = picked.filter(
      (p) => p.roles.main[0] && p.roles.main[0] === c.roles.main[0]
    );
    if (sameMain.length >= 2) continue;
    picked.push(c);
  }

  // добираем до 3, если можно
  if (picked.length < 3) {
    for (const c of ranked) {
      if (picked.length >= 3) break;
      if (picked.some((p) => p.id === c.id)) continue;
      if (picked.some((p) => fingerprint(p) === fingerprint(c))) continue;
      picked.push(c);
    }
  }

  const missingSuggestions: string[] = [];
  if (picked.length === 0) {
    if (proteinBases.length === 0 && p.eggs.length === 0) {
      missingSuggestions.push("источник белка (курица, рыба, яйца или тофу)");
    }
    if (p.garnishes.length === 0 && uniqueVeg.length < 2) {
      missingSuggestions.push("гарнир (рис, картофель) или ещё овощи");
    }
    if (selected.length < 2) {
      missingSuggestions.push("ещё хотя бы один продукт");
    }
    if (missingSuggestions.length === 0) {
      missingSuggestions.push("другой набор продуктов для полноценного блюда");
    }
  }

  return {
    candidates: picked.slice(0, 5),
    missingSuggestions,
  };
}

export function estimateNutrition(
  ingredientIds: string[],
  servings = 2
): {
  kcalPerPortion: number;
  proteinPerPortion: number;
  fatPerPortion: number;
  carbsPerPortion: number;
} {
  const portionsGrams: Record<string, number> = {};
  for (const id of ingredientIds) {
    const ing = getIngredient(id);
    if (!ing) continue;
    if (hasRole(ing, "seasoning") || hasRole(ing, "aromatic")) {
      portionsGrams[id] = 10;
    } else if (hasRole(ing, "sauce")) {
      portionsGrams[id] = 30;
    } else if (hasRole(ing, "fat")) {
      portionsGrams[id] = 15;
    } else if (hasRole(ing, "dairy")) {
      portionsGrams[id] = 40;
    } else if (hasRole(ing, "protein") || hasRole(ing, "seafood")) {
      portionsGrams[id] = id === "egg" ? 120 : 250;
    } else if (hasRole(ing, "starch") || hasRole(ing, "grain")) {
      portionsGrams[id] = 180;
    } else {
      portionsGrams[id] = 120;
    }
  }

  let kcal = 0;
  let protein = 0;
  let fat = 0;
  let carbs = 0;
  for (const [id, grams] of Object.entries(portionsGrams)) {
    const ing = getIngredient(id)!;
    const k = grams / 100;
    kcal += ing.kcalPer100g * k;
    protein += ing.proteinPer100g * k;
    fat += ing.fatPer100g * k;
    carbs += ing.carbsPer100g * k;
  }

  return {
    kcalPerPortion: Math.round(kcal / servings),
    proteinPerPortion: Math.round(protein / servings),
    fatPerPortion: Math.round(fat / servings),
    carbsPerPortion: Math.round(carbs / servings),
  };
}
