import { makePlan, swapMeal, buildList, compareStores, eligible, listFor, minBudgets } from '../src/planner';
import { parsePrice, withMyPrice } from '../src/myPrices';
import { RECIPES, costPerServing, BUDGET_PER_SERVING, QUICK_MINUTES, HIGH_PROTEIN } from '../src/data/recipes';
import { ITEMS, ITEM_MAP, STORE_IDS, STORES, pricesAsOf } from '../src/data/items';
import PRICES from '../src/data/prices.json';
import { listText } from '../src/listText';
import type { Settings, StoreId, Tool } from '../src/types';
import { TOOLS, DEFAULT_TOOLS } from '../src/data/tools';

let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) { fail++; console.log('FAIL', m); } };
const ALL_TOOLS: Tool[] = ['stove', 'oven', 'pressure', 'airfryer', 'ricecooker', 'blender'];
const base: Settings = { lang: 'ar', budget: 300, store: 'lulu', people: 4, diet: 'any', days: 7, exclude: [], pantry: [], tools: ALL_TOOLS, myPrices: {} };

// Data
for (const r of RECIPES) for (const i of r.ingredients) ok(!!ITEM_MAP[i.item], `${r.id} missing item ${i.item}`);
for (const it of ITEMS) for (const s of STORE_IDS) ok(it.prices[s].sar > 0, `${it.id}@${s} has a price`);
ok(ITEM_MAP.cucumber.prices.tamimi.source === 'estimate', 'held Tamimi cucumber is not used');
ok(ITEM_MAP.garlic.prices.tamimi.source === 'estimate', 'held Tamimi garlic is not used');
ok(ITEM_MAP.wraps.prices.tamimi.sar === 7.95, 'Tamimi wraps use shelf price, not the 4.99 promo');
ok(ITEM_MAP.tomato.prices.tamimi.sar === 9.5, 'Tamimi tomato 500 g record scaled to the 1 kg pack');
ok(ITEM_MAP.milk.prices.panda.source === 'estimate', 'untraceable Panda milk price is an estimate');
for (const r of PRICES.records) ok(!('promoPrice' in r) || (r as { promoPrice: number }).promoPrice < r.price, `promo below shelf for ${r.item}@${r.store}`);
ok(pricesAsOf('lulu') === '2026-10-28', 'Lulu as-of date');
ok(pricesAsOf('othaim') === '2026-03', 'Othaim only has the Argaam basket');

