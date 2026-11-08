import type { Unit } from './types';
import { ITEM_MAP, STORE_IDS } from './data/items';
import type { PriceRecord } from './data/items';
import MAP from './data/product-map.json';

/** Columns of the owner's capture file (see ksa_grocery_prices_sample_2026-10-28.csv). */
export interface CsvRow {
  retailer: string;
  category: string;
  product: string;
  price_sar: string;
  was_price_sar: string;
  captured: string;
  note: string;
}

export interface HeldRecord {
  item: string | null;
  store: string;
  pack: number | null;
  unit: Unit | null;
  price: number | null;
  captured: string;
  product: string;
  reason: string;
}

export interface PriceData {
  updated: string;
  notes: string;
  factors: Record<string, number | string>;
  estimates: Record<string, number>;
  records: PriceRecord[];
  held: HeldRecord[];
}

/** A small RFC 4180 reader: quoted fields, doubled quotes, CRLF. Header names must match CsvRow. */
export function parseCsv(text: string): CsvRow[] {
  const rows: string[][] = [];
  let field = '', row: string[] = [], quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  const [head, ...body] = rows;
  if (!head) return [];
  const cols = head.map((h) => h.trim());
  for (const need of ['retailer', 'product', 'price_sar', 'captured']) {
    if (!cols.includes(need)) throw new Error(`CSV is missing the "${need}" column`);
  }
  return body.map((r) => Object.fromEntries(cols.map((c, i) => [c, (r[i] ?? '').trim()])) as unknown as CsvRow);
}

const UNIT_RE = '(kg|g|ml|l|ltr|litres?|liters?|pcs|pc|pieces|wraps?)';

