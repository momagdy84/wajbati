import type { Plan, Recipe, Settings, ShoppingList, ListLine, StoreId } from './types';
import { ITEM_MAP } from './data/items';
import { RECIPES, RECIPE_MAP } from './data/recipes';

/** Small seeded RNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Build the combined grocery list for the given recipes, scaled to `people`, costed at `store`. */
export function buildList(recipeIds: string[], people: number, store: StoreId): ShoppingList {
  const scale = people / 4;
  const qty: Record<string, number> = {};
  for (const id of recipeIds) {
    const rec = RECIPE_MAP[id];
    if (!rec) continue;
    for (const ing of rec.ingredients) qty[ing.item] = (qty[ing.item] ?? 0) + ing.qty * scale;
  }
  const lines: ListLine[] = [];
  let total = 0;
  for (const [id, q] of Object.entries(qty)) {
    const item = ITEM_MAP[id];
    if (!item) continue;
    const packs = item.prorata ? q / item.pack : Math.ceil(q / item.pack - 1e-9);
    const cost = round2(packs * item.prices[store]);
    lines.push({ item, qty: round2(q), packs: item.prorata ? round2(packs) : packs, cost });
    total += cost;
  }
  return { lines, total: round2(total) };
}

function eligible(diet: Settings['diet']): Recipe[] {
  return diet === 'veg' ? RECIPES.filter((r) => r.tags.includes('veg')) : RECIPES;
}

function diversity(recs: Recipe[]): number {
  const groups = new Set(recs.map((r) => r.group)).size;
  const maxSame = Math.max(...Object.values(recs.reduce<Record<string, number>>((m, r) => ((m[r.group] = (m[r.group] ?? 0) + 1), m), {})));
  return groups * 2 - maxSame;
}

export interface PlanResult {
  plan: Plan;
  list: ShoppingList;
  overBudget: boolean;
}

/** Pick 7 distinct dinners whose grocery list fits the budget; fall back to the cheapest set found. */
export function makePlan(settings: Settings, seed: number, attempts = 400): PlanResult {
  const pool = eligible(settings.diet);
  const n = Math.min(7, pool.length);
  const rand = rng(seed * 7919 + 13);
  let best: { ids: string[]; list: ShoppingList; score: number } | null = null;
  let cheapest: { ids: string[]; list: ShoppingList } | null = null;

  for (let a = 0; a < attempts; a++) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const picked = copy.slice(0, n);
    const ids = picked.map((p) => p.id);
    const list = buildList(ids, settings.people, settings.store);
    if (!cheapest || list.total < cheapest.list.total) cheapest = { ids, list };
    if (list.total <= settings.budget) {
      const score = diversity(picked) + rand() * 0.5;
      if (!best || score > best.score) best = { ids, list, score };
    }
  }
  if (best) return { plan: { recipeIds: best.ids, seed }, list: best.list, overBudget: false };
  const c = cheapest!;
  return { plan: { recipeIds: c.ids, seed }, list: c.list, overBudget: true };
}

/** Swap one meal for another that keeps the plan within budget when possible. */
export function swapMeal(settings: Settings, plan: Plan, index: number): PlanResult {
  const pool = eligible(settings.diet).filter((r) => !plan.recipeIds.includes(r.id));
  const rand = rng(plan.seed * 31 + index * 101 + plan.recipeIds.length);
  const order = [...pool].sort(() => rand() - 0.5);
  let fallback: PlanResult | null = null;
  for (const cand of order) {
    const ids = [...plan.recipeIds];
    ids[index] = cand.id;
    const list = buildList(ids, settings.people, settings.store);
    const res: PlanResult = { plan: { ...plan, recipeIds: ids }, list, overBudget: list.total > settings.budget };
    if (!res.overBudget) return res;
    if (!fallback || list.total < fallback.list.total) fallback = res;
  }
  if (fallback) return fallback;
  const list = buildList(plan.recipeIds, settings.people, settings.store);
  return { plan, list, overBudget: list.total > settings.budget };
}
