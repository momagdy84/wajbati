import type { Item, StoreId, PriceSource, Unit, Aisle, Bilingual } from '../types';

/**
 * Store price levels relative to Lulu, from the Argaam basket survey (Feb-Mar 2026):
 * Lulu SAR 471, Othaim 493, Tamimi 518, Panda 564. Used only to fill gaps where no real price exists.
 */
const FACTOR: Record<StoreId, number> = { lulu: 1, othaim: 1.047, tamimi: 1.1, panda: 1.198 };

const r2 = (n: number) => Math.round(n * 100) / 100;

function est(lulu: number, over: Partial<Record<StoreId, number>> = {}): Record<StoreId, number> {
  const out = {} as Record<StoreId, number>;
  (Object.keys(FACTOR) as StoreId[]).forEach((s) => {
    out[s] = over[s] ?? r2(lulu * FACTOR[s]);
  });
  return out;
}

function make(
  id: string,
  ar: string,
  en: string,
  aisle: Aisle,
  unit: Unit,
  pack: number,
  prices: Record<StoreId, number>,
  source: PriceSource,
  prorata = false,
): Item {
  const name: Bilingual = { ar, en };
  return { id, name, aisle, unit, pack, prices, source, prorata };
}

export const ITEMS: Item[] = [
  // Produce. Panda and Tamimi figures from the 28 Oct 2026 browser sample; others estimated.
  make('tomato', 'طماطم', 'Tomatoes', 'produce', 'kg', 1, est(7.0, { panda: 7.99, tamimi: 9.5 }), 'mixed'),
  make('cucumber', 'خيار', 'Cucumber', 'produce', 'kg', 1, est(5.5, { panda: 5.98, tamimi: 12.95 }), 'mixed'),
  make('onion', 'بصل', 'Onions', 'produce', 'kg', 1, est(5.5, { panda: 6.99 }), 'mixed'),
  make('potato', 'بطاطس', 'Potatoes', 'produce', 'kg', 1, est(4.5), 'estimate'),
  make('eggplant', 'باذنجان', 'Eggplant', 'produce', 'kg', 1, est(7.0, { panda: 7.99 }), 'mixed'),
  make('garlic', 'ثوم', 'Garlic', 'produce', 'kg', 0.5, est(5.0, { panda: 5.99, tamimi: 18.98 }), 'mixed'),
  make('pepper', 'فلفل أخضر', 'Green pepper', 'produce', 'kg', 0.5, est(5.5, { panda: 5.99, tamimi: 8.48 }), 'mixed'),
  make('carrot', 'جزر', 'Carrots', 'produce', 'kg', 0.5, est(3.5, { panda: 6.99 }), 'mixed'),
  make('zucchini', 'كوسا', 'Zucchini', 'produce', 'kg', 1, est(6.5), 'estimate'),
  make('spinach', 'سبانخ', 'Spinach', 'produce', 'kg', 0.25, est(4.0), 'estimate'),
  make('okra', 'بامية', 'Okra', 'produce', 'kg', 0.5, est(6.0), 'estimate'),
  make('lemon', 'ليمون', 'Lemons', 'produce', 'kg', 0.5, est(4.5), 'estimate'),
  make('parsley', 'بقدونس', 'Parsley', 'produce', 'pc', 1, est(1.5), 'estimate'),

  // Meat and fish. Chicken and lamb from the Argaam Feb-Mar 2026 basket (lamb halved to a 0.5 kg pack).
  make(
    'chicken', 'دجاج طازج', 'Fresh chicken', 'meat', 'kg', 1,
    { lulu: 21.25, othaim: 20.5, tamimi: 21.75, panda: 22.99 }, 'market',
  ),
  make(
    'lamb', 'لحم ضأن', 'Lamb', 'meat', 'kg', 0.5,
    { lulu: 39.95, othaim: 32.0, tamimi: 49.98, panda: 55.0 }, 'market',
  ),
  make('mince', 'لحم بقري مفروم', 'Minced beef', 'meat', 'kg', 0.5, est(20.0), 'estimate'),
  make('fish', 'فيليه سمك أبيض', 'White fish fillet', 'meat', 'kg', 0.5, est(30.0), 'estimate'),
  make('shrimp', 'روبيان', 'Shrimp', 'meat', 'kg', 0.5, est(12.5, { tamimi: 13.25 }), 'mixed'),

  // Dairy and eggs. Eggs: 30-egg tray, priced per egg. Milk, yoghurt, feta, labneh, butter partly from the sample.
  make(
    'eggs', 'بيض', 'Eggs', 'dairy', 'pc', 30,
    { lulu: 23.65, othaim: 22.5, tamimi: 22.5, panda: 23.5 }, 'market', true,
  ),
  make('milk', 'حليب طازج', 'Fresh milk', 'dairy', 'L', 2, est(12.5, { othaim: 11, tamimi: 11, panda: 11 }), 'mixed'),
  make('yoghurt', 'زبادي', 'Yoghurt', 'dairy', 'kg', 1, est(8.5), 'mixed'),
  make('feta', 'جبنة فيتا', 'Feta cheese', 'dairy', 'kg', 0.4, est(10.5, { panda: 10.99 }), 'mixed'),
  make('butter', 'زبدة', 'Butter', 'dairy', 'kg', 0.2, est(15.95), 'mixed'),

  // Bakery
  make('bread', 'خبز عربي', 'Flatbread', 'bakery', 'pc', 1, est(3.0), 'estimate'),
  make('wraps', 'خبز لفائف', 'Wrap bread', 'bakery', 'pc', 1, est(6.5), 'estimate'),

  // Pantry. Rice and oils per kg/L from the Argaam basket (10 kg rice bag, 1.5 L corn oil, 500 ml olive oil).
  make(
    'rice', 'أرز بسمتي', 'Basmati rice', 'pantry', 'kg', 1,
    { lulu: 9.65, othaim: 9.7, tamimi: 9.75, panda: 10.0 }, 'market', true,
  ),
  make(
    'oil', 'زيت ذرة', 'Corn oil', 'pantry', 'L', 1,
    { lulu: 19.0, othaim: 20.0, tamimi: 19.3, panda: 19.33 }, 'market', true,
  ),
  make(
    'paste', 'معجون طماطم', 'Tomato paste', 'pantry', 'pc', 1,
    { lulu: 2.0, othaim: 2.25, tamimi: 1.95, panda: 2.25 }, 'market',
  ),
  make('lentils', 'عدس أحمر', 'Red lentils', 'pantry', 'kg', 1, est(9.0), 'estimate', true),
  make('chickpeas', 'حمص معلب', 'Canned chickpeas', 'pantry', 'pc', 1, est(3.5), 'estimate'),
  make('foul', 'فول معلب', 'Canned foul', 'pantry', 'pc', 1, est(3.0), 'estimate'),
  make('pasta', 'مكرونة', 'Pasta', 'pantry', 'kg', 0.5, est(3.5), 'estimate'),
  make('spices', 'بهارات', 'Spice mix', 'pantry', 'pc', 1, est(6.0), 'estimate', true),
];

export const ITEM_MAP: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const STORES: { id: StoreId; name: Bilingual }[] = [
  { id: 'lulu', name: { ar: 'لولو', en: 'Lulu' } },
  { id: 'othaim', name: { ar: 'العثيم', en: 'Othaim' } },
  { id: 'tamimi', name: { ar: 'التميمي', en: 'Tamimi' } },
  { id: 'panda', name: { ar: 'بنده', en: 'Panda' } },
];

export const AISLES: { id: Aisle; name: Bilingual }[] = [
  { id: 'produce', name: { ar: 'خضار وفواكه', en: 'Produce' } },
  { id: 'meat', name: { ar: 'لحوم ودواجن وأسماك', en: 'Meat and fish' } },
  { id: 'dairy', name: { ar: 'ألبان وبيض', en: 'Dairy and eggs' } },
  { id: 'bakery', name: { ar: 'مخبوزات', en: 'Bakery' } },
  { id: 'pantry', name: { ar: 'مواد جافة ومعلبات', en: 'Pantry' } },
];
