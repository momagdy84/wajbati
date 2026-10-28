import { makePlan, swapMeal, buildList } from '../src/planner';
import { RECIPES } from '../src/data/recipes';
import { ITEM_MAP } from '../src/data/items';
import type { Settings, StoreId } from '../src/types';

let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) { fail++; console.log('FAIL', m); } };

for (const r of RECIPES) for (const i of r.ingredients) ok(!!ITEM_MAP[i.item], `${r.id} missing item ${i.item}`);

const stores: StoreId[] = ['lulu', 'othaim', 'tamimi', 'panda'];
for (const store of stores) {
  for (const budget of [200, 300, 450]) {
    const s: Settings = { lang: 'ar', budget, store, people: 4, diet: 'any' };
    const res = makePlan(s, 1);
    ok(new Set(res.plan.recipeIds).size === 7, 'distinct 7');
    ok(res.overBudget === (res.list.total > budget), 'flag consistent');
    const sw = swapMeal(s, res.plan, 2);
    ok(new Set(sw.plan.recipeIds).size === 7, 'swap distinct');
    console.log(store, budget, res.list.total, res.overBudget ? 'OVER' : 'ok');
  }
}
const v = makePlan({ lang: 'en', budget: 300, store: 'lulu', people: 4, diet: 'veg' }, 3);
ok(v.plan.recipeIds.every((id) => RECIPES.find((r) => r.id === id)!.tags.includes('veg')), 'veg only');
console.log('veg', v.plan.recipeIds.length, v.list.total);
console.log(fail ? 'FAILED' : 'ALL PASS');
process.exit(fail ? 1 : 0);
