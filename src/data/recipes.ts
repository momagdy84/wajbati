import type { Recipe, ProteinGroup, Tag, Ingredient, Cuisine, Tool } from '../types';
import { ITEM_MAP } from './items';

type Row = [string, number];

/**
 * Equipment a recipe cannot do without. Anything not listed needs only a stove.
 * Recipes that say "oven or pan" are left on the stove so they stay open to more households.
 */
const NEEDS: Record<string, Tool[]> = {
  mandi: ['stove', 'oven'], 'chicken-mandi': ['stove', 'oven'], 'chicken-rice': ['stove', 'oven'], saleeg: ['stove', 'oven'],
  'chicken-tray': ['oven'], 'kofta-tahini': ['oven'], pizza: ['oven'], 'grilled-fish': ['oven'],
  musaqaa: ['stove', 'oven'], 'macarona-bechamel': ['stove', 'oven'], 'hummus-fatteh': ['stove', 'oven'],
  madghout: ['pressure'], falafel: ['stove', 'blender'],
  'airfryer-chicken': ['airfryer'], 'airfryer-fish': ['airfryer'], 'ricecooker-chicken': ['ricecooker'],
};

/** A dinner is tagged budget at or under this cost per serving, at Lulu prices, before pack rounding. */
export const BUDGET_PER_SERVING = 5;
/** Quick means ready in this many minutes or fewer. */
export const QUICK_MINUTES = 30;
/** High protein means at least this many grams per serving. */
export const HIGH_PROTEIN = 30;

/** Ingredient cost of one serving at Lulu, pro rata (no whole-pack rounding). */
export function costPerServing(ingredients: Ingredient[]): number {
  const total = ingredients.reduce((n, i) => n + (i.qty / ITEM_MAP[i.item].pack) * ITEM_MAP[i.item].prices.lulu.sar, 0);
  return Math.round((total / 4) * 100) / 100;
}

/** Tags that follow from the data, so they cannot drift from the recipe. */
function derivedTags(ingredients: Ingredient[], minutes: number, protein: number): Tag[] {
  const out: Tag[] = [];
  if (minutes <= QUICK_MINUTES) out.push('quick');
  if (protein >= HIGH_PROTEIN) out.push('highProtein');
  if (!ingredients.some((i) => ITEM_MAP[i.item].aisle === 'meat' || i.item === 'tuna')) out.push('veg');
  if (costPerServing(ingredients) <= BUDGET_PER_SERVING) out.push('budget');
  return out;
}

function r(
  id: string,
  cuisine: Cuisine,
  ar: string,
  en: string,
  minutes: number,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  group: ProteinGroup,
  /** Hand-set tags only: comfort, kids. */
  tags: Tag[],
  ing: Row[],
  stepsAr: string[],
  stepsEn: string[],
): Recipe {
  const ingredients: Ingredient[] = ing.map(([item, qty]) => ({ item, qty }));
  return {
    id, cuisine, needs: NEEDS[id] ?? ['stove'], name: { ar, en }, minutes, kcal, protein, carbs, fat, group,
    tags: [...tags, ...derivedTags(ingredients, minutes, protein)], ingredients,
    steps: { ar: stepsAr, en: stepsEn },
  };
}

