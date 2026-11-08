import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, importRows, mergeData, serialize } from '../src/priceImport';
import type { PriceData } from '../src/priceImport';

/**
 * Turn a price capture CSV into src/data/prices.json.
 *   npx tsx scripts/import-prices.ts <capture.csv>                 preview only, writes nothing
 *   npx tsx scripts/import-prices.ts <capture.csv> --write         apply the import
 *   npx tsx scripts/import-prices.ts <capture.csv> --accept-outliers   keep prices far from the estimate
 */
const [csvPath, ...flags] = process.argv.slice(2);
if (!csvPath) {
  console.log('Usage: npx tsx scripts/import-prices.ts <capture.csv> [--write] [--accept-outliers]');
  process.exit(1);
}
const write = flags.includes('--write');
const acceptOutliers = flags.includes('--accept-outliers');

if (!existsSync(csvPath)) {
  console.log(`Cannot find ${csvPath}`);
  process.exit(1);
}
const target = join(__dirname, '..', 'src', 'data', 'prices.json');
const data = JSON.parse(readFileSync(target, 'utf8')) as PriceData;
const rows = parseCsv(readFileSync(csvPath, 'utf8'));
const res = importRows(rows, data, { acceptOutliers });
const { data: next, summary } = mergeData(data, res);

const list = (title: string, items: string[]) => {
  if (!items.length) return;
  console.log(`\n${title} (${items.length})`);
  items.forEach((x) => console.log('  - ' + x));
};

console.log(`${rows.length} rows read from ${csvPath}`);
console.log(`${res.records.length} usable prices, ${res.held.length} held, ${res.unmatched.length} not matched to an item`);
list('Added', summary.added);
list('Changed', summary.changed);
list('Confirmed (same price, newer date)', summary.confirmed);
list('Skipped (older than what is stored)', summary.skippedOlder);
list('Held back, not used for costing', res.held.map((h) => `${h.store}: ${h.product} (${h.reason})`));
list('Several products matched one item; check the choice', res.warnings);
list('Not matched to any item', res.unmatched.map((u) => `${u.store}: ${u.product} (${u.reason})`));

JSON.parse(serialize(next)); // never write a file we cannot read back
if (write) {
  writeFileSync(target, serialize(next));
  console.log(`\nWrote ${target}. Prices as of ${next.updated}.`);
} else {
  console.log('\nPreview only. Add --write to apply.');
}
