import { parseCsv, parsePack, importRows, mergeData, serialize, itemFor } from '../src/priceImport';
import type { PriceData } from '../src/priceImport';
import PRICES from '../src/data/prices.json';
import { priceAgeDays, STALE_DAYS } from '../src/data/items';

let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) { fail++; console.log('FAIL', m); } };
const data = PRICES as unknown as PriceData;

// Pack sizes
const p = (s: string) => parsePack(s);
ok(JSON.stringify(p('Almarai Full Fat Fresh Milk 2 Litres')) === '{"qty":2,"unit":"L"}', '2 Litres');
ok(JSON.stringify(p('Almarai Fresh Milk Full Fat 1 Litre')) === '{"qty":1,"unit":"L"}', '1 Litre');
ok(JSON.stringify(p('Tamimi Markets Cucumber 1.0 KG')) === '{"qty":1,"unit":"kg"}', '1.0 KG');
ok(JSON.stringify(p('Cucumber Pre Pack 500g')) === '{"qty":0.5,"unit":"kg"}', '500g');
ok(JSON.stringify(p('Fresh Veal T Bone (per 0.5 kg)')) === '{"qty":0.5,"unit":"kg"}', 'per 0.5 kg');
ok(JSON.stringify(p('Kiri White Cheese 2 x 500 g')) === '{"qty":1,"unit":"kg"}', 'multipack 2 x 500 g');
ok(JSON.stringify(p('Saha White Eggs Large 30 pcs')) === '{"qty":30,"unit":"pc"}', '30 pcs');
ok(JSON.stringify(p('Original Tortilla 6 Wraps')) === '{"qty":6,"unit":"pc"}', '6 Wraps');
ok(JSON.stringify(p('Fresh Milk 800 ml')) === '{"qty":0.8,"unit":"L"}', '800 ml');
ok(p('Hot Dog Rolls Small') === null, 'no pack size');

// CSV reader: quotes with commas, CRLF, BOM
{
  const rows = parseCsv('﻿retailer,product,price_sar,captured\r\nLulu,"Saha White Eggs, Large 30 pcs",23.65,2026-11-02\r\nPanda,"Say ""hi""",1,2026-11-02\r\n');
  ok(rows.length === 2, 'two rows');
  ok(rows[0].product === 'Saha White Eggs, Large 30 pcs', 'comma inside quotes kept');
  ok(rows[1].product === 'Say "hi"', 'doubled quote');
  let threw = false;
  try { parseCsv('a,b\n1,2\n'); } catch { threw = true; }
  ok(threw, 'missing columns is an error');
}

// Mapping rules
ok(itemFor('Tamimi Markets Tomato 500 g') === 'tomato', 'tomato');
ok(itemFor('Tamimi Markets Cherry Tomatoes 250 g') === null, 'cherry tomatoes are not plain tomatoes');
ok(itemFor('Puck Cream Cheese Spread 300 g') === null, 'cream cheese is not mapped');
ok(itemFor('Fresh Sawakni Lamb Shank with Bone (per 0.25 kg)') === null, 'lamb shank is not lamb meat');

const HEAD = 'retailer,category,product,price_sar,was_price_sar,captured,note\n';
const CSV = HEAD + [
  'Lulu,Dairy & Eggs,Almarai Full Fat Fresh Milk 2 Litres,12.50,,2026-11-02,',
  'Lulu,Dairy & Eggs,Almarai Fresh Milk Full Fat 1 Litre,7.00,,2026-11-02,',
  'Tamimi,Fresh,Tamimi Markets Tomato 500 g,4.75,,2026-11-02,',
  'Tamimi,Fresh,Tamimi Markets Cucumber 1.0 KG,12.95,,2026-11-02,Check: looks high',
  'Tamimi,Fresh,Tamimi Markets Fresh Garlic 500 g,18.98,,2026-11-02,',
  'Tamimi,Fresh,Tamimi Markets Original Tortilla 6 Wraps,4.99,7.95,2026-11-02,37% off',
  'Tamimi,Fresh,Tamimi Markets Corn Tortilla Bread 1 pc,,,2026-11-02,Price not clearly captured',
  'Panda,Meat & Poultry,Fresh Veal T Bone (per 0.5 kg),500.00,,2026-11-02,Check: implausible',
  'Lulu,Dairy & Eggs,"Saha White Eggs, Large 30 pcs",23.65,,2026-11-02,',
  'Foo,Misc,Something 1 kg,5,,2026-11-02,',
  'Panda,Fruits & Vegetables,Cucumber Pre Pack 500g,2.99,,2026-11-02,',
  'Lulu,Misc,Mystery Item 400 g,3,,2026-11-02,',
  'Lulu,Dairy,Kiri White Cheese Jar 2 x 500 g,40,,2026-11-02,',
].join('\n') + '\n';

