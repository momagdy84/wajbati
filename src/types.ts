export type Lang = 'ar' | 'en';
export type StoreId = 'lulu' | 'othaim' | 'tamimi' | 'panda';
export type Aisle = 'produce' | 'meat' | 'dairy' | 'bakery' | 'pantry';
export type Diet = 'any' | 'veg';
export type Unit = 'kg' | 'L' | 'pc';
/** market = taken from the Oct 2026 browser sample or the Argaam Feb-Mar 2026 basket; estimate = placeholder to replace with real data. */
export type PriceSource = 'market' | 'mixed' | 'estimate';
export type ProteinGroup = 'chicken' | 'lamb' | 'beef' | 'fish' | 'shrimp' | 'egg' | 'veg';
export type Tag = 'quick' | 'highProtein' | 'comfort' | 'budget' | 'veg';

export interface Bilingual {
  ar: string;
  en: string;
}

export interface Item {
  id: string;
  name: Bilingual;
  aisle: Aisle;
  unit: Unit;
  /** Size of one shelf pack, in `unit`. */
  pack: number;
  /** Price of one pack in SAR, per store. */
  prices: Record<StoreId, number>;
  source: PriceSource;
  /** Priced pro rata (eggs, rice, oil, spices) instead of rounded up to whole packs. */
  prorata?: boolean;
}

export interface Ingredient {
  item: string;
  /** Quantity for 4 servings, in the item's unit. */
  qty: number;
}

export interface Recipe {
  id: string;
  name: Bilingual;
  minutes: number;
  /** Per serving, approximate. */
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  group: ProteinGroup;
  tags: Tag[];
  ingredients: Ingredient[];
  steps: { ar: string[]; en: string[] };
}

export interface Settings {
  lang: Lang;
  budget: number;
  store: StoreId;
  people: number;
  diet: Diet;
}

export interface ListLine {
  item: Item;
  qty: number;
  packs: number;
  cost: number;
}

export interface ShoppingList {
  lines: ListLine[];
  total: number;
}

export interface Plan {
  recipeIds: string[];
  /** Incremented to vary results on "redo". */
  seed: number;
}
