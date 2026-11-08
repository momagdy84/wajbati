import type { Item, StoreId, Unit, Aisle, Bilingual, Price } from '../types';
import PRICES from './prices.json';

/** One recorded shelf price, as stored in prices.json. */
export interface PriceRecord {
  item: string;
  store: StoreId;
  pack: number;
  unit: Unit;
  price: number;
  promoPrice?: number;
  source: 'market';
  captured: string;
  area: string | null;
  product?: string;
}

export const STORE_IDS: StoreId[] = ['lulu', 'othaim', 'tamimi', 'panda'];
export const PRICES_UPDATED: string = PRICES.updated;
const FACTOR = PRICES.factors as unknown as Record<StoreId, number>;
const ESTIMATE = PRICES.estimates as Record<string, number>;
const RECORDS = PRICES.records as PriceRecord[];

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Price of one `pack` of an item at every store: a recorded price when there is one, else the estimate fallback. */
function pricesFor(id: string, unit: Unit, pack: number): Record<StoreId, Price> {
  const out = {} as Record<StoreId, Price>;
  for (const s of STORE_IDS) {
    const rec = RECORDS.find((r) => r.item === id && r.store === s);
    if (rec && rec.unit === unit) {
      out[s] = { sar: r2((rec.price * pack) / rec.pack), source: 'market', captured: rec.captured };
    } else {
      const base = ESTIMATE[id];
      if (base === undefined) throw new Error(`No price or estimate for ${id}`);
      out[s] = { sar: r2(base * FACTOR[s]), source: 'estimate' };
    }
  }
  return out;
}

function make(id: string, ar: string, en: string, aisle: Aisle, unit: Unit, pack: number, prorata = false): Item {
  const name: Bilingual = { ar, en };
  return { id, name, aisle, unit, pack, prices: pricesFor(id, unit, pack), prorata };
}

export const ITEMS: Item[] = [
  make('tomato', 'طماطم', 'Tomatoes', 'produce', 'kg', 1),
  make('cucumber', 'خيار', 'Cucumber', 'produce', 'kg', 1),
  make('onion', 'بصل', 'Onions', 'produce', 'kg', 1),
  make('potato', 'بطاطس', 'Potatoes', 'produce', 'kg', 1),
  make('eggplant', 'باذنجان', 'Eggplant', 'produce', 'kg', 1),
  make('garlic', 'ثوم', 'Garlic', 'produce', 'kg', 0.5),
  make('pepper', 'فلفل أخضر', 'Green pepper', 'produce', 'kg', 0.5),
  make('carrot', 'جزر', 'Carrots', 'produce', 'kg', 0.5),
  make('zucchini', 'كوسا', 'Zucchini', 'produce', 'kg', 1),
  make('spinach', 'سبانخ', 'Spinach', 'produce', 'kg', 0.25),
  make('okra', 'بامية', 'Okra', 'produce', 'kg', 0.5),
  make('lemon', 'ليمون', 'Lemons', 'produce', 'kg', 0.5),
  make('parsley', 'بقدونس', 'Parsley', 'produce', 'pc', 1),
  make('coriander', 'كزبرة', 'Coriander', 'produce', 'pc', 1),
  make('lettuce', 'خس', 'Lettuce', 'produce', 'pc', 1),
  make('cauliflower', 'زهرة', 'Cauliflower', 'produce', 'kg', 1),

  make('chicken', 'دجاج طازج', 'Fresh chicken', 'meat', 'kg', 1),
  make('lamb', 'لحم ضأن', 'Lamb', 'meat', 'kg', 0.5),
  make('mince', 'لحم بقري مفروم', 'Minced beef', 'meat', 'kg', 0.5),
  make('fish', 'فيليه سمك أبيض', 'White fish fillet', 'meat', 'kg', 0.5),
  make('shrimp', 'روبيان', 'Shrimp', 'meat', 'kg', 0.5),
  make('liver', 'كبدة دجاج', 'Chicken liver', 'meat', 'kg', 0.5),

  // Eggs: 30-egg tray, priced per egg.
  make('eggs', 'بيض', 'Eggs', 'dairy', 'pc', 30, true),
  make('milk', 'حليب طازج', 'Fresh milk', 'dairy', 'L', 2),
  make('yoghurt', 'زبادي', 'Yoghurt', 'dairy', 'kg', 1),
  make('feta', 'جبنة فيتا', 'Feta cheese', 'dairy', 'kg', 0.4),
  make('butter', 'زبدة', 'Butter', 'dairy', 'kg', 0.2),
  make('cheese', 'جبنة موزاريلا', 'Mozzarella', 'dairy', 'kg', 0.2),
  make('labneh', 'لبنة', 'Labneh', 'dairy', 'kg', 0.4),

  // Bread is counted in loaves (bag of 5) and wraps in pieces (pack of 6), bought in whole packs.
  make('bread', 'خبز عربي', 'Flatbread', 'bakery', 'pc', 5),
  make('wraps', 'خبز لفائف', 'Wrap bread', 'bakery', 'pc', 6),

  // Rice, oil and spices are bought in bulk and priced pro rata.
  make('rice', 'أرز بسمتي', 'Basmati rice', 'pantry', 'kg', 1, true),
  make('oil', 'زيت ذرة', 'Corn oil', 'pantry', 'L', 1, true),
  make('paste', 'معجون طماطم', 'Tomato paste', 'pantry', 'pc', 1),
  make('lentils', 'عدس أحمر', 'Red lentils', 'pantry', 'kg', 1, true),
  make('chickpeas', 'حمص معلب', 'Canned chickpeas', 'pantry', 'pc', 1),
  make('foul', 'فول معلب', 'Canned foul', 'pantry', 'pc', 1),
  make('pasta', 'مكرونة', 'Pasta', 'pantry', 'kg', 0.5),
  make('spices', 'بهارات', 'Spice mix', 'pantry', 'pc', 1, true),
  make('jareesh', 'جريش', 'Crushed wheat (jareesh)', 'pantry', 'kg', 1, true),
  make('bulgur', 'برغل', 'Bulgur', 'pantry', 'kg', 1, true),
  make('couscous', 'كسكس', 'Couscous', 'pantry', 'kg', 1, true),
  make('flour', 'دقيق', 'Flour', 'pantry', 'kg', 1, true),
  make('vermicelli', 'شعيرية', 'Vermicelli', 'pantry', 'pc', 1),
  make('beans', 'فاصوليا بيضاء معلبة', 'Canned white beans', 'pantry', 'pc', 1),
  make('tuna', 'تونة معلبة', 'Canned tuna', 'pantry', 'pc', 1),
  make('tahini', 'طحينة', 'Tahini', 'pantry', 'kg', 0.5, true),
  make('frozenveg', 'خضار مشكلة مجمدة', 'Frozen mixed vegetables', 'pantry', 'kg', 0.4),
];