// Store links
for (const st of STORES) ok(/^https:\/\/[^?#\s]+$/.test(st.url), `${st.id} has a plain https link with no query data`);
ok(STORES.length === STORE_IDS.length, 'every store has a link');

// Recipes
ok(RECIPES.length >= 63, `at least 60 recipes (${RECIPES.length})`);
ok(new Set(RECIPES.map((r) => r.id)).size === RECIPES.length, 'recipe ids unique');
ok(new Set(RECIPES.map((r) => r.name.ar)).size === RECIPES.length, 'Arabic names unique');
for (const r of RECIPES) {
  ok(r.steps.ar.length === r.steps.en.length && r.steps.ar.length >= 3, `${r.id} has matching Arabic and English steps`);
  ok(r.tags.includes('quick') === r.minutes <= QUICK_MINUTES, `${r.id} quick tag matches minutes`);
  ok(r.tags.includes('highProtein') === r.protein >= HIGH_PROTEIN, `${r.id} high-protein tag matches protein`);
  ok(r.tags.includes('budget') === costPerServing(r.ingredients) <= BUDGET_PER_SERVING, `${r.id} budget tag matches cost`);
  const meat = r.ingredients.some((i) => ITEM_MAP[i.item].aisle === 'meat' || i.item === 'tuna');
  ok(r.tags.includes('veg') === !meat, `${r.id} veg tag matches ingredients`);
  ok((r.group === 'veg' || r.group === 'egg') === !meat, `${r.id} protein group agrees with ingredients`);
  ok(new Set(r.ingredients.map((i) => i.item)).size === r.ingredients.length, `${r.id} lists each item once`);
  ok(r.kcal > 0 && r.protein > 0 && r.kcal >= r.protein * 4, `${r.id} nutrition is plausible`);
}
for (const id of Object.keys(PRICES.estimates)) ok(!!ITEM_MAP[id], `estimate ${id} has an item`);
ok(eligible({ diet: 'veg', exclude: [], tools: ALL_TOOLS }).length >= 14, 'enough vegetarian recipes for two weeks');

// Kitchen tools
{
  const valid = new Set<string>(TOOLS.map((x) => x.id));
  for (const r of RECIPES) {
    ok(r.needs.length > 0 && r.needs.every((n) => valid.has(n)), `${r.id} needs valid tools`);
    ok(r.needs.includes('stove') || r.needs.length === 1, `${r.id} needs a stove or exactly one appliance`);
  }
  for (const tool of TOOLS) ok(RECIPES.some((r) => r.needs.includes(tool.id)), `a recipe uses ${tool.id}`);
  for (const tool of ['oven', 'pressure', 'airfryer', 'ricecooker', 'blender'] as Tool[]) {
    const without = ALL_TOOLS.filter((x) => x !== tool);
    const pool = eligible({ diet: 'any', exclude: [], tools: without });
    ok(pool.every((r) => !r.needs.includes(tool)), `no ${tool} recipes without ${tool}`);
    ok(pool.length < RECIPES.length, `${tool} unlocks recipes`);
    for (let seed = 1; seed < 6; seed++) {
      const res = makePlan({ ...base, tools: without }, seed);
      ok(res.plan.recipeIds.every((id) => !RECIPES.find((r) => r.id === id)!.needs.includes(tool)), `plan avoids ${tool} (seed ${seed})`);
    }
  }
  const stoveOnly: Tool[] = ['stove'];
  ok(eligible({ diet: 'any', exclude: [], tools: stoveOnly }).length >= 40, 'a stove alone still opens at least 40 recipes');
  ok(eligible({ diet: 'veg', exclude: [], tools: stoveOnly }).length >= 14, 'stove-only vegetarians get two weeks of dinners');
  const plain = makePlan({ ...base, tools: stoveOnly }, 4);
  ok(plain.plan.recipeIds.length === 7 && plain.plan.recipeIds.every((id) => RECIPES.find((r) => r.id === id)!.needs.join() === 'stove'), 'stove-only plan has 7 stove recipes');
  const none = makePlan({ ...base, tools: [] }, 1);
  ok(none.plan.recipeIds.length === 0 && !none.overBudget, 'no tools gives an empty plan, not a crash');
  const sw = swapMeal({ ...base, tools: stoveOnly }, plain.plan, 0);
  ok(sw.plan.recipeIds.every((id) => RECIPES.find((r) => r.id === id)!.needs.join() === 'stove'), 'swap respects tools');
  const locked = { ...plain.plan, locked: [plain.plan.recipeIds[0]] };
  const dropped = makePlan({ ...base, tools: [] }, 2, locked);
  ok(dropped.plan.locked.length === 0, 'a lock the tools no longer allow is dropped');
  ok(DEFAULT_TOOLS.includes('stove'), 'stove is a default tool');
}

// Core plan, every store and budget
const stores: StoreId[] = ['lulu', 'othaim', 'tamimi', 'panda'];
for (const store of stores) {
  for (const budget of [200, 300, 450]) {
    const s: Settings = { ...base, budget, store };
    const res = makePlan(s, 1);
    ok(new Set(res.plan.recipeIds).size === 7, 'distinct 7');
    ok(res.overBudget === (res.list.total > budget), 'flag consistent');
    const sw = swapMeal(s, res.plan, 2);
    ok(new Set(sw.plan.recipeIds).size === 7, 'swap distinct');
    console.log(store, budget, res.list.total, res.overBudget ? 'OVER' : 'ok');
  }
}
const v = makePlan({ ...base, lang: 'en', diet: 'veg' }, 3);
ok(v.plan.recipeIds.every((id) => RECIPES.find((r) => r.id === id)!.tags.includes('veg')), 'veg only');
console.log('veg', v.plan.recipeIds.length, v.list.total);

// Day count
for (const days of [3, 4, 5, 6, 7]) {
  const r = makePlan({ ...base, days }, 2);
  ok(r.plan.recipeIds.length === days, `days=${days} gives ${days} meals`);
  ok(new Set(r.plan.recipeIds).size === days, `days=${days} distinct`);
}
ok(makePlan({ ...base, days: 3 }, 2).list.total < makePlan({ ...base, days: 7 }, 2).list.total, '3 days cheaper than 7');

// Locks
{
  const first = makePlan({ ...base, budget: 450 }, 5);
  const keepA = first.plan.recipeIds[1], keepB = first.plan.recipeIds[4];
  const locked = { ...first.plan, locked: [keepA, keepB] };
  for (let seed = 6; seed < 16; seed++) {
    const next = makePlan({ ...base, budget: 450 }, seed, locked);
    ok(next.plan.recipeIds[1] === keepA && next.plan.recipeIds[4] === keepB, `locked meals stay on their day (seed ${seed})`);
    ok(new Set(next.plan.recipeIds).size === 7, 'locked plan distinct');
    ok(next.plan.locked.length === 2, 'locks carried over');
  }
  const sw = swapMeal({ ...base, budget: 450 }, locked, 1);
  ok(sw.plan.recipeIds[1] === keepA, 'swap leaves a locked meal alone');
  const shorter = makePlan({ ...base, budget: 450, days: 3 }, 7, locked);
  ok(shorter.plan.recipeIds[1] === keepA && !shorter.plan.locked.includes(keepB), 'lock past the last day is dropped');
}

// Exclusions
{
  const s = { ...base, exclude: ['chicken', 'shrimp'] };
  const pool = eligible(s);
  ok(pool.every((r) => !r.ingredients.some((i) => i.item === 'chicken' || i.item === 'shrimp')), 'eligible respects exclusions');
  for (let seed = 1; seed < 6; seed++) {
    const r = makePlan(s, seed);
    ok(r.plan.recipeIds.every((id) => pool.some((p) => p.id === id)), `excluded items never planned (seed ${seed})`);
    ok(r.list.lines.every((l) => l.item.id !== 'chicken' && l.item.id !== 'shrimp'), 'excluded items not on list');
  }
  const lockedChicken = makePlan(base, 1);
  const chickenId = lockedChicken.plan.recipeIds.find((id) => RECIPES.find((r) => r.id === id)!.ingredients.some((i) => i.item === 'chicken'));
  if (chickenId) {
    const r = makePlan(s, 2, { ...lockedChicken.plan, locked: [chickenId] });
    ok(!r.plan.recipeIds.includes(chickenId), 'a locked meal that is now excluded is dropped');
  }
  const tiny = makePlan({ ...base, exclude: ['chicken', 'lamb', 'mince', 'fish', 'shrimp', 'eggs', 'milk', 'yoghurt', 'feta'] }, 1);
  ok(tiny.plan.recipeIds.length <= 7, 'heavy exclusions do not crash');
}

// Pantry
{
  const ids = makePlan(base, 1).plan.recipeIds;
  const full = listFor(base, ids);
  const withPantry = listFor({ ...base, pantry: ['rice', 'oil', 'spices'] }, ids);
  const saved = full.lines.filter((l) => ['rice', 'oil', 'spices'].includes(l.item.id)).reduce((n, l) => n + l.cost, 0);
  ok(Math.abs(full.total - withPantry.total - saved) < 0.02, 'pantry removes exactly those items from the total');
  ok(withPantry.lines.filter((l) => l.have).every((l) => l.cost === 0), 'pantry lines cost 0');
  ok(withPantry.lines.length === full.lines.length, 'pantry lines still listed');
}

// Store comparison and minimum budget
{
  const ids = makePlan(base, 1).plan.recipeIds;
  const cmp = compareStores(base, ids);
  ok(cmp.length === 4 && new Set(cmp.map((c) => c.store)).size === 4, 'one row per store');
  ok(cmp.every((c, i) => i === 0 || cmp[i - 1].total <= c.total), 'sorted cheapest first');
  for (const c of cmp) ok(c.total === buildList(ids, 4, c.store).total, `${c.store} total matches buildList`);
  ok(cmp.every((c) => c.estimated <= c.lines), 'estimate count within line count');
  const mins = minBudgets({ ...base, budget: 200 });
  for (const s of STORE_IDS) {
    const r = makePlan({ ...base, budget: Math.ceil(mins[s] / 5) * 5, store: s }, 1);
    ok(!r.overBudget, `suggested minimum budget works at ${s} (${mins[s]})`);
  }
  console.log('min budgets (4 people)', mins);
}

// Nutrition stays per serving; quantities scale with people
{
  const ids = makePlan(base, 1).plan.recipeIds;
  const two = buildList(ids, 2, 'lulu'), six = buildList(ids, 6, 'lulu');
  for (const l of two.lines) {
    const m = six.lines.find((x) => x.item.id === l.item.id)!;
    ok(Math.abs(m.qty - l.qty * 3) < 0.03, `${l.item.id} qty scales 2 -> 6 people`);
  }
}

// Shared list text
{
  const s: Settings = { ...base, days: 3, pantry: ['rice'] };
  const list = listFor(s, makePlan(s, 1).plan.recipeIds);
  const ar = listText(list, s), en = listText(list, { ...s, lang: 'en' });
  ok(ar.includes('ر.س') && !/\d/.test(ar), 'Arabic share text uses Arabic digits and ر.س');
  ok(en.includes('SAR') && en.includes('Approximate total'), 'English share text');
  ok(!en.includes('Basmati rice'), 'pantry items left off the shared list');
  console.log(ar);
}

// The household's own prices
{
  const ids = makePlan(base, 1).plan.recipeIds;
  const before = listFor(base, ids);
  const line = before.lines.find((l) => !l.item.prorata)!;
  const mine = withMyPrice({}, line.item.id, 'lulu', 99, '2026-11-30');
  const after = listFor({ ...base, myPrices: mine }, ids);
  const changed = after.lines.find((l) => l.item.id === line.item.id)!;
  ok(changed.source === 'user' && Math.abs(changed.cost - 99 * line.packs) < 0.01, 'own price is used and marked');
  ok(Math.abs(after.total - before.total - (changed.cost - line.cost)) < 0.02, 'total moves by exactly that line');
  ok(listFor({ ...base, myPrices: mine }, ids, 'panda').total === listFor(base, ids, 'panda').total, 'own price applies to its store only');
  const cmp = compareStores({ ...base, myPrices: mine }, ids).find((c) => c.store === 'lulu')!;
  ok(cmp.total === after.total, 'store comparison uses own price');
  ok(listFor({ ...base, myPrices: withMyPrice(mine, line.item.id, 'lulu', null) }, ids).total === before.total, 'reset restores the app price');
  ok(Object.keys(mine).length === 1, 'withMyPrice does not mutate its input');
  ok(parsePrice('12.5') === 12.5 && parsePrice('١٢٫٥') === 12.5 && parsePrice(' 7,25 ') === 7.25, 'parses Western and Arabic digits');
  for (const bad of ['', '0', '-3', 'abc', '1.2.3', '100000']) ok(parsePrice(bad) === null, `rejects "${bad}"`);
}

console.log(fail ? `FAILED (${fail})` : 'ALL PASS');
process.exit(fail ? 1 : 0);
