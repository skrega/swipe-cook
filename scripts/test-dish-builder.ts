import { buildDishCandidates } from "../lib/dishBuilder";
import { getIngredient, getIngredientsByIds, PANTRY_IDS } from "../lib/ingredients";

type Case = {
  name: string;
  ids: string[];
  expectMin?: number;
  expectTypes?: string[];
  expectEmpty?: boolean;
  check?: (candidates: ReturnType<typeof buildDishCandidates>["candidates"]) => string | null;
};

const cases: Case[] = [
  {
    name: "1. Курица + рис + брокколи",
    ids: ["chicken", "rice", "broccoli"],
    expectMin: 1,
    expectTypes: ["main_with_garnish_veg", "main_with_garnish"],
    check: (cs) => {
      const hit = cs.find((c) =>
        c.ingredients.includes("chicken") &&
        c.ingredients.includes("rice") &&
        c.ingredients.includes("broccoli")
      );
      return hit ? null : "нет блюда с курицей, рисом и брокколи";
    },
  },
  {
    name: "2. Курица + кабачок + грибы",
    ids: ["chicken", "zucchini", "mushroom"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find(
        (c) =>
          c.ingredients.includes("chicken") &&
          c.type === "main_with_veg"
      );
      return hit ? null : "ожидался тип main_with_veg";
    },
  },
  {
    name: "3. Рыба + картофель + лимон",
    ids: ["salmon", "potato", "lemon"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find(
        (c) =>
          c.ingredients.includes("salmon") &&
          c.ingredients.includes("potato")
      );
      return hit ? null : "нет блюда лосось+картофель";
    },
  },
  {
    name: "4. Тофу + рис + брокколи + морковь",
    ids: ["tofu", "rice", "broccoli", "carrot"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find((c) => c.ingredients.includes("tofu"));
      return hit ? null : "нет блюда с тофу";
    },
  },
  {
    name: "5. Яйца + томаты + грибы + сыр",
    ids: ["egg", "tomato", "mushroom", "cheese"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find((c) => c.type === "egg_dish");
      return hit ? null : "ожидался egg_dish";
    },
  },
  {
    name: "6. Баклажан + кабачок + томаты + сыр",
    ids: ["eggplant", "zucchini", "tomato", "cheese"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find((c) => c.type === "vegetable_bake");
      return hit ? null : "ожидался vegetable_bake";
    },
  },
  {
    name: "7. Только овощи",
    ids: ["zucchini", "broccoli", "tomato", "bell_pepper", "carrot"],
    expectMin: 1,
    check: (cs) => {
      const hit = cs.find((c) => c.type === "vegetable_bake");
      return hit ? null : "ожидалось овощное блюдо";
    },
  },
  {
    name: "8. Несколько белков и гарниров",
    ids: ["chicken", "salmon", "rice", "potato", "broccoli"],
    expectMin: 2,
    check: (cs) => {
      const mains = new Set(cs.map((c) => c.roles.main[0]));
      if (mains.size < 2) return "ожидались разные белковые основы";
      return null;
    },
  },
  {
    name: "9. Дублирующиеся ингредиенты (aliases)",
    ids: ["chicken", "rice", "top_rice", "garnish_rice", "broccoli"],
    expectMin: 1,
    check: (cs) => {
      for (const c of cs) {
        const riceCount = c.ingredients.filter((id) => id === "rice").length;
        if (riceCount > 1) return "рис дублируется в блюде";
        if (c.ingredients.includes("top_rice") || c.ingredients.includes("garnish_rice")) {
          return "в блюде остались alias-id";
        }
      }
      return null;
    },
  },
  {
    name: "10. Слишком мало ингредиентов",
    ids: ["chicken"],
    expectEmpty: true,
  },
];

function assertNoDupes(candidates: ReturnType<typeof buildDishCandidates>["candidates"]) {
  for (const c of candidates) {
    const set = new Set(c.ingredients);
    if (set.size !== c.ingredients.length) {
      return `дубликаты в ${c.title}`;
    }
  }
  return null;
}

function assertOnlySelected(
  candidates: ReturnType<typeof buildDishCandidates>["candidates"],
  selected: string[]
) {
  const allowed = new Set(getIngredientsByIds(selected).map((i) => i.id));
  for (const c of candidates) {
    for (const id of c.ingredients) {
      if (PANTRY_IDS.has(id)) continue;
      if (!allowed.has(id)) return `невыбранный продукт ${id} в ${c.title}`;
      if (!getIngredient(id)) return `неизвестный id ${id}`;
    }
  }
  return null;
}

function assertDeterministic(ids: string[]) {
  const a = buildDishCandidates(ids);
  const b = buildDishCandidates(ids);
  if (JSON.stringify(a.candidates) !== JSON.stringify(b.candidates)) {
    return "результат недетерминирован";
  }
  return null;
}

function main() {
  let failed = 0;

  for (const tc of cases) {
    const { candidates, missingSuggestions } = buildDishCandidates(tc.ids);
    const errors: string[] = [];

    if (tc.expectEmpty) {
      if (candidates.length > 0) {
        errors.push(`ожидался пустой список, получено ${candidates.length}`);
      }
      if (missingSuggestions.length === 0) {
        errors.push("нет подсказок о недостающих продуктах");
      }
    } else if (tc.expectMin != null && candidates.length < tc.expectMin) {
      errors.push(`ожидалось ≥${tc.expectMin}, получено ${candidates.length}`);
    }

    const d = assertNoDupes(candidates);
    if (d) errors.push(d);
    const s = assertOnlySelected(candidates, tc.ids);
    if (s) errors.push(s);
    const det = assertDeterministic(tc.ids);
    if (det) errors.push(det);
    if (tc.check) {
      const msg = tc.check(candidates);
      if (msg) errors.push(msg);
    }

    if (errors.length) {
      failed++;
      console.error(`FAIL ${tc.name}`);
      for (const e of errors) console.error(`  - ${e}`);
      console.error(
        `  candidates: ${candidates.map((c) => `${c.title} [${c.type} ${c.score}]`).join("; ") || "(none)"}`
      );
    } else {
      console.log(
        `OK   ${tc.name} → ${candidates.length} блюд` +
          (candidates[0] ? `: ${candidates.map((c) => c.title).join(" | ")}` : "")
      );
    }
  }

  // детерминизм на большом наборе
  const big = buildDishCandidates([
    "chicken",
    "beef",
    "rice",
    "potato",
    "broccoli",
    "zucchini",
    "mushroom",
    "cheese",
    "garlic",
  ]);
  if (big.candidates.length < 2) {
    failed++;
    console.error("FAIL большой набор: мало кандидатов");
  } else {
    console.log(`OK   большой набор → ${big.candidates.length} блюд`);
  }

  if (failed > 0) {
    console.error(`\n${failed} test case(s) failed`);
    process.exit(1);
  }
  console.log("\nAll dish-builder tests passed");
}

main();
