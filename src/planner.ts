import type { Plan, Recipe, Settings, ShoppingList, ListLine, StoreId, MyPrices } from './types';
import { priceOf } from './myPrices';
import { ITEM_MAP, STORE_IDS } from './data/items';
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

/**
 * Build the combined grocery list for the given recipes, scaled to `people`, costed at `store`.
 * Items in `have` are listed but cost nothing and stay out of the total. `mine` overrides the app's prices.
 */
export function buildList(recipeIds: string[], people: number, store: StoreId, have: string[] = [], mine: MyPrices = {}): ShoppingList {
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
    const price = priceOf(item, store, mine);
    const packs = item.prorata ? q / item.pack : Math.ceil(q / item.pack - 1e-9);
    const isHave = have.includes(id);
    const cost = isHave ? 0 : round2(packs * price.sar);
    lines.push({ item, qty: round2(q), packs: item.prorata ? round2(packs) : packs, cost, source: price.source, have: isHave });
    total += cost;
  }
  return { lines, total: round2(total) };
}

/** The grocery list for a plan under the user's settings. */
export const listFor = (s: Settings, ids: string[], store: StoreId = s.store) => buildList(ids, s.people, store, s.pantry, s.myPrices);

/** Recipes allowed by the diet, the excluded ingredients and the kitchen equipment. */
export function eligible(s: Pick<Settings, 'diet' | 'exclude' | 'tools'>): Recipe[] {
  return RECIPES.filter(
    (r) =>
      (s.diet !== 'veg' || r.tags.includes('veg')) &&
      !r.ingredients.some((i) => s.exclude.includes(i.item)) &&
      r.needs.every((n) => s.tools.includes(n)),
  );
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

/** Locked recipes from `prev` that still fit the settings, at their day index. */
function keptSlots(s: Settings, prev?: Plan): (string | null)[] {
  const slots: (string | null)[] = Array(s.days).fill(null);
  if (!prev) return slots;
  const ok = new Set(eligible(s).map((r) => r.id));
  prev.recipeIds.forEach((id, i) => {
    if (i < s.days && prev.locked.includes(id) && ok.has(id)) slots[i] = id;
  });
  return slots;
}

/**
 * Pick `settings.days` distinct dinners whose grocery list fits the budget; fall back to the cheapest set found.
 * Meals locked in `prev` stay on their day.
 */
export function makePlan(settings: Settings, seed: number, prev?: Plan, attempts = 400): PlanResult {
  const slots = keptSlots(settings, prev);
  const kept = slots.filter((x): x is string => !!x);
  const pool = eligible(settings).filter((r) => !kept.includes(r.id));
  const open = slots.filter((x) => !x).length;
  const n = Math.min(open, pool.length);
  const rand = rng(seed * 7919 + 13);
  let best: { ids: string[]; list: ShoppingList; score: number } | null = null;
  let cheapest: { ids: string[]; list: ShoppingList } | null = null;

  for (let a = 0; a < attempts; a++) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const fill = copy.slice(0, n).map((p) => p.id);
    const ids = slots.map((x) => x ?? fill.shift() ?? null).filter((x): x is string => !!x);
    const list = listFor(settings, ids);
    if (!cheapest || list.total < cheapest.list.total) cheapest = { ids, list };
    if (list.total <= settings.budget) {
      const score = diversity(ids.map((id) => RECIPE_MAP[id])) + rand() * 0.5;
      if (!best || score > best.score) best = { ids, list, score };
    }
  }
  const pick = best ?? cheapest!;
  const locked = kept.filter((id) => pick.ids.includes(id));
  return { plan: { recipeIds: pick.ids, seed, locked }, list: pick.list, overBudget: !best };
}

/** Swap one meal for another that keeps the plan within budget when possible. Locked meals are not swapped. */
export function swapMeal(settings: Settings, plan: Plan, index: number): PlanResult {
  const current = listFor(settings, plan.recipeIds);
  if (plan.locked.includes(plan.recipeIds[index])) {
    return { plan, list: current, overBudget: current.total > settings.budget };
  }
  const pool = eligible(settings).filter((r) => !plan.recipeIds.includes(r.id));
  const rand = rng(plan.seed * 31 + index * 101 + plan.recipeIds.length);
  const order = [...pool].sort(() => rand() - 0.5);
  let fallback: PlanResult | null = null;
  for (const cand of order) {
    const ids = [...plan.recipeIds];
    ids[index] = cand.id;
    const list = listFor(settings, ids);
    const res: PlanResult = { plan: { ...plan, recipeIds: ids }, list, overBudget: list.total > settings.budget };
    if (!res.overBudget) return res;
    if (!fallback || list.total < fallback.list.total) fallback = res;
  }
  return fallback ?? { plan, list: current, overBudget: current.total > settings.budget };
}

export interface StoreTotal {
  store: StoreId;
  total: number;
  /** Costed lines priced from the estimate fallback rather than a recorded price. */
  estimated: number;
  lines: number;
}

/** What the same plan costs at each store, cheapest first. */
export function compareStores(settings: Settings, ids: string[]): StoreTotal[] {
  return STORE_IDS.map((store) => {
    const list = listFor(settings, ids, store);
    const costed = list.lines.filter((l) => !l.have);
    return { store, total: list.total, estimated: costed.filter((l) => l.source === 'estimate').length, lines: costed.length };
  }).sort((a, b) => a.total - b.total);
}

/**
 * The cheapest plan total the search finds for each store under these settings (no locks).
 * It is a search result, not a proven minimum, so the UI should present it as approximate.
 */
export function minBudgets(settings: Settings): Record<StoreId, number> {
  const out = {} as Record<StoreId, number>;
  for (const store of STORE_IDS) out[store] = makePlan({ ...settings, store, budget: -1 }, 1).list.total;
  return out;
}
