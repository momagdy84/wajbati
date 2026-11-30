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
  staleNote: { ar: 'مرّ {n} يومًا على آخر تحديث لأسعار {s}. قد تكون الأسعار تغيّرت، فتحقق من موقع المتجر.', en: '{s} prices were last updated {n} days ago. They may have changed; check the store website.' },
  yourPrice: { ar: 'سعرك', en: 'Your price' },
  yourPricesNote: { ar: 'أصناف بأسعار أدخلتها بنفسك: {x}', en: 'Items using your own prices: {x}' },
  editPriceHint: { ar: 'اضغط على أي سعر لتعديله بما دفعته فعلًا. يُحفظ على جوالك فقط.', en: 'Tap any price to change it to what you actually paid. It stays on your phone.' },
  editPrice: { ar: 'عدّل سعر {s}', en: 'Edit the price of {s}' },
  priceForPack: { ar: 'سعر {q} في {s}', en: 'Price for {q} at {s}' },
  savePrice: { ar: 'احفظ السعر', en: 'Save price' },
  resetPrice: { ar: 'استرجع سعر التطبيق', en: 'Use the app price' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  badPrice: { ar: 'أدخل سعرًا أكبر من صفر.', en: 'Enter a price above zero.' },
  openStore: { ar: 'افتح موقع {s} لمقارنة الأسعار', en: 'Open the {s} website to check prices' },
  home: { ar: 'الرئيسية', en: 'Home' },
  acceptPlan: { ar: 'اعتمد الخطة', en: 'Use this plan' },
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
  days: { ar: 'عدد الأيام', en: 'Days' },
  exclude: { ar: 'لا نأكل', en: 'We don’t eat' },
  pantryTitle: { ar: 'موجود في البيت', en: 'Already at home' },
  pantryHint: { ar: 'يظهر في القائمة ولا يُحسب في التكلفة.', en: 'Shown on the list but not counted in the cost.' },
  lock: { ar: 'ثبّت', en: 'Keep' },
  unlock: { ar: 'إلغاء التثبيت', en: 'Don\u2019t keep' },
  locked: { ar: 'مثبّتة', en: 'Kept' },
  lockHint: { ar: 'الوجبات المثبّتة تبقى عند طلب خطة جديدة.', en: 'Kept meals stay when you make a new plan.' },
  estimatesNote: { ar: '{x} من {y} أصناف بسعر تقديري', en: '{x} of {y} items use estimated prices' },
  asOf: { ar: 'الأسعار المسجّلة حتى {d}', en: 'Recorded prices as of {d}' },
  noRecorded: { ar: 'لا توجد أسعار مسجّلة لهذا المتجر بعد. كل الأسعار تقديرية.', en: 'No recorded prices for this store yet. All prices are estimates.' },
  atHome: { ar: 'في البيت', en: 'At home' },
  overTitle: { ar: 'لا توجد خطة ضمن {b} في {s}', en: 'No plan fits {b} at {s}' },
  overBody: {
    ar: 'أرخص خطة وجدناها لـ{p} أفراد في {s} تكلف نحو {m}. ارفع الميزانية إلى {m} على الأقل، أو جرّب متجرًا آخر.',
    en: 'The cheapest plan we found for {p} people at {s} costs about {m}. Raise your budget to at least {m}, or try another store.',
  },
  overPlanTitle: { ar: 'هذه الخطة تتجاوز الميزانية', en: 'This plan is over budget' },
  overPlanBody: {
    ar: 'رفعت الوجبات المبدّلة أو المثبّتة التكلفة. توجد خطة ضمن {b}، وستبقى الوجبات المثبّتة كما هي.',
    en: 'Swapped or kept meals pushed the cost up. A plan within {b} exists, and kept meals stay as they are.',
  },
  overPlanAction: { ar: 'اصنع خطة ضمن {b}', en: 'Make a plan within {b}' },
  useBudget: { ar: 'اجعل الميزانية {m}', en: 'Set budget to {m}' },
  useStore: { ar: 'جرّب {s} (نحو {m})', en: 'Try {s} (about {m})' },
  compare: { ar: 'نفس الخطة في المتاجر الأخرى', en: 'Same plan at other stores' },
  compareEst: { ar: '{x} من {y} بسعر تقديري', en: '{x} of {y} estimated' },
  grams: { ar: 'غ', en: 'g' },
  'cuisine.saudi': { ar: 'سعودي', en: 'Saudi' },
  'cuisine.gulf': { ar: 'خليجي', en: 'Gulf' },
  'cuisine.yemeni': { ar: 'يمني', en: 'Yemeni' },
  'cuisine.levant': { ar: 'شامي', en: 'Levantine' },
  'cuisine.egyptian': { ar: 'مصري', en: 'Egyptian' },
  'cuisine.maghreb': { ar: 'مغاربي', en: 'North African' },
  'cuisine.international': { ar: 'عالمي', en: 'International' },
  'tag.quick': { ar: 'سريع', en: 'Quick' },
  'tag.highProtein': { ar: 'غني بالبروتين', en: 'High protein' },
  'tag.comfort': { ar: 'أكلة بيت', en: 'Comfort food' },
  'tag.budget': { ar: 'اقتصادي', en: 'Budget' },
  'tag.veg': { ar: 'نباتي', en: 'Vegetarian' },
  'tag.kids': { ar: 'يحبه الأطفال', en: 'Kid friendly' },
  cheapest: { ar: 'الأرخص', en: 'Cheapest' },
  switchTo: { ar: 'انتقل إلى {s}', en: 'Switch to {s}' },
  share: { ar: 'أرسل القائمة', en: 'Send the list' },
  copied: { ar: 'نُسخت القائمة', en: 'List copied' },
  shareTitle: { ar: 'قائمة مشتريات وجباتي', en: 'Wajbati grocery list' },
  shareTotal: { ar: 'الإجمالي التقريبي', en: 'Approximate total' },
  shareEst: { ar: '(تقديري)', en: '(estimate)' },
  ticked: { ar: '{x} من {y} في السلة', en: '{x} of {y} in the basket' },
  clearTicks: { ar: 'ابدأ القائمة من جديد', en: 'Untick all' },
  perServing: { ar: 'لكل حصة', en: 'per serving' },
  servings: { ar: 'تكفي {p} أفراد', en: 'Serves {p}' },
  noRecipes: {
    ar: 'لا توجد وصفات كافية بهذه القيود. أضف أدوات مطبخ أو أزل بعض الأصناف من قائمة «لا نأكل».',
    en: 'Not enough recipes with these limits. Add kitchen tools or remove some items from "We don\u2019t eat".',
  },
  tools: { ar: 'أدوات مطبخك', en: 'Your kitchen' },
  toolsHint: { ar: 'اختر ما عندك، ونقترح عليك وجبات تناسب أدواتك فقط.', en: 'Pick what you have and we only plan dinners you can cook.' },
  needsTools: { ar: 'تحتاج', en: 'Needs' },
  legal: {
    ar: 'أسماء المتاجر ملك لأصحابها، وهذا التطبيق غير تابع لأي منها.',
    en: 'Store names belong to their owners. This app is not affiliated with any of them.',
  },
} as const;

export type Key = keyof typeof T;
export const t = (k: Key, l: Lang) => T[k][l];
/** Translate and fill `{name}` placeholders. */
export const tf = (k: Key, l: Lang, vars: Record<string, string | number>) =>
  T[k][l].replace(/\{(\w+)\}/g, (_, v: string) => String(vars[v] ?? ''));
const MONTHS: Record<Lang, string[]> = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
/** Format an ISO date (YYYY-MM-DD) or month (YYYY-MM) without relying on Intl, which Hermes may lack for Arabic. */
export function date(iso: string, l: Lang): string {
  const [y, m, d] = iso.split('-').map(Number);
  const parts = [d ? num(d, l) : '', MONTHS[l][m - 1], num(y, l)].filter(Boolean);
  return parts.join(' ');
}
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