export const ITEM_MAP: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Latest capture date among the recorded prices used for a store, or null if it has none. */
export function pricesAsOf(store: StoreId): string | null {
  const dates = ITEMS.map((i) => i.prices[store].captured).filter((d): d is string => !!d);
  return dates.length ? dates.sort().at(-1)! : null;
}

/** Prices older than this many days get a warning on the list screen. */
export const STALE_DAYS = 14;

/** Whole days since a capture date (YYYY-MM-DD, or YYYY-MM counted from the 1st). Never negative. */
export function priceAgeDays(captured: string, now: Date = new Date()): number {
  const d = new Date(captured.length === 7 ? captured + '-01' : captured);
  return Math.max(0, Math.floor((now.getTime() - d.getTime()) / 86400000));
}

/** Items the user may exclude from plans. */
export const EXCLUDABLE = ['chicken', 'lamb', 'mince', 'fish', 'shrimp', 'liver', 'tuna', 'eggs', 'milk', 'yoghurt', 'feta', 'eggplant', 'okra', 'spinach', 'zucchini'];

/** Staples a household may already have at home. */
export const PANTRY_STAPLES = ['rice', 'oil', 'spices', 'paste', 'lentils', 'pasta', 'flour', 'tahini', 'garlic', 'onion', 'butter'];

/** `url` is each retailer's public shop page. The app only opens it; it never sends user data to it. */
export const STORES: { id: StoreId; name: Bilingual; url: string }[] = [
  { id: 'lulu', name: { ar: 'لولو', en: 'Lulu' }, url: 'https://gcc.luluhypermarket.com/en-sa' },
  { id: 'othaim', name: { ar: 'العثيم', en: 'Othaim' }, url: 'https://www.othaimmarkets.com/' },
  { id: 'tamimi', name: { ar: 'التميمي', en: 'Tamimi' }, url: 'https://shop.tamimimarkets.com/' },
  { id: 'panda', name: { ar: 'بنده', en: 'Panda' }, url: 'https://panda.sa/en' },
];

export const AISLES: { id: Aisle; name: Bilingual }[] = [
  { id: 'produce', name: { ar: 'خضار وفواكه', en: 'Produce' } },
  { id: 'meat', name: { ar: 'لحوم ودواجن وأسماك', en: 'Meat and fish' } },
  { id: 'dairy', name: { ar: 'ألبان وبيض', en: 'Dairy and eggs' } },
  { id: 'bakery', name: { ar: 'مخبوزات', en: 'Bakery' } },
  { id: 'pantry', name: { ar: 'مواد جافة ومعلبات', en: 'Pantry' } },
];