/** The pack size in a product name, converted to kg, L or pieces. Multipacks ("2 x 500 g") multiply. */
export function parsePack(name: string): { qty: number; unit: Unit } | null {
  const conv = (n: number, u: string): { qty: number; unit: Unit } => {
    const k = u.toLowerCase();
    if (k === 'kg') return { qty: n, unit: 'kg' };
    if (k === 'g') return { qty: n / 1000, unit: 'kg' };
    if (k === 'ml') return { qty: n / 1000, unit: 'L' };
    if (['l', 'ltr', 'litre', 'litres', 'liter', 'liters'].includes(k)) return { qty: n, unit: 'L' };
    return { qty: n, unit: 'pc' };
  };
  const per = name.match(/\(per\s+(\d+(?:\.\d+)?)\s*(kg|g)\)/i);
  if (per) return conv(parseFloat(per[1]), per[2]);
  const multi = [...name.matchAll(new RegExp(`(\\d+)\\s*x\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT_RE}\\b`, 'gi'))].at(-1);
  if (multi) { const p = conv(parseFloat(multi[2]), multi[3]); return { qty: p.qty * parseInt(multi[1], 10), unit: p.unit }; }
  const all = [...name.matchAll(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${UNIT_RE}\\b`, 'gi'))];
  const last = all.at(-1);
  return last ? conv(parseFloat(last[1]), last[2]) : null;
}

interface Rule { item: string; match: string; exclude?: string }
const RULES = (MAP.rules as Rule[]).map((r) => ({
  item: r.item,
  match: new RegExp(r.match, 'i'),
  exclude: r.exclude ? new RegExp(r.exclude, 'i') : null,
}));

/** The item a product name maps to, or null. */
export function itemFor(product: string): string | null {
  for (const r of RULES) if (r.match.test(product) && !(r.exclude && r.exclude.test(product))) return r.item;
  return null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface ImportResult {
  records: PriceRecord[];
  held: HeldRecord[];
  /** Rows no rule mapped, with the reason. Shown, never guessed. */
  unmatched: { product: string; store: string; reason: string }[];
  warnings: string[];
  rows: number;
}

/**
 * Turn capture rows into price records.
 * - A "was" price is the shelf price; the shown price is stored as promoPrice and never used for costing.
 * - Rows the owner marked "Check:", rows with no price, and prices far from the estimate are held, not imported.
 * - When several products map to one item at a store, the one with the item's own pack size wins (else the first),
 *   and the others are listed in warnings so the choice is visible.
 */
export function importRows(rows: CsvRow[], data: PriceData, opts: { acceptOutliers?: boolean } = {}): ImportResult {
  const out: ImportResult = { records: [], held: [], unmatched: [], warnings: [], rows: rows.length };
  const groups = new Map<string, PriceRecord[]>();
  const factors = data.factors as Record<string, number>;

  for (const row of rows) {
    const store = row.retailer.toLowerCase();
    const product = row.product;
    if (!(STORE_IDS as string[]).includes(store)) { out.unmatched.push({ product, store, reason: 'unknown retailer' }); continue; }
    const item = itemFor(product);
    const price = parseFloat(row.price_sar);
    const base = { store, captured: row.captured, product };
    if (/^check/i.test(row.note) || !Number.isFinite(price)) {
      out.held.push({ ...base, item, pack: null, unit: null, price: Number.isFinite(price) ? price : null, reason: row.note || 'Price not captured' });
      continue;
    }
    if (!item) { out.unmatched.push({ product, store, reason: 'no rule matches' }); continue; }
    const pack = parsePack(product);
    const it = ITEM_MAP[item];
    if (!pack) { out.unmatched.push({ product, store, reason: `no pack size in the name (${item})` }); continue; }
    if (pack.unit !== it.unit) { out.unmatched.push({ product, store, reason: `unit ${pack.unit} does not fit ${item} (${it.unit})` }); continue; }
    const was = parseFloat(row.was_price_sar);
    const promo = Number.isFinite(was) && was > price;
    const rec: PriceRecord = {
      item, store: store as PriceRecord['store'], pack: r2(pack.qty * 1000) / 1000, unit: it.unit,
      price: promo ? was : price, ...(promo ? { promoPrice: price } : {}),
      source: 'market', captured: row.captured,
      area: /delivery area|branch/i.test(row.note) ? row.note : null, product,
    };
    const key = `${item}|${store}`;
    groups.set(key, [...(groups.get(key) ?? []), rec]);
  }

  for (const [key, list] of groups) {
    const [item = '', store = ''] = key.split('|');
    const it = ITEM_MAP[item];
    const same = list.filter((r) => Math.abs(r.pack - it.pack) < 1e-9);
    const chosen = (same.length ? same : list)[0]!;
    if (list.length > 1) {
      const others = list.filter((r) => r !== chosen).map((r) => `"${r.product}"`);
      out.warnings.push(`${item} at ${store}: used "${chosen.product}"; also matched ${others.join(', ')}`);
    }
    const est = data.estimates[item] * (factors[store] ?? 1);
    const perPack = (chosen.price * it.pack) / chosen.pack;
    const ratio = perPack / est;
    if (!opts.acceptOutliers && (ratio > 2 || ratio < 0.5)) {
      out.held.push({ item, store, pack: chosen.pack, unit: chosen.unit, price: chosen.price, captured: chosen.captured, product: chosen.product ?? '', reason: `Price is ${ratio.toFixed(1)}x the estimate; check the unit` });
      continue;
    }
    out.records.push(chosen);
  }
  return out;
}

export interface MergeSummary { added: string[]; changed: string[]; confirmed: string[]; skippedOlder: string[] }

/** Apply an import to the data. A capture replaces a record for the same item and store only if it is as new or newer. */
export function mergeData(data: PriceData, res: ImportResult): { data: PriceData; summary: MergeSummary } {
  const records = [...data.records];
  const summary: MergeSummary = { added: [], changed: [], confirmed: [], skippedOlder: [] };
  for (const r of res.records) {
    const label = `${r.item} @ ${r.store}`;
    const i = records.findIndex((x) => x.item === r.item && x.store === r.store);
    if (i < 0) { records.push(r); summary.added.push(label); continue; }
    const old = records[i];
    if (r.captured < old.captured) { summary.skippedOlder.push(label); continue; }
    const same = old.price === r.price && old.pack === r.pack && old.promoPrice === r.promoPrice;
    (same ? summary.confirmed : summary.changed).push(same ? label : `${label}: ${old.price} -> ${r.price}`);
    records[i] = r;
  }
  const held = [...data.held];
  for (const h of res.held) {
    const j = held.findIndex((x) => x.product === h.product && x.store === h.store);
    if (j < 0) held.push(h); else held[j] = h;
  }
  const newest = [...records.map((r) => r.captured)].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1) ?? data.updated;
  return { data: { ...data, records, held, updated: newest > data.updated ? newest : data.updated }, summary };
}

const line = (o: object) => '    ' + JSON.stringify(o).replace(/^\{/, '{ ').replace(/\}$/, ' }').replace(/":/g, '": ').replace(/,"/g, ', "');

/** prices.json in its hand-edited layout: one record per line, so diffs stay readable. */
export function serialize(d: PriceData): string {
  const est = Object.entries(d.estimates);
  const estLines: string[] = [];
  for (let i = 0; i < est.length; i += 6) estLines.push('    ' + est.slice(i, i + 6).map(([k, v]) => `"${k}": ${v}`).join(', '));
  const sorted = [...d.records].sort((a, b) => a.store.localeCompare(b.store) || a.item.localeCompare(b.item));
  return [
    '{',
    `  "updated": ${JSON.stringify(d.updated)},`,
    `  "notes": ${JSON.stringify(d.notes)},`,
    '  "factors": {',
    Object.entries(d.factors).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n'),
    '  },',
    '  "estimates": {',
    estLines.join(',\n'),
    '  },',
    '  "records": [',
    sorted.map(line).join(',\n'),
    '  ],',
    '  "held": [',
    d.held.map(line).join(',\n'),
    '  ]',
    '}',
    '',
  ].join('\n');
}