const res = importRows(parseCsv(CSV), data);
const rec = (item: string, store: string) => res.records.find((r) => r.item === item && r.store === store);
ok(res.rows === 13, '13 rows read');
ok(res.records.length === 5, `5 usable records (got ${res.records.length})`);
ok(rec('milk', 'lulu')?.pack === 2 && rec('milk', 'lulu')?.price === 12.5, 'milk uses the 2 L pack, not the 1 L one');
ok(res.warnings.length === 1 && res.warnings[0].includes('milk'), 'the milk choice is reported');
ok(rec('wraps', 'tamimi')?.price === 7.95 && rec('wraps', 'tamimi')?.promoPrice === 4.99, 'promo kept apart from the shelf price');
ok(rec('wraps', 'tamimi')?.pack === 6, 'wraps pack of 6');
ok(rec('eggs', 'lulu')?.pack === 30, 'eggs from a quoted name');
ok(rec('tomato', 'tamimi')?.pack === 0.5, 'tomato 500 g');
ok(res.held.length === 4, `4 held (got ${res.held.length})`);
ok(res.held.some((h) => h.product.includes('Cucumber') && h.reason.startsWith('Check')), 'owner "Check:" note holds the row');
ok(res.held.some((h) => h.product.includes('Garlic') && /x the estimate/.test(h.reason)), 'price 3x the estimate is held');
ok(res.held.some((h) => h.product.includes('Corn Tortilla') && h.price === null), 'missing price is held');
ok(!rec('garlic', 'tamimi') && !rec('cucumber', 'tamimi'), 'held rows never become records');
ok(res.unmatched.length === 3, `3 unmatched (got ${res.unmatched.length})`);
ok(res.unmatched.some((u) => u.reason === 'unknown retailer'), 'unknown retailer reported');
ok(importRows(parseCsv(CSV), data, { acceptOutliers: true }).records.length === 6, 'accept-outliers keeps the garlic price');

// Merging
{
  const m = mergeData(data, res);
  ok(m.summary.confirmed.length === 5 && m.summary.changed.length === 0, 'same prices are confirmed, not changed');
  ok(m.data.updated === '2026-11-02', 'updated date moves to the newest capture');
  ok(m.data.records.length === data.records.length, 'nothing added or lost');
  ok(m.data.held.length === data.held.length + 4 - data.held.filter((h) => res.held.some((x) => x.product === h.product && x.store === h.store)).length, 'held rows merged without duplicates');
  ok(data.records.find((r) => r.item === 'milk' && r.store === 'lulu')!.captured === '2026-10-28', 'merge does not mutate the input');

  const changed = importRows(parseCsv(HEAD + 'Lulu,Dairy,Almarai Full Fat Fresh Milk 2 Litres,13.50,,2026-11-02,\nPanda,Dairy,Almarai Unsalted Natural Butter 200 g,16.50,,2026-11-02,\n'), data);
  const m2 = mergeData(data, changed);
  ok(m2.summary.changed.length === 1 && m2.summary.changed[0].includes('12.5 -> 13.5'), 'changed price reported');
  ok(m2.summary.added.length === 1 && m2.summary.added[0] === 'butter @ panda', 'new item and store added');
  ok(m2.data.records.find((r) => r.item === 'milk' && r.store === 'lulu')!.price === 13.5, 'changed price applied');

  const older = importRows(parseCsv(HEAD + 'Lulu,Dairy,Almarai Full Fat Fresh Milk 2 Litres,9.00,,2026-10-01,\n'), data);
  const m3 = mergeData(data, older);
  ok(m3.summary.skippedOlder.length === 1 && m3.data.records.find((r) => r.item === 'milk' && r.store === 'lulu')!.price === 12.5, 'an older capture does not overwrite a newer price');
  ok(m3.data.updated === data.updated, 'an older capture does not move the date back');

  // The file we write must read back to the same data.
  const back = JSON.parse(serialize(m2.data)) as PriceData;
  ok(back.records.length === m2.data.records.length && back.updated === m2.data.updated, 'serialize round trip');
  ok(JSON.stringify(back.estimates) === JSON.stringify(m2.data.estimates), 'estimates survive serialize');
  const key = (r: { item: string; store: string }) => `${r.item}|${r.store}`;
  ok(JSON.stringify(back.records.map(key).sort()) === JSON.stringify(m2.data.records.map(key).sort()), 'same records after serialize');
}

// Price age
{
  const now = new Date('2026-11-09T12:00:00Z');
  ok(priceAgeDays('2026-10-28', now) === 12, 'age of a dated capture');
  ok(priceAgeDays('2026-03', now) > STALE_DAYS, 'a month-only date counts from the 1st');
  ok(priceAgeDays('2026-11-09', now) === 0, 'captured today');
  ok(priceAgeDays('2026-12-01', now) === 0, 'a future date is not negative');
}

console.log(fail ? `FAILED (${fail})` : 'ALL PASS');
process.exit(fail ? 1 : 0);
