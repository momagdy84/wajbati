import type { Recipe, ProteinGroup, Tag, Ingredient } from '../types';

type Row = [string, number];

function r(
  id: string,
  ar: string,
  en: string,
  minutes: number,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  group: ProteinGroup,
  tags: Tag[],
  ing: Row[],
  stepsAr: string[],
  stepsEn: string[],
): Recipe {
  const ingredients: Ingredient[] = ing.map(([item, qty]) => ({ item, qty }));
  return {
    id, name: { ar, en }, minutes, kcal, protein, carbs, fat, group, tags, ingredients,
    steps: { ar: stepsAr, en: stepsEn },
  };
}

export const RECIPES: Recipe[] = [
  r('kabsa', 'كبسة دجاج', 'Chicken kabsa', 60, 640, 38, 70, 20, 'chicken', ['comfort'],
    [['chicken', 1], ['rice', 0.6], ['onion', 0.3], ['tomato', 0.3], ['paste', 1], ['carrot', 0.25], ['oil', 0.08], ['spices', 0.3]],
    ['قطّع الدجاج وحمّره مع البصل في الزيت.', 'أضف الطماطم والمعجون والبهارات وكمية من الماء واتركها تغلي.', 'أضف الأرز المنقوع واتركه على نار هادئة حتى ينضج.'],
    ['Brown the chicken pieces with the onion in oil.', 'Add tomato, paste, spices and water, then bring to a boil.', 'Add soaked rice and cook on low heat until done.']),

  r('mandi', 'مندي لحم', 'Lamb mandi', 90, 720, 36, 72, 30, 'lamb', ['comfort'],
    [['lamb', 1], ['rice', 0.6], ['onion', 0.3], ['oil', 0.05], ['spices', 0.3]],
    ['تبّل اللحم بالبهارات واتركه نصف ساعة.', 'اطبخ اللحم في ماء مع البصل حتى ينضج.', 'اطبخ الأرز بمرق اللحم وقدّمه مع اللحم.'],
    ['Season the lamb and rest for 30 minutes.', 'Simmer lamb with onion until tender.', 'Cook the rice in the broth and serve with the lamb.']),

  r('shakshuka', 'شكشوكة', 'Shakshuka', 20, 320, 18, 16, 20, 'egg', ['quick', 'budget', 'veg'],
    [['eggs', 6], ['tomato', 0.6], ['onion', 0.2], ['pepper', 0.15], ['garlic', 0.03], ['oil', 0.04], ['bread', 4]],
    ['قلّب البصل والفلفل والثوم في الزيت.', 'أضف الطماطم المقطعة واتركها حتى تتكثف.', 'اكسر البيض فوق الصلصة واطبخ حتى يتماسك. قدّمها مع الخبز.'],
    ['Sauté onion, pepper and garlic in oil.', 'Add chopped tomato and cook until thick.', 'Crack eggs into the sauce and cook until set. Serve with bread.']),

  r('lentil-soup', 'شوربة عدس', 'Lentil soup', 35, 380, 20, 56, 8, 'veg', ['budget', 'veg'],
    [['lentils', 0.3], ['onion', 0.2], ['carrot', 0.2], ['potato', 0.2], ['lemon', 0.1], ['oil', 0.04], ['bread', 4], ['spices', 0.2]],
    ['حمّر البصل والجزر في الزيت.', 'أضف العدس والبطاطس والبهارات وماء واتركها 25 دقيقة.', 'اهرسها وقدّمها مع الليمون والخبز.'],
    ['Sauté onion and carrot in oil.', 'Add lentils, potato, spices and water; simmer 25 minutes.', 'Blend and serve with lemon and bread.']),

  r('chicken-rice', 'دجاج مشوي مع أرز', 'Roast chicken with rice', 50, 600, 40, 60, 18, 'chicken', ['highProtein'],
    [['chicken', 1], ['rice', 0.5], ['lemon', 0.15], ['garlic', 0.03], ['oil', 0.05], ['spices', 0.3], ['cucumber', 0.3]],
    ['تبّل الدجاج بالليمون والثوم والبهارات.', 'اشوه في الفرن على 200 درجة حتى ينضج.', 'قدّمه مع الأرز وسلطة الخيار.'],
    ['Marinate chicken with lemon, garlic and spices.', 'Roast at 200°C until cooked through.', 'Serve with rice and cucumber salad.']),

  r('okra', 'بامية باللحم', 'Okra stew with mince', 40, 420, 24, 28, 24, 'beef', ['comfort'],
    [['okra', 0.5], ['mince', 0.4], ['onion', 0.2], ['tomato', 0.3], ['paste', 1], ['rice', 0.4], ['oil', 0.04]],
    ['حمّر اللحم المفروم مع البصل.', 'أضف البامية والطماطم والمعجون وقليلاً من الماء.', 'اتركها 25 دقيقة وقدّمها مع الأرز.'],
    ['Brown the mince with onion.', 'Add okra, tomato, paste and a little water.', 'Simmer 25 minutes and serve with rice.']),

  r('foul', 'فول بالزيت والليمون', 'Foul with lemon and oil', 10, 330, 16, 44, 10, 'veg', ['quick', 'budget', 'veg'],
    [['foul', 3], ['lemon', 0.1], ['tomato', 0.2], ['parsley', 1], ['oil', 0.03], ['bread', 4]],
    ['سخّن الفول مع قليل من الماء.', 'اهرسه جزئياً وأضف الليمون والزيت.', 'زيّنه بالطماطم والبقدونس وقدّمه مع الخبز.'],
    ['Warm the foul with a splash of water.', 'Mash lightly; add lemon and oil.', 'Top with tomato and parsley; serve with bread.']),

  r('grilled-fish', 'سمك مشوي مع خضار', 'Grilled fish with vegetables', 30, 380, 34, 20, 16, 'fish', ['highProtein'],
    [['fish', 0.6], ['zucchini', 0.4], ['tomato', 0.3], ['lemon', 0.15], ['garlic', 0.02], ['oil', 0.04], ['rice', 0.3]],
    ['تبّل السمك بالليمون والثوم.', 'اشوه مع الكوسا والطماطم 15 دقيقة.', 'قدّمه مع الأرز.'],
    ['Season fish with lemon and garlic.', 'Grill with zucchini and tomato for 15 minutes.', 'Serve with rice.']),

  r('shrimp-rice', 'روبيان مع أرز', 'Shrimp with rice', 30, 450, 28, 56, 12, 'shrimp', ['quick'],
    [['shrimp', 0.5], ['rice', 0.4], ['onion', 0.2], ['tomato', 0.3], ['garlic', 0.02], ['oil', 0.04], ['spices', 0.2]],
    ['قلّب البصل والثوم في الزيت.', 'أضف الطماطم والبهارات ثم الروبيان لخمس دقائق.', 'قدّمه فوق الأرز المسلوق.'],
    ['Sauté onion and garlic in oil.', 'Add tomato, spices, then shrimp for five minutes.', 'Serve over cooked rice.']),

  r('koshari', 'كشري', 'Koshari', 45, 520, 17, 92, 9, 'veg', ['budget', 'veg'],
    [['rice', 0.3], ['pasta', 0.2], ['lentils', 0.2], ['chickpeas', 1], ['onion', 0.3], ['tomato', 0.4], ['paste', 1], ['oil', 0.05]],
    ['اسلق الأرز والمكرونة والعدس كلاً على حدة.', 'اصنع صلصة من الطماطم والمعجون والثوم.', 'ضع الطبقات وأضف الحمص والبصل المحمّر.'],
    ['Cook rice, pasta and lentils separately.', 'Make a sauce from tomato and paste.', 'Layer everything and top with chickpeas and fried onion.']),

  r('chicken-wrap', 'لفائف دجاج', 'Chicken wraps', 25, 480, 34, 44, 16, 'chicken', ['quick', 'highProtein'],
    [['chicken', 0.6], ['wraps', 4], ['yoghurt', 0.15], ['cucumber', 0.2], ['tomato', 0.2], ['garlic', 0.02], ['spices', 0.2]],
    ['تبّل الدجاج واطهه في المقلاة.', 'اخلط الزبادي مع الثوم للصلصة.', 'لف الدجاج والخضار والصلصة في الخبز.'],
    ['Season and pan-cook the chicken.', 'Mix yoghurt with garlic for the sauce.', 'Wrap chicken, vegetables and sauce in bread.']),

  r('eggplant', 'باذنجان بالصلصة', 'Eggplant in tomato sauce', 35, 340, 8, 36, 18, 'veg', ['veg', 'budget'],
    [['eggplant', 0.8], ['tomato', 0.4], ['onion', 0.2], ['garlic', 0.03], ['oil', 0.06], ['rice', 0.35]],
    ['قطّع الباذنجان وحمّره في الزيت.', 'أضف البصل والثوم والطماطم واتركها 15 دقيقة.', 'قدّمه مع الأرز.'],
    ['Slice and brown the eggplant in oil.', 'Add onion, garlic and tomato; simmer 15 minutes.', 'Serve with rice.']),

  r('machboos', 'مجبوس لحم', 'Lamb machboos', 80, 700, 34, 70, 28, 'lamb', ['comfort'],
    [['lamb', 1], ['rice', 0.6], ['onion', 0.3], ['tomato', 0.3], ['lemon', 0.1], ['spices', 0.3], ['oil', 0.05]],
    ['حمّر اللحم مع البصل والبهارات.', 'أضف الطماطم والماء واتركه حتى ينضج.', 'أضف الأرز والليمون واطبخ حتى يجف المرق.'],
    ['Brown the lamb with onion and spices.', 'Add tomato and water; cook until tender.', 'Add rice and lemon; cook until the broth is absorbed.']),

  r('pasta-mince', 'مكرونة بصلصة اللحم', 'Pasta with meat sauce', 30, 560, 28, 66, 18, 'beef', ['quick'],
    [['pasta', 0.5], ['mince', 0.4], ['onion', 0.2], ['tomato', 0.4], ['paste', 1], ['garlic', 0.02], ['oil', 0.03]],
    ['اسلق المكرونة.', 'حمّر اللحم مع البصل والثوم ثم أضف الطماطم والمعجون.', 'اخلط الصلصة مع المكرونة.'],
    ['Boil the pasta.', 'Brown mince with onion and garlic, then add tomato and paste.', 'Toss the sauce with the pasta.']),

  r('omelette', 'عجة بالجبن والخضار', 'Feta and veggie omelette', 15, 360, 22, 10, 26, 'egg', ['quick', 'veg', 'budget'],
    [['eggs', 8], ['feta', 0.15], ['pepper', 0.15], ['tomato', 0.2], ['parsley', 1], ['oil', 0.03], ['bread', 4]],
    ['اخفق البيض وأضف الجبن المفتت.', 'قلّب الخضار في المقلاة ثم اسكب البيض.', 'اطبخ حتى يتماسك وقدّمه مع الخبز.'],
    ['Whisk eggs and fold in crumbled feta.', 'Sauté vegetables, then pour in the eggs.', 'Cook until set and serve with bread.']),

  r('chickpea-stew', 'يخنة حمص', 'Chickpea stew', 30, 420, 16, 58, 14, 'veg', ['veg', 'budget'],
    [['chickpeas', 3], ['tomato', 0.4], ['onion', 0.2], ['spinach', 0.25], ['garlic', 0.02], ['oil', 0.04], ['spices', 0.2], ['rice', 0.3]],
    ['حمّر البصل والثوم.', 'أضف الطماطم والحمص والبهارات واتركها 15 دقيقة.', 'أضف السبانخ في النهاية وقدّمها مع الأرز.'],
    ['Sauté onion and garlic.', 'Add tomato, chickpeas and spices; simmer 15 minutes.', 'Stir in spinach at the end; serve with rice.']),

  r('chicken-curry', 'دجاج بالكاري', 'Chicken curry', 40, 560, 36, 52, 20, 'chicken', ['highProtein'],
    [['chicken', 0.8], ['onion', 0.3], ['tomato', 0.3], ['potato', 0.3], ['yoghurt', 0.15], ['rice', 0.4], ['spices', 0.4], ['oil', 0.04]],
    ['حمّر البصل ثم الدجاج مع البهارات.', 'أضف الطماطم والبطاطس والزبادي وكمية من الماء.', 'اتركه 25 دقيقة وقدّمه مع الأرز.'],
    ['Brown onion, then chicken, with spices.', 'Add tomato, potato, yoghurt and water.', 'Simmer 25 minutes and serve with rice.']),

  r('spinach-egg', 'سبانخ بالبيض', 'Spinach with eggs', 20, 300, 18, 14, 20, 'egg', ['quick', 'veg'],
    [['spinach', 0.5], ['eggs', 6], ['onion', 0.15], ['garlic', 0.02], ['butter', 0.03], ['bread', 4]],
    ['قلّب البصل والثوم في الزبدة.', 'أضف السبانخ حتى تذبل.', 'اكسر البيض فوقها واطبخ حتى ينضج.'],
    ['Sauté onion and garlic in butter.', 'Add spinach until wilted.', 'Crack eggs over the top and cook through.']),

  r('chicken-zucchini', 'دجاج بالكوسا', 'Chicken with zucchini', 35, 430, 34, 30, 18, 'chicken', ['highProtein'],
    [['chicken', 0.8], ['zucchini', 0.6], ['tomato', 0.3], ['onion', 0.2], ['rice', 0.3], ['oil', 0.04], ['spices', 0.2]],
    ['حمّر الدجاج والبصل.', 'أضف الكوسا والطماطم والبهارات.', 'اتركه 20 دقيقة وقدّمه مع الأرز.'],
    ['Brown chicken and onion.', 'Add zucchini, tomato and spices.', 'Simmer 20 minutes and serve with rice.']),
];

export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(RECIPES.map((x) => [x.id, x]));
