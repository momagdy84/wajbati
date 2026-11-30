import type { MyPrices, Price, Item, StoreId } from './types';

const key = (item: string, store: StoreId) => `${item}|${store}`;

/** The user's own price when they entered one, else the app's recorded or estimated price. */
export function priceOf(item: Item, store: StoreId, mine: MyPrices): Price {
  const own = mine[key(item.id, store)];
  return own ? { sar: own.sar, source: 'user', captured: own.date } : item.prices[store];
}

/** Set the price of one pack at a store, or remove it with `null`. Returns a new object. */
export function withMyPrice(mine: MyPrices, item: string, store: StoreId, sar: number | null, date = new Date().toISOString().slice(0, 10)): MyPrices {
  const next = { ...mine };
  if (sar === null) delete next[key(item, store)];
  else next[key(item, store)] = { sar, date };
  return next;
}

/** Read a typed price. Accepts Arabic-Indic digits and either decimal mark. Null if it is not a usable price. */
export function parsePrice(text: string): number | null {
  const s = text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.')
    .trim();
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Math.round(parseFloat(s) * 100) / 100;
  return n > 0 && n < 10000 ? n : null;
}
