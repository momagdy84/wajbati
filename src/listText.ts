import type { Settings, ShoppingList } from './types';
import { AISLES, STORES } from './data/items';
import { t, num, money, UNIT } from './i18n';

/** Plain-text grocery list for WhatsApp and similar apps, in the user's language. */
export function listText(list: ShoppingList, s: Settings): string {
  const l = s.lang;
  const store = STORES.find((x) => x.id === s.store)!.name[l];
  const out = [`${t('shareTitle', l)} · ${store}`, ''];
  for (const a of AISLES) {
    const lines = list.lines.filter((x) => x.item.aisle === a.id && !x.have);
    if (!lines.length) continue;
    out.push(`*${a.name[l]}*`);
    for (const x of lines) {
      const est = x.source === 'estimate' ? ` ${t('shareEst', l)}` : '';
      out.push(`• ${x.item.name[l]} – ${num(x.qty, l)} ${UNIT[x.item.unit][l]} – ${money(x.cost, l)}${est}`);
    }
    out.push('');
  }
  out.push(`${t('shareTotal', l)}: ${money(list.total, l)}`);
  return out.join('\n');
}