export const RECIPES: Recipe[] = [
  r('kabsa', 'saudi', 'كبسة دجاج', 'Chicken kabsa', 60, 640, 38, 70, 20, 'chicken', ['comfort'],
    [['chicken', 1], ['rice', 0.6], ['onion', 0.3], ['tomato', 0.3], ['paste', 1], ['carrot', 0.25], ['oil', 0.08], ['spices', 0.3]],
    ['قطّع الدجاج وحمّره مع البصل في الزيت.', 'أضف الطماطم والمعجون والبهارات وكمية من الماء واتركها تغلي.', 'أضف الأرز المنقوع واتركه على نار هادئة حتى ينضج.'],
    ['Brown the chicken pieces with the onion in oil.', 'Add tomato, paste, spices and water, then bring to a boil.', 'Add soaked rice and cook on low heat until done.']),

  r('mandi', 'yemeni', 'مندي لحم', 'Lamb mandi', 90, 720, 36, 72, 30, 'lamb', ['comfort'],
    [['lamb', 1], ['rice', 0.6], ['onion', 0.3], ['oil', 0.05], ['spices', 0.3]],
    ['تبّل اللحم بالبهارات واتركه نصف ساعة.', 'اطبخ اللحم في ماء مع البصل حتى ينضج.', 'اطبخ الأرز بمرق اللحم وقدّمه مع اللحم.'],
    ['Season the lamb and rest for 30 minutes.', 'Simmer lamb with onion until tender.', 'Cook the rice in the broth and serve with the lamb.']),

  r('shakshuka', 'maghreb', 'شكشوكة', 'Shakshuka', 20, 320, 18, 16, 20, 'egg', [],
    [['eggs', 6], ['tomato', 0.6], ['onion', 0.2], ['pepper', 0.15], ['garlic', 0.03], ['oil', 0.04], ['bread', 4]],
    ['قلّب البصل والفلفل والثوم في الزيت.', 'أضف الطماطم المقطعة واتركها حتى تتكثف.', 'اكسر البيض فوق الصلصة واطبخ حتى يتماسك. قدّمها مع الخبز.'],
    ['Sauté onion, pepper and garlic in oil.', 'Add chopped tomato and cook until thick.', 'Crack eggs into the sauce and cook until set. Serve with bread.']),

  r('lentil-soup', 'levant', 'شوربة عدس', 'Lentil soup', 35, 380, 20, 56, 8, 'veg', [],
    [['lentils', 0.3], ['onion', 0.2], ['carrot', 0.2], ['potato', 0.2], ['lemon', 0.1], ['oil', 0.04], ['bread', 4], ['spices', 0.2]],
    ['حمّر البصل والجزر في الزيت.', 'أضف العدس والبطاطس والبهارات وماء واتركها 25 دقيقة.', 'اهرسها وقدّمها مع الليمون والخبز.'],
    ['Sauté onion and carrot in oil.', 'Add lentils, potato, spices and water; simmer 25 minutes.', 'Blend and serve with lemon and bread.']),

  r('chicken-rice', 'saudi', 'دجاج مشوي مع أرز', 'Roast chicken with rice', 50, 600, 40, 60, 18, 'chicken', ['kids'],
    [['chicken', 1], ['rice', 0.5], ['lemon', 0.15], ['garlic', 0.03], ['oil', 0.05], ['spices', 0.3], ['cucumber', 0.3]],
    ['تبّل الدجاج بالليمون والثوم والبهارات.', 'اشوه في الفرن على 200 درجة حتى ينضج.', 'قدّمه مع الأرز وسلطة الخيار.'],
    ['Marinate chicken with lemon, garlic and spices.', 'Roast at 200°C until cooked through.', 'Serve with rice and cucumber salad.']),

  r('okra', 'gulf', 'بامية باللحم', 'Okra stew with mince', 40, 420, 24, 28, 24, 'beef', ['comfort'],
    [['okra', 0.5], ['mince', 0.4], ['onion', 0.2], ['tomato', 0.3], ['paste', 1], ['rice', 0.4], ['oil', 0.04]],
    ['حمّر اللحم المفروم مع البصل.', 'أضف البامية والطماطم والمعجون وقليلاً من الماء.', 'اتركها 25 دقيقة وقدّمها مع الأرز.'],
    ['Brown the mince with onion.', 'Add okra, tomato, paste and a little water.', 'Simmer 25 minutes and serve with rice.']),

  r('foul', 'egyptian', 'فول بالزيت والليمون', 'Foul with lemon and oil', 10, 330, 16, 44, 10, 'veg', [],
    [['foul', 3], ['lemon', 0.1], ['tomato', 0.2], ['parsley', 1], ['oil', 0.03], ['bread', 4]],
    ['سخّن الفول مع قليل من الماء.', 'اهرسه جزئياً وأضف الليمون والزيت.', 'زيّنه بالطماطم والبقدونس وقدّمه مع الخبز.'],
    ['Warm the foul with a splash of water.', 'Mash lightly; add lemon and oil.', 'Top with tomato and parsley; serve with bread.']),

  r('grilled-fish', 'gulf', 'سمك مشوي مع خضار', 'Grilled fish with vegetables', 30, 380, 34, 20, 16, 'fish', [],
    [['fish', 0.6], ['zucchini', 0.4], ['tomato', 0.3], ['lemon', 0.15], ['garlic', 0.02], ['oil', 0.04], ['rice', 0.3]],
    ['تبّل السمك بالليمون والثوم.', 'اشوه مع الكوسا والطماطم 15 دقيقة.', 'قدّمه مع الأرز.'],
    ['Season fish with lemon and garlic.', 'Grill with zucchini and tomato for 15 minutes.', 'Serve with rice.']),

  r('shrimp-rice', 'gulf', 'روبيان مع أرز', 'Shrimp with rice', 30, 450, 28, 56, 12, 'shrimp', [],
    [['shrimp', 0.5], ['rice', 0.4], ['onion', 0.2], ['tomato', 0.3], ['garlic', 0.02], ['oil', 0.04], ['spices', 0.2]],
    ['قلّب البصل والثوم في الزيت.', 'أضف الطماطم والبهارات ثم الروبيان لخمس دقائق.', 'قدّمه فوق الأرز المسلوق.'],
    ['Sauté onion and garlic in oil.', 'Add tomato, spices, then shrimp for five minutes.', 'Serve over cooked rice.']),

  r('koshari', 'egyptian', 'كشري', 'Koshari', 45, 520, 17, 92, 9, 'veg', [],
    [['rice', 0.3], ['pasta', 0.2], ['lentils', 0.2], ['chickpeas', 1], ['onion', 0.3], ['tomato', 0.4], ['paste', 1], ['oil', 0.05]],
    ['اسلق الأرز والمكرونة والعدس كلاً على حدة.', 'اصنع صلصة من الطماطم والمعجون والثوم.', 'ضع الطبقات وأضف الحمص والبصل المحمّر.'],
    ['Cook rice, pasta and lentils separately.', 'Make a sauce from tomato and paste.', 'Layer everything and top with chickpeas and fried onion.']),

  r('chicken-wrap', 'levant', 'لفائف دجاج', 'Chicken wraps', 25, 480, 34, 44, 16, 'chicken', ['kids'],
    [['chicken', 0.6], ['wraps', 8], ['yoghurt', 0.15], ['cucumber', 0.2], ['tomato', 0.2], ['garlic', 0.02], ['spices', 0.2]],
    ['تبّل الدجاج واطهه في المقلاة.', 'اخلط الزبادي مع الثوم للصلصة.', 'لف الدجاج والخضار والصلصة في الخبز.'],
    ['Season and pan-cook the chicken.', 'Mix yoghurt with garlic for the sauce.', 'Wrap chicken, vegetables and sauce in bread.']),

  r('eggplant', 'levant', 'باذنجان بالصلصة', 'Eggplant in tomato sauce', 35, 340, 8, 36, 18, 'veg', [],
    [['eggplant', 0.8], ['tomato', 0.4], ['onion', 0.2], ['garlic', 0.03], ['oil', 0.06], ['rice', 0.35]],
    ['قطّع الباذنجان وحمّره في الزيت.', 'أضف البصل والثوم والطماطم واتركها 15 دقيقة.', 'قدّمه مع الأرز.'],
    ['Slice and brown the eggplant in oil.', 'Add onion, garlic and tomato; simmer 15 minutes.', 'Serve with rice.']),

  r('machboos', 'gulf', 'مجبوس لحم', 'Lamb machboos', 80, 700, 34, 70, 28, 'lamb', ['comfort'],
    [['lamb', 1], ['rice', 0.6], ['onion', 0.3], ['tomato', 0.3], ['lemon', 0.1], ['spices', 0.3], ['oil', 0.05]],
    ['حمّر اللحم مع البصل والبهارات.', 'أضف الطماطم والماء واتركه حتى ينضج.', 'أضف الأرز والليمون واطبخ حتى يجف المرق.'],
    ['Brown the lamb with onion and spices.', 'Add tomato and water; cook until tender.', 'Add rice and lemon; cook until the broth is absorbed.']),

  r('pasta-mince', 'international', 'مكرونة بصلصة اللحم', 'Pasta with meat sauce', 30, 560, 28, 66, 18, 'beef', ['kids'],
    [['pasta', 0.5], ['mince', 0.4], ['onion', 0.2], ['tomato', 0.4], ['paste', 1], ['garlic', 0.02], ['oil', 0.03]],
    ['اسلق المكرونة.', 'حمّر اللحم مع البصل والثوم ثم أضف الطماطم والمعجون.', 'اخلط الصلصة مع المكرونة.'],
    ['Boil the pasta.', 'Brown mince with onion and garlic, then add tomato and paste.', 'Toss the sauce with the pasta.']),

  r('omelette', 'international', 'عجة بالجبن والخضار', 'Feta and veggie omelette', 15, 360, 22, 10, 26, 'egg', ['kids'],
    [['eggs', 8], ['feta', 0.15], ['pepper', 0.15], ['tomato', 0.2], ['parsley', 1], ['oil', 0.03], ['bread', 4]],
    ['اخفق البيض وأضف الجبن المفتت.', 'قلّب الخضار في المقلاة ثم اسكب البيض.', 'اطبخ حتى يتماسك وقدّمه مع الخبز.'],
    ['Whisk eggs and fold in crumbled feta.', 'Sauté vegetables, then pour in the eggs.', 'Cook until set and serve with bread.']),

  r('chickpea-stew', 'levant', 'يخنة حمص', 'Chickpea stew', 30, 420, 16, 58, 14, 'veg', [],
    [['chickpeas', 3], ['tomato', 0.4], ['onion', 0.2], ['spinach', 0.25], ['garlic', 0.02], ['oil', 0.04], ['spices', 0.2], ['rice', 0.3]],
    ['حمّر البصل والثوم.', 'أضف الطماطم والحمص والبهارات واتركها 15 دقيقة.', 'أضف السبانخ في النهاية وقدّمها مع الأرز.'],
    ['Sauté onion and garlic.', 'Add tomato, chickpeas and spices; simmer 15 minutes.', 'Stir in spinach at the end; serve with rice.']),

  r('chicken-curry', 'international', 'دجاج بالكاري', 'Chicken curry', 40, 560, 36, 52, 20, 'chicken', [],
    [['chicken', 0.8], ['onion', 0.3], ['tomato', 0.3], ['potato', 0.3], ['yoghurt', 0.15], ['rice', 0.4], ['spices', 0.4], ['oil', 0.04]],
    ['حمّر البصل ثم الدجاج مع البهارات.', 'أضف الطماطم والبطاطس والزبادي وكمية من الماء.', 'اتركه 25 دقيقة وقدّمه مع الأرز.'],
    ['Brown onion, then chicken, with spices.', 'Add tomato, potato, yoghurt and water.', 'Simmer 25 minutes and serve with rice.']),

  r('spinach-egg', 'levant', 'سبانخ بالبيض', 'Spinach with eggs', 20, 300, 18, 14, 20, 'egg', [],
    [['spinach', 0.5], ['eggs', 6], ['onion', 0.15], ['garlic', 0.02], ['butter', 0.03], ['bread', 4]],
    ['قلّب البصل والثوم في الزبدة.', 'أضف السبانخ حتى تذبل.', 'اكسر البيض فوقها واطبخ حتى ينضج.'],
    ['Sauté onion and garlic in butter.', 'Add spinach until wilted.', 'Crack eggs over the top and cook through.']),

  r('chicken-zucchini', 'saudi', 'دجاج بالكوسا', 'Chicken with zucchini', 35, 430, 34, 30, 18, 'chicken', [],
    [['chicken', 0.8], ['zucchini', 0.6], ['tomato', 0.3], ['onion', 0.2], ['rice', 0.3], ['oil', 0.04], ['spices', 0.2]],
    ['حمّر الدجاج والبصل.', 'أضف الكوسا والطماطم والبهارات.', 'اتركه 20 دقيقة وقدّمه مع الأرز.'],
    ['Brown chicken and onion.', 'Add zucchini, tomato and spices.', 'Simmer 20 minutes and serve with rice.']),

  // Saudi
  r('jareesh', 'saudi', 'جريش بالدجاج', 'Chicken jareesh', 70, 520, 32, 62, 14, 'chicken', ['comfort'],
    [['jareesh', 0.4], ['chicken', 0.6], ['onion', 0.2], ['yoghurt', 0.3], ['butter', 0.03], ['spices', 0.2]],
    ['انقع الجريش ساعة ثم اطبخه مع الدجاج والبهارات وماء على نار هادئة.', 'قلّب حتى يتماسك ويصبح كريميًا، ثم أضف الزبادي.', 'حمّر البصل في الزبدة وضعه على الوجه.'],
    ['Soak the jareesh for an hour, then simmer with chicken, spices and water.', 'Stir until thick and creamy, then add the yoghurt.', 'Fry the onion in butter and spoon it over the top.']),

  r('saleeg', 'saudi', 'سليق', 'Saleeg', 60, 610, 36, 66, 20, 'chicken', ['comfort', 'kids'],
    [['chicken', 1], ['rice', 0.5], ['milk', 1], ['butter', 0.04], ['onion', 0.15], ['spices', 0.2]],
    ['اسلق الدجاج مع البصل والبهارات واحتفظ بالمرق.', 'اطبخ الأرز في المرق ثم أضف الحليب وقلّب حتى يصبح كريميًا.', 'حمّر الدجاج في الفرن وقدّمه فوق الأرز مع الزبدة.'],
    ['Boil the chicken with onion and spices; keep the broth.', 'Cook the rice in the broth, then add milk and stir until creamy.', 'Brown the chicken in the oven and serve on the rice with butter.']),

  r('mutabbaq', 'saudi', 'مطبق لحم', 'Mince mutabbaq', 40, 540, 26, 48, 26, 'beef', ['kids'],
    [['flour', 0.4], ['mince', 0.4], ['eggs', 4], ['onion', 0.2], ['parsley', 1], ['oil', 0.08], ['spices', 0.1]],
    ['اعجن الدقيق مع الماء والملح واتركه يرتاح.', 'اطبخ اللحم مع البصل والبهارات ثم اخلطه بالبيض والبقدونس.', 'افرد العجين رقيقًا واحشه واطوه، ثم اقله على الصاج أو المقلاة.'],
    ['Knead the flour with water and salt and let it rest.', 'Cook the mince with onion and spices, then mix in the eggs and parsley.', 'Stretch the dough thin, fill and fold it, then fry on a griddle.']),

  r('madghout', 'saudi', 'مضغوط دجاج', 'Chicken madghout', 45, 620, 38, 68, 18, 'chicken', [],
    [['chicken', 1], ['rice', 0.6], ['onion', 0.25], ['tomato', 0.3], ['pepper', 0.1], ['oil', 0.06], ['spices', 0.3]],
    ['حمّر البصل والدجاج في قدر الضغط.', 'أضف الطماطم والفلفل والبهارات والماء واطبخه تحت الضغط ١٥ دقيقة.', 'أضف الأرز وأغلق القدر ١٠ دقائق أخرى.'],
    ['Brown onion and chicken in a pressure cooker.', 'Add tomato, pepper, spices and water; cook under pressure for 15 minutes.', 'Add the rice and cook under pressure for 10 more minutes.']),

  r('marqooq', 'saudi', 'مرقوق دجاج', 'Chicken marqooq', 75, 520, 30, 60, 14, 'chicken', ['comfort'],
    [['chicken', 0.8], ['flour', 0.4], ['zucchini', 0.4], ['potato', 0.4], ['carrot', 0.25], ['tomato', 0.3], ['onion', 0.2], ['paste', 1], ['spices', 0.2]],
    ['اطبخ الدجاج مع البصل والطماطم والمعجون والبهارات في ماء وافر.', 'أضف الخضار المقطعة واتركها حتى تنضج.', 'افرد العجين رقيقًا وقطّعه وأضفه إلى المرق ١٥ دقيقة.'],
    ['Simmer chicken with onion, tomato, paste and spices in plenty of water.', 'Add the chopped vegetables and cook until tender.', 'Roll the dough thin, cut it and cook it in the stew for 15 minutes.']),

  r('kebda', 'saudi', 'كبدة دجاج', 'Chicken liver kebda', 20, 360, 30, 24, 16, 'chicken', [],
    [['liver', 0.6], ['onion', 0.25], ['pepper', 0.15], ['tomato', 0.2], ['garlic', 0.02], ['oil', 0.04], ['lemon', 0.05], ['bread', 5], ['spices', 0.1]],
    ['قطّع الكبدة ونظّفها.', 'حمّر البصل والفلفل والثوم ثم أضف الكبدة على نار عالية.', 'أضف الطماطم والبهارات والليمون وقدّمها مع الخبز.'],
    ['Trim and cut the liver.', 'Fry onion, pepper and garlic, then add the liver over high heat.', 'Add tomato, spices and lemon; serve with bread.']),

  r('chicken-soup', 'saudi', 'شوربة دجاج بالشعيرية', 'Chicken vermicelli soup', 40, 360, 30, 34, 10, 'chicken', ['comfort', 'kids'],
    [['chicken', 0.6], ['vermicelli', 2], ['carrot', 0.25], ['potato', 0.3], ['onion', 0.15], ['lemon', 0.05], ['spices', 0.05]],
    ['اسلق الدجاج مع البصل والبهارات، ثم قطّعه.', 'أضف الجزر والبطاطس إلى المرق حتى تنضج.', 'أضف الشعيرية والدجاج ٥ دقائق وقدّمها مع الليمون.'],
    ['Boil the chicken with onion and spices, then shred it.', 'Cook carrot and potato in the broth until tender.', 'Add vermicelli and chicken for 5 minutes; serve with lemon.']),

  r('egg-potato', 'saudi', 'بيض بالبطاطس', 'Potato and egg skillet', 25, 380, 16, 36, 20, 'egg', ['kids'],
    [['potato', 0.6], ['eggs', 6], ['onion', 0.15], ['tomato', 0.2], ['oil', 0.06], ['bread', 5], ['spices', 0.05]],
    ['قطّع البطاطس مكعبات صغيرة وحمّرها في الزيت.', 'أضف البصل والطماطم والبهارات.', 'اكسر البيض فوقها وقلّب حتى ينضج، وقدّمها مع الخبز.'],
    ['Dice the potatoes and fry them in oil.', 'Add onion, tomato and spices.', 'Crack in the eggs and stir until set; serve with bread.']),

  // Gulf
  r('chicken-machboos', 'gulf', 'مجبوس دجاج', 'Chicken machboos', 60, 620, 38, 68, 18, 'chicken', ['comfort'],
    [['chicken', 1], ['rice', 0.6], ['onion', 0.3], ['tomato', 0.3], ['oil', 0.06], ['lemon', 0.05], ['spices', 0.3]],
    ['حمّر البصل ثم الدجاج مع البهارات.', 'أضف الطماطم والماء واتركه حتى ينضج الدجاج، ثم أخرجه.', 'اطبخ الأرز في المرق وحمّر الدجاج وقدّمه فوقه.'],
    ['Brown the onion, then the chicken with spices.', 'Add tomato and water; cook until the chicken is done, then lift it out.', 'Cook the rice in the broth, brown the chicken and serve it on top.']),

  r('shrimp-machboos', 'gulf', 'مجبوس روبيان', 'Shrimp machboos', 50, 520, 30, 70, 12, 'shrimp', [],
    [['shrimp', 0.6], ['rice', 0.5], ['onion', 0.25], ['tomato', 0.3], ['coriander', 1], ['oil', 0.05], ['spices', 0.3]],
    ['حمّر البصل مع البهارات ثم أضف الطماطم.', 'أضف الماء والأرز واتركه على نار هادئة.', 'قلّب الروبيان سريعًا وضعه فوق الأرز مع الكزبرة.'],
    ['Fry the onion with spices, then add the tomato.', 'Add water and rice and cook on low heat.', 'Sear the shrimp quickly and lay it on the rice with coriander.']),

  r('salona', 'gulf', 'صالونة دجاج', 'Chicken salona', 50, 480, 34, 42, 16, 'chicken', ['comfort'],
    [['chicken', 0.8], ['potato', 0.4], ['zucchini', 0.3], ['carrot', 0.25], ['tomato', 0.4], ['onion', 0.2], ['paste', 1], ['rice', 0.4], ['spices', 0.2]],
    ['حمّر البصل والدجاج مع البهارات.', 'أضف الطماطم والمعجون والخضار والماء.', 'اتركها ٣٠ دقيقة وقدّمها مع الأرز الأبيض.'],
    ['Brown onion and chicken with spices.', 'Add tomato, paste, vegetables and water.', 'Simmer 30 minutes and serve with plain rice.']),

  r('thareed', 'gulf', 'ثريد لحم', 'Lamb thareed', 70, 560, 32, 50, 22, 'lamb', ['comfort'],
    [['lamb', 0.6], ['potato', 0.4], ['zucchini', 0.4], ['tomato', 0.3], ['onion', 0.2], ['paste', 1], ['bread', 5], ['spices', 0.2]],
    ['اطبخ اللحم مع البصل والبهارات حتى يطرى.', 'أضف الطماطم والمعجون والخضار حتى تنضج.', 'قطّع الخبز في طبق واسكب عليه المرق واللحم.'],
    ['Simmer the lamb with onion and spices until tender.', 'Add tomato, paste and vegetables and cook until soft.', 'Tear the bread into a dish and pour the stew over it.']),

  r('kebab-rice', 'gulf', 'كباب مشوي مع أرز', 'Grilled kebab with rice', 40, 580, 32, 50, 26, 'beef', ['kids'],
    [['mince', 0.6], ['onion', 0.2], ['parsley', 1], ['rice', 0.4], ['tomato', 0.3], ['oil', 0.02], ['spices', 0.1]],
    ['اخلط اللحم مع البصل المبشور والبقدونس والبهارات.', 'شكّله أصابع واشوه في الفرن أو على المقلاة.', 'قدّمه مع الأرز والطماطم المشوية.'],
    ['Mix the mince with grated onion, parsley and spices.', 'Shape into fingers and grill in the oven or a pan.', 'Serve with rice and grilled tomato.']),

  // Yemeni
  r('chicken-mandi', 'yemeni', 'مندي دجاج', 'Chicken mandi', 75, 650, 40, 70, 20, 'chicken', ['comfort'],
    [['chicken', 1], ['rice', 0.6], ['onion', 0.2], ['butter', 0.03], ['spices', 0.3]],
    ['تبّل الدجاج بالبهارات واتركه ساعة.', 'اطبخ الأرز مع البصل والبهارات والماء.', 'اشوِ الدجاج في الفرن فوق الأرز حتى يتحمّر.'],
    ['Season the chicken and rest for an hour.', 'Cook the rice with onion, spices and water.', 'Roast the chicken in the oven over the rice until browned.']),

  r('fahsa', 'yemeni', 'فحسة', 'Fahsa', 60, 520, 34, 30, 26, 'lamb', ['comfort'],
    [['lamb', 0.6], ['potato', 0.4], ['tomato', 0.3], ['onion', 0.2], ['garlic', 0.03], ['bread', 5], ['spices', 0.2]],
    ['اطبخ اللحم مع البصل والبهارات حتى يتفتت.', 'أضف الطماطم والثوم والبطاطس واتركها تتكثف.', 'قدّمها ساخنة في قدر فخاري مع الخبز.'],
    ['Cook the lamb with onion and spices until it falls apart.', 'Add tomato, garlic and potato and let it thicken.', 'Serve hot in a clay pot with bread.']),

  // Levant
  r('maqluba', 'levant', 'مقلوبة', 'Maqluba', 70, 620, 34, 72, 22, 'chicken', ['comfort'],
    [['chicken', 0.8], ['eggplant', 0.6], ['potato', 0.3], ['rice', 0.5], ['onion', 0.2], ['oil', 0.1], ['spices', 0.2]],
    ['اسلق الدجاج مع البصل والبهارات، وحمّر الباذنجان والبطاطس.', 'رتّب الدجاج والخضار في قدر ثم الأرز فوقها، وأضف المرق.', 'اطبخها على نار هادئة ثم اقلبها في طبق.'],
    ['Boil the chicken with onion and spices; fry the eggplant and potato.', 'Layer chicken and vegetables in a pot, rice on top, then add broth.', 'Cook on low heat, then turn it out onto a platter.']),

  r('hummus-fatteh', 'levant', 'فتة حمص', 'Hummus fatteh', 20, 480, 18, 52, 22, 'veg', [],
    [['chickpeas', 3], ['yoghurt', 0.5], ['tahini', 0.1], ['bread', 5], ['garlic', 0.02], ['butter', 0.03], ['lemon', 0.05]],
    ['حمّص الخبز المقطع في الفرن.', 'سخّن الحمص، واخلط الزبادي بالطحينة والثوم والليمون.', 'رتّب الخبز ثم الحمص ثم الصلصة، وأضف الزبدة الساخنة.'],
    ['Toast the torn bread in the oven.', 'Warm the chickpeas; mix yoghurt with tahini, garlic and lemon.', 'Layer bread, chickpeas and sauce, then pour over hot butter.']),

  r('musaqaa', 'levant', 'مسقعة باللحم', 'Eggplant and mince musaqa’a', 50, 480, 24, 30, 30, 'beef', [],
    [['eggplant', 0.8], ['mince', 0.4], ['tomato', 0.4], ['onion', 0.2], ['paste', 1], ['oil', 0.1], ['rice', 0.3], ['spices', 0.1]],
    ['قطّع الباذنجان شرائح واشوه أو حمّره.', 'اطبخ اللحم مع البصل ثم أضف الطماطم والمعجون.', 'رتّب الطبقات في صينية واخبزها ٢٠ دقيقة، وقدّمها مع الأرز.'],
    ['Slice the eggplant and roast or fry it.', 'Cook the mince with onion, then add tomato and paste.', 'Layer in a tray, bake 20 minutes and serve with rice.']),

  r('kofta-tahini', 'levant', 'كفتة بالطحينة', 'Kofta with tahini', 45, 540, 30, 28, 34, 'beef', [],
    [['mince', 0.6], ['potato', 0.6], ['onion', 0.2], ['parsley', 1], ['tahini', 0.1], ['lemon', 0.05], ['spices', 0.1]],
    ['اخلط اللحم مع البصل والبقدونس والبهارات وافرده في صينية.', 'رتّب شرائح البطاطس فوقه واخبزه ٢٠ دقيقة.', 'اسكب صلصة الطحينة والليمون واخبزه ١٠ دقائق أخرى.'],
    ['Mix mince with onion, parsley and spices and press into a tray.', 'Top with sliced potato and bake 20 minutes.', 'Pour over tahini and lemon sauce and bake 10 more minutes.']),

  r('mujaddara', 'levant', 'مجدّرة', 'Mujaddara', 45, 470, 18, 74, 12, 'veg', [],
    [['lentils', 0.3], ['rice', 0.3], ['onion', 0.5], ['oil', 0.08], ['yoghurt', 0.4], ['spices', 0.05]],
    ['اسلق العدس حتى ينضج نصف نضج.', 'أضف الأرز والبهارات والماء واتركه حتى ينضج.', 'حمّر البصل حتى يصبح ذهبيًا وضعه فوقها، وقدّمها مع الزبادي.'],
    ['Boil the lentils until half cooked.', 'Add rice, spices and water and cook until done.', 'Fry the onion until golden, spoon it on top and serve with yoghurt.']),

  r('falafel', 'levant', 'لفائف فلافل', 'Falafel wraps', 35, 520, 16, 62, 22, 'veg', ['kids'],
    [['chickpeas', 3], ['onion', 0.15], ['garlic', 0.02], ['parsley', 1], ['coriander', 1], ['flour', 0.05], ['oil', 0.2], ['wraps', 8], ['tomato', 0.2], ['lettuce', 1], ['tahini', 0.06]],
    ['اطحن الحمص المصفّى مع البصل والثوم والأعشاب والدقيق.', 'شكّل أقراصًا صغيرة واقلها حتى تتحمّر.', 'لفها في الخبز مع الخس والطماطم وصلصة الطحينة.'],
    ['Blend the drained chickpeas with onion, garlic, herbs and flour.', 'Shape small patties and fry until golden.', 'Wrap with lettuce, tomato and tahini sauce.']),

  r('shish-tawook', 'levant', 'شيش طاووق', 'Shish tawook', 35, 460, 42, 30, 18, 'chicken', ['kids'],
    [['chicken', 0.8], ['yoghurt', 0.2], ['garlic', 0.03], ['lemon', 0.1], ['oil', 0.04], ['bread', 5], ['tomato', 0.2], ['onion', 0.1], ['spices', 0.1]],
    ['تبّل مكعبات الدجاج بالزبادي والثوم والليمون والبهارات.', 'اشوها في الفرن أو على المقلاة حتى تتحمّر.', 'قدّمها مع الخبز والطماطم والبصل.'],
    ['Marinate chicken cubes in yoghurt, garlic, lemon and spices.', 'Grill in the oven or a pan until browned.', 'Serve with bread, tomato and onion.']),

  r('veg-soup', 'levant', 'شوربة خضار بالشعيرية', 'Vegetable vermicelli soup', 30, 300, 9, 50, 7, 'veg', ['kids'],
    [['vermicelli', 1], ['carrot', 0.25], ['potato', 0.3], ['zucchini', 0.3], ['onion', 0.15], ['paste', 1], ['oil', 0.03]],
    ['حمّر البصل في الزيت ثم أضف المعجون.', 'أضف الخضار المقطعة والماء واتركها ١٥ دقيقة.', 'أضف الشعيرية واتركها ٥ دقائق.'],
    ['Fry the onion in oil, then add the paste.', 'Add the chopped vegetables and water; simmer 15 minutes.', 'Add the vermicelli and cook 5 minutes.']),

  r('bulgur-tomato', 'levant', 'برغل بالطماطم', 'Bulgur with tomato', 30, 380, 11, 66, 9, 'veg', [],
    [['bulgur', 0.35], ['tomato', 0.5], ['onion', 0.2], ['pepper', 0.1], ['paste', 1], ['oil', 0.05], ['yoghurt', 0.4]],
    ['حمّر البصل والفلفل في الزيت.', 'أضف الطماطم والمعجون ثم البرغل والماء.', 'اتركه على نار هادئة حتى يتشرب الماء، وقدّمه مع الزبادي.'],
    ['Fry onion and pepper in oil.', 'Add tomato and paste, then bulgur and water.', 'Cook on low heat until absorbed; serve with yoghurt.']),

  r('cauliflower', 'levant', 'زهرة مقلية بالطحينة', 'Fried cauliflower with tahini', 30, 380, 9, 32, 24, 'veg', [],
    [['cauliflower', 1], ['tahini', 0.08], ['lemon', 0.05], ['garlic', 0.02], ['oil', 0.12], ['bread', 5]],
    ['قطّع الزهرة واسلقها دقيقتين.', 'حمّرها في الزيت أو الفرن حتى تصبح ذهبية.', 'قدّمها مع صلصة الطحينة والليمون والثوم والخبز.'],
    ['Cut the cauliflower into florets and blanch for 2 minutes.', 'Fry or roast until golden.', 'Serve with tahini, lemon and garlic sauce and bread.']),

  r('labneh-plate', 'levant', 'لبنة وبيض وخضار', 'Labneh, eggs and salad', 15, 420, 22, 32, 24, 'egg', [],
    [['labneh', 0.4], ['eggs', 6], ['cucumber', 0.3], ['tomato', 0.3], ['oil', 0.03], ['bread', 5]],
    ['اسلق البيض أو اقله.', 'قطّع الخيار والطماطم.', 'قدّمها مع اللبنة وزيت قليل والخبز.'],
    ['Boil or fry the eggs.', 'Slice the cucumber and tomato.', 'Serve with labneh, a little oil and bread.']),

  // Egyptian
  r('macarona-bechamel', 'egyptian', 'مكرونة بشاميل', 'Macarona béchamel', 60, 640, 30, 62, 30, 'beef', ['kids', 'comfort'],
    [['pasta', 0.5], ['mince', 0.4], ['milk', 0.8], ['flour', 0.06], ['butter', 0.06], ['onion', 0.15], ['spices', 0.05]],
    ['اسلق المكرونة، واطبخ اللحم مع البصل والبهارات.', 'اصنع البشاميل من الزبدة والدقيق والحليب.', 'رتّب الطبقات في صينية واخبزها حتى يتحمّر الوجه.'],
    ['Boil the pasta; cook the mince with onion and spices.', 'Make a white sauce from butter, flour and milk.', 'Layer in a tray and bake until golden on top.']),

  r('chicken-tray', 'egyptian', 'صينية دجاج بالبطاطس', 'Chicken and potato tray', 60, 540, 36, 40, 24, 'chicken', ['kids'],
    [['chicken', 1], ['potato', 0.8], ['tomato', 0.3], ['onion', 0.2], ['paste', 1], ['oil', 0.06], ['spices', 0.15]],
    ['تبّل الدجاج بالبهارات والمعجون.', 'رتّبه في صينية مع البطاطس والبصل والطماطم.', 'اخبزها ساعة حتى ينضج الدجاج ويتحمّر.'],
    ['Season the chicken with spices and paste.', 'Lay it in a tray with potato, onion and tomato.', 'Bake for an hour until cooked and browned.']),

  r('bean-stew', 'egyptian', 'فاصوليا بيضاء مع أرز بالشعيرية', 'White bean stew with vermicelli rice', 45, 520, 18, 86, 10, 'veg', [],
    [['beans', 3], ['rice', 0.4], ['vermicelli', 1], ['tomato', 0.3], ['onion', 0.15], ['paste', 1], ['oil', 0.06]],
    ['حمّر البصل ثم أضف الطماطم والمعجون والفاصوليا وماء.', 'حمّر الشعيرية في الزيت ثم أضف الأرز والماء.', 'قدّم الفاصوليا مع الأرز.'],
    ['Fry the onion, then add tomato, paste, beans and water.', 'Toast the vermicelli in oil, then add rice and water.', 'Serve the beans with the rice.']),

  r('daoud-basha', 'egyptian', 'كفتة داود باشا', 'Daoud Basha meatballs', 45, 560, 28, 56, 24, 'beef', ['kids'],
    [['mince', 0.5], ['onion', 0.25], ['tomato', 0.5], ['paste', 1], ['rice', 0.4], ['oil', 0.04], ['spices', 0.1]],
    ['اخلط اللحم مع نصف البصل المبشور والبهارات، وشكّله كرات صغيرة.', 'حمّر الكرات ثم أضف بقية البصل والطماطم والمعجون.', 'اتركها ٢٠ دقيقة في الصلصة وقدّمها مع الأرز.'],
    ['Mix the mince with half the grated onion and spices; roll small balls.', 'Brown the balls, then add the rest of the onion, tomato and paste.', 'Simmer 20 minutes in the sauce and serve with rice.']),

  // Maghreb
  r('couscous', 'maghreb', 'كسكس بالدجاج والخضار', 'Chicken couscous', 60, 580, 36, 70, 14, 'chicken', [],
    [['couscous', 0.4], ['chicken', 0.8], ['carrot', 0.25], ['zucchini', 0.4], ['chickpeas', 1], ['onion', 0.2], ['paste', 1], ['spices', 0.2]],
    ['اطبخ الدجاج مع البصل والمعجون والبهارات وماء.', 'أضف الجزر والكوسا والحمص حتى تنضج.', 'جهّز الكسكس بالماء الساخن وقدّمه مع المرق.'],
    ['Simmer the chicken with onion, paste, spices and water.', 'Add carrot, zucchini and chickpeas and cook until tender.', 'Steep the couscous in hot water and serve with the stew.']),

  r('harira', 'maghreb', 'حريرة', 'Harira', 50, 380, 18, 54, 9, 'veg', ['comfort'],
    [['lentils', 0.15], ['chickpeas', 1], ['tomato', 0.4], ['onion', 0.2], ['parsley', 1], ['coriander', 1], ['flour', 0.03], ['rice', 0.05], ['lemon', 0.05], ['spices', 0.05]],
    ['حمّر البصل ثم أضف الطماطم والأعشاب والبهارات.', 'أضف العدس والحمص والأرز والماء واتركها ٣٥ دقيقة.', 'كثّفها بالدقيق المذاب في الماء وقدّمها مع الليمون.'],
    ['Fry the onion, then add tomato, herbs and spices.', 'Add lentils, chickpeas, rice and water; simmer 35 minutes.', 'Thicken with flour mixed in water and serve with lemon.']),

  r('fish-tagine', 'maghreb', 'طاجين سمك', 'Fish tagine', 45, 400, 34, 30, 16, 'fish', [],
    [['fish', 0.8], ['potato', 0.5], ['tomato', 0.4], ['pepper', 0.15], ['garlic', 0.03], ['lemon', 0.05], ['coriander', 1], ['oil', 0.06], ['spices', 0.1]],
    ['تبّل السمك بالثوم والكزبرة والليمون والبهارات.', 'رتّب البطاطس ثم السمك ثم الطماطم والفلفل في قدر.', 'أضف قليلًا من الماء واتركه ٣٠ دقيقة على نار هادئة.'],
    ['Season the fish with garlic, coriander, lemon and spices.', 'Layer potato, fish, then tomato and pepper in a pot.', 'Add a little water and cook on low heat for 30 minutes.']),

  // International
  r('dal', 'international', 'دال عدس مع أرز', 'Lentil dal with rice', 35, 480, 20, 80, 8, 'veg', [],
    [['lentils', 0.3], ['rice', 0.35], ['onion', 0.2], ['tomato', 0.3], ['garlic', 0.03], ['oil', 0.05], ['spices', 0.1]],
    ['حمّر البصل والثوم مع البهارات.', 'أضف الطماطم والعدس والماء واتركه ٢٥ دقيقة.', 'قدّمه مع الأرز الأبيض.'],
    ['Fry onion and garlic with spices.', 'Add tomato, lentils and water; simmer 25 minutes.', 'Serve with plain rice.']),

  r('biryani', 'international', 'برياني دجاج', 'Chicken biryani', 60, 650, 38, 74, 20, 'chicken', ['comfort'],
    [['chicken', 1], ['rice', 0.6], ['yoghurt', 0.3], ['onion', 0.4], ['tomato', 0.2], ['coriander', 1], ['oil', 0.08], ['spices', 0.3]],
    ['تبّل الدجاج بالزبادي والبهارات.', 'حمّر البصل ثم أضف الدجاج والطماطم واطبخه.', 'اسلق الأرز نصف سلق، ورتّبه فوق الدجاج واتركه على نار هادئة.'],
    ['Marinate the chicken in yoghurt and spices.', 'Fry the onion, then cook the chicken with tomato.', 'Par-boil the rice, layer it over the chicken and steam on low heat.']),

  r('fried-rice', 'international', 'أرز مقلي بالبيض والخضار', 'Egg fried rice', 25, 440, 15, 66, 13, 'egg', ['kids'],
    [['rice', 0.4], ['eggs', 6], ['frozenveg', 0.4], ['onion', 0.1], ['garlic', 0.02], ['oil', 0.06]],
    ['اطبخ الأرز مسبقًا واتركه يبرد.', 'اقلِ البصل والثوم والخضار، ثم اخفق البيض فيها.', 'أضف الأرز وقلّب على نار عالية.'],
    ['Cook the rice ahead and let it cool.', 'Stir-fry onion, garlic and vegetables, then scramble in the eggs.', 'Add the rice and toss over high heat.']),

  r('tuna-pasta', 'international', 'مكرونة بالتونة', 'Tuna pasta', 20, 520, 30, 68, 12, 'fish', ['kids'],
    [['pasta', 0.5], ['tuna', 2], ['tomato', 0.4], ['onion', 0.15], ['garlic', 0.02], ['paste', 1], ['oil', 0.04]],
    ['اسلق المكرونة.', 'حمّر البصل والثوم ثم أضف الطماطم والمعجون.', 'أضف التونة ثم المكرونة وقلّبها.'],
    ['Boil the pasta.', 'Fry onion and garlic, then add tomato and paste.', 'Stir in the tuna, then the pasta.']),

  r('pizza', 'international', 'بيتزا منزلية', 'Homemade pizza', 50, 560, 24, 66, 22, 'veg', ['kids'],
    [['flour', 0.5], ['cheese', 0.4], ['paste', 2], ['tomato', 0.2], ['pepper', 0.15], ['onion', 0.1], ['oil', 0.04]],
    ['اعجن الدقيق مع الماء والخميرة والزيت واتركه يتخمّر.', 'افرده وادهنه بالمعجون وأضف الخضار والجبن.', 'اخبزه في فرن ساخن ١٥ دقيقة.'],
    ['Knead flour with water, yeast and oil and let it rise.', 'Roll it out, spread the paste and add vegetables and cheese.', 'Bake in a hot oven for 15 minutes.']),

  r('tuna-salad', 'international', 'سلطة تونة مع خبز', 'Tuna salad with bread', 15, 400, 28, 36, 16, 'fish', [],
    [['tuna', 2], ['cucumber', 0.3], ['tomato', 0.3], ['lettuce', 1], ['onion', 0.1], ['lemon', 0.05], ['oil', 0.03], ['bread', 5]],
    ['قطّع الخضار.', 'أضف التونة المصفّاة والليمون والزيت.', 'قدّمها مع الخبز.'],
    ['Chop the vegetables.', 'Add the drained tuna, lemon and oil.', 'Serve with bread.']),

  r('feta-pasta', 'international', 'مكرونة بالطماطم والفيتا', 'Tomato pasta with feta', 25, 520, 18, 78, 14, 'veg', ['kids'],
    [['pasta', 0.5], ['tomato', 0.5], ['garlic', 0.02], ['paste', 1], ['oil', 0.04], ['feta', 0.2]],
    ['اسلق المكرونة.', 'اطبخ الطماطم مع الثوم والمعجون حتى تتكثف.', 'اخلطها مع المكرونة وفتّت الفيتا فوقها.'],
    ['Boil the pasta.', 'Cook tomato with garlic and paste until thick.', 'Toss with the pasta and crumble feta on top.']),

  r('shrimp-curry', 'international', 'روبيان بالكاري', 'Shrimp curry with rice', 30, 470, 28, 58, 13, 'shrimp', [],
    [['shrimp', 0.6], ['onion', 0.2], ['tomato', 0.3], ['garlic', 0.03], ['yoghurt', 0.15], ['oil', 0.05], ['rice', 0.4], ['spices', 0.15]],
    ['حمّر البصل والثوم مع البهارات.', 'أضف الطماطم ثم الزبادي واتركها تتكثف.', 'أضف الروبيان ٥ دقائق وقدّمه مع الأرز.'],
    ['Fry onion and garlic with spices.', 'Add tomato, then yoghurt, and let it thicken.', 'Add the shrimp for 5 minutes and serve with rice.']),

  // Appliance dinners
  r('airfryer-chicken', 'international', 'دجاج مقرمش بالقلاية الهوائية', 'Air fryer crispy chicken', 30, 520, 40, 30, 22, 'chicken', ['kids'],
    [['chicken', 0.8], ['yoghurt', 0.15], ['flour', 0.1], ['garlic', 0.02], ['lemon', 0.05], ['potato', 0.5], ['oil', 0.02], ['spices', 0.2]],
    ['تبّل الدجاج بالزبادي والثوم والليمون والبهارات.', 'غلّفه بالدقيق وضعه في القلاية على ١٨٠ درجة ٢٠ دقيقة.', 'قطّع البطاطس أصابع ورشّها بقليل من الزيت واقلِها في القلاية ١٥ دقيقة.'],
    ['Marinate the chicken in yoghurt, garlic, lemon and spices.', 'Coat in flour and air fry at 180 degrees for 20 minutes.', 'Cut potatoes into fingers, toss in a little oil and air fry for 15 minutes.']),

  r('airfryer-fish', 'gulf', 'سمك بالقلاية الهوائية مع خضار', 'Air fryer fish with vegetables', 25, 380, 34, 24, 14, 'fish', [],
    [['fish', 0.8], ['zucchini', 0.4], ['pepper', 0.15], ['lemon', 0.1], ['garlic', 0.02], ['oil', 0.02], ['spices', 0.1]],
    ['تبّل السمك بالثوم والليمون والبهارات.', 'قطّع الكوسا والفلفل وقلّبها بقليل من الزيت.', 'ضع الجميع في القلاية على ١٨٠ درجة ١٢ دقيقة.'],
    ['Season the fish with garlic, lemon and spices.', 'Slice the zucchini and pepper and toss with a little oil.', 'Air fry everything at 180 degrees for 12 minutes.']),

  r('ricecooker-chicken', 'international', 'أرز بالدجاج في طباخ الأرز', 'Rice cooker chicken and rice', 40, 540, 34, 62, 14, 'chicken', ['kids'],
    [['chicken', 0.8], ['rice', 0.5], ['carrot', 0.2], ['frozenveg', 0.2], ['onion', 0.15], ['garlic', 0.02], ['spices', 0.2]],
    ['قطّع الدجاج صغيرًا وتبّله بالبهارات والثوم.', 'ضع الأرز المغسول والبصل والجزر والخضار في الطباخ وأضف الماء.', 'ضع الدجاج فوقها وشغّل الطباخ حتى ينتهي، ثم قلّب.'],
    ['Cut the chicken small and season it with spices and garlic.', 'Put washed rice, onion, carrot and vegetables in the cooker and add water.', 'Lay the chicken on top, cook until the cooker switches off, then fluff.']),
];

export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(RECIPES.map((x) => [x.id, x]));
