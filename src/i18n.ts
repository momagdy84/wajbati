import type { Lang } from './types';

const T = {
  appName: { ar: 'وجباتي', en: 'Wajbati' },
  tagline: { ar: 'عشاء الأسبوع ضمن ميزانيتك', en: 'Dinners for the week, inside your budget' },
  budget: { ar: 'ميزانية الأسبوع', en: 'Weekly budget' },
  store: { ar: 'المتجر', en: 'Store' },
  people: { ar: 'عدد الأفراد', en: 'People' },
  diet: { ar: 'نوع الوجبات', en: 'Meals' },
  any: { ar: 'الكل', en: 'Everything' },
  veg: { ar: 'نباتي', en: 'Vegetarian' },
  makePlan: { ar: 'جهّز الخطة', en: 'Make my plan' },
  plan: { ar: 'الخطة', en: 'Plan' },
  list: { ar: 'القائمة', en: 'List' },
  settings: { ar: 'الإعدادات', en: 'Settings' },
  swap: { ar: 'بدّل', en: 'Swap' },
  redo: { ar: 'خطة جديدة', en: 'New plan' },
  spent: { ar: 'تكلفة المشتريات', en: 'Groceries cost' },
  left: { ar: 'المتبقي', en: 'Left' },
  over: { ar: 'تجاوز الميزانية', en: 'Over budget' },
  overHint: { ar: 'لم نجد خطة ضمن هذه الميزانية. هذا أرخص ما وجدناه.', en: 'No plan fits this budget. This is the cheapest we found.' },
  minutes: { ar: 'دقيقة', en: 'min' },
  ingredients: { ar: 'المكونات', en: 'Ingredients' },
  steps: { ar: 'الطريقة', en: 'Steps' },
  back: { ar: 'رجوع', en: 'Back' },
  total: { ar: 'الإجمالي', en: 'Total' },
  estimate: { ar: 'سعر تقديري', en: 'Estimated price' },
  note: {
    ar: 'الأسعار تقريبية وغير رسمية، وقد تختلف حسب الفرع والعروض. ما عليه علامة تقدير غير مأخوذ من سعر فعلي.',
    en: 'Prices are approximate and unofficial; they vary by branch and promotions. Items marked estimate are not from a live price.',
  },
  protein: { ar: 'بروتين', en: 'protein' },
  kcal: { ar: 'سعرة', en: 'kcal' },
  day: { ar: 'اليوم', en: 'Day' },
  language: { ar: 'English', en: 'العربية' },
  sar: { ar: 'ر.س', en: 'SAR' },
  save: { ar: 'حفظ وإعادة الخطة', en: 'Save and rebuild' },
  packs: { ar: 'عبوة', en: 'pack' },
} as const;

export type Key = keyof typeof T;
export const t = (k: Key, l: Lang) => T[k][l];
export const DAYS: Record<Lang, string[]> = {
  ar: ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
  en: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
};
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const num = (n: number | string, l: Lang) =>
  l === 'ar' ? String(n).replace(/\d/g, (d) => AR_DIGITS[+d]).replace('.', '٫') : String(n);
export const money = (n: number, l: Lang) => `${num(Math.round(n), l)} ${t('sar', l)}`;
export const UNIT: Record<string, Record<Lang, string>> = {
  kg: { ar: 'كجم', en: 'kg' }, L: { ar: 'لتر', en: 'L' }, pc: { ar: 'حبة', en: 'pc' },
};
