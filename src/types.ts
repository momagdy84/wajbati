export type Lang = 'ar' | 'en';
export type StoreId = 'lulu' | 'othaim' | 'tamimi' | 'panda';
export type Aisle = 'produce' | 'meat' | 'dairy' | 'bakery' | 'pantry';
export type Diet = 'any' | 'veg';
/** Cooking equipment a household may have. oven also covers a grill. */
export type Tool = 'stove' | 'oven' | 'pressure' | 'airfryer' | 'ricecooker' | 'blender';
export type Unit = 'kg' | 'L' | 'pc';
/** market = a recorded shelf price (owner capture or Argaam basket); estimate = fallback from the store factor; user = entered by this household. */
export type PriceSource = 'market' | 'estimate' | 'user';
/** The household's own pack prices, keyed "item|store". Kept on the device. */
export type MyPrices = Record<string, { sar: number; date: string }>;
export type ProteinGroup = 'chicken' | 'lamb' | 'beef' | 'fish' | 'shrimp' | 'egg' | 'veg';
/** quick, highProtein, veg and budget are derived from the recipe data; comfort and kids are set by hand. */
export type Tag = 'quick' | 'highProtein' | 'comfort' | 'budget' | 'veg' | 'kids';
export type Cuisine = 'saudi' | 'gulf' | 'yemeni' | 'levant' | 'egyptian' | 'maghreb' | 'international';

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
  /** Price of one pack, per store. */
  prices: Record<StoreId, Price>;
  /** Priced pro rata (eggs, rice, oil, spices) instead of rounded up to whole packs. */
  prorata?: boolean;
}

export interface Price {
  /** Non-promotional shelf price of one pack, in SAR. */
  sar: number;
  source: PriceSource;
  /** ISO date or month the price was recorded; absent for estimates. */
  captured?: string;
}

export interface Ingredient {
  item: string;
  /** Quantity for 4 servings, in the item's unit. */
  qty: number;
}

export interface Recipe {
  id: string;
  name: Bilingual;
  cuisine: Cuisine;
  /** Equipment the recipe cannot be made without. */
  needs: Tool[];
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
  /** Equipment the household has; recipes needing anything else are skipped. */
  tools: Tool[];
  /** Number of dinners to plan, 3 to 7. */
  days: number;
  /** Item ids the household does not eat; recipes using them are skipped. */
  exclude: string[];
  /** Item ids already at home; listed but not costed. */
  pantry: string[];
  myPrices: MyPrices;
}

export interface ListLine {
  item: Item;
  qty: number;
  packs: number;
  cost: number;
  source: PriceSource;
  /** Already at home (pantry); cost is 0 and it does not count toward the total. */
  have: boolean;
}

export interface ShoppingList {
  lines: ListLine[];
  total: number;
}

export interface Plan {
  recipeIds: string[];
  /** Incremented to vary results on "redo". */
  seed: number;
  /** Recipe ids kept in place when the plan is rebuilt. */
  locked: string[];
}
