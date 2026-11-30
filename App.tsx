import React, { useEffect, useMemo, useState } from 'react';
import { I18nManager, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Alexandria_800ExtraBold } from '@expo-google-fonts/alexandria';

import type { Plan, Recipe, Settings, ShoppingList, StoreId } from './src/types';
import { C, F } from './src/theme';
import { t, tf, num, money, date, DAYS, UNIT } from './src/i18n';
import { AISLES, EXCLUDABLE, ITEM_MAP, PANTRY_STAPLES, STALE_DAYS, STORES, priceAgeDays, pricesAsOf } from './src/data/items';
import { RECIPE_MAP } from './src/data/recipes';
import { DEFAULT_TOOLS, TOOLS, TOOL_MAP } from './src/data/tools';
import { GROUP_STYLE } from './src/ui';
import { compareStores, listFor, makePlan, minBudgets, swapMeal } from './src/planner';
import { listText } from './src/listText';
import { shareList } from './src/share';
import { load, save } from './src/storage';
import { parsePrice, priceOf, withMyPrice } from './src/myPrices';

// Direction is handled in one place: the manual `row` / `txt` styles below. Native RTL mirroring is kept
// off so an Arabic-locale device does not flip rows a second time (the same reason web never sets document.dir).
if (Platform.OS !== 'web') {
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
}

const DEFAULTS: Settings = { lang: 'ar', budget: 300, store: 'lulu', people: 4, diet: 'any', days: 7, exclude: [], pantry: [], tools: DEFAULT_TOOLS, myPrices: {} };
type Tab = 'plan' | 'list' | 'settings';
const TAB_ICON: Record<Tab, string> = { plan: '\u{1F5D3}\uFE0F', list: '\u{1F6D2}', settings: '\u2699\uFE0F' };
const storeName = (id: StoreId, lang: Settings['lang']) => STORES.find((s) => s.id === id)!.name[lang];

export default function App() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, Alexandria_800ExtraBold,
  });
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('plan');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    load().then((s) => {
      setSettings(s.settings);
      if (s.settings && s.plan) { setPlan(s.plan); setChecked(s.checked); }
      setReady(true);
    });
  }, []);

  const lang = settings?.lang ?? 'ar';
  const rtl = lang === 'ar';

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // Direction is handled manually per component; a document-level dir would flip rows twice on web.
      document.documentElement.lang = lang;
      document.body.style.backgroundColor = C.bg;
    }
  }, [lang, rtl]);

  if (!fontsLoaded || !ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const persist = (s: Settings | null, p: Plan | null, c: string[]) => save({ settings: s, plan: p, checked: c });

  const create = (s: Settings, seed = (plan?.seed ?? 0) + 1) => {
    const res = makePlan(s, seed, plan ?? undefined);
    setSettings(s); setPlan(res.plan); setChecked([]); setTab('plan'); setOpen(null);
    persist(s, res.plan, []);
  };
  const updatePlan = (p: Plan) => { setPlan(p); persist(settings, p, checked); };

  const row = { flexDirection: rtl ? ('row-reverse' as const) : ('row' as const) };
  const txt = { textAlign: rtl ? ('right' as const) : ('left' as const), writingDirection: rtl ? ('rtl' as const) : ('ltr' as const) };
  const ctx = { lang, rtl, row, txt };

  if (!settings || !plan) {
    return (
      <Screen>
        <Onboarding initial={settings ?? DEFAULTS} ctx={ctx} onDone={(s) => create(s, 1)} />
      </Screen>
    );
  }

  const list = listFor(settings, plan.recipeIds);
  const over = list.total > settings.budget;
  const recipe = open ? RECIPE_MAP[open] : null;

  return (
    <Screen>
      <Header
        settings={settings} total={list.total} ctx={ctx} over={over}
        onHome={() => { setOpen(null); setTab('plan'); }} atHome={tab === 'plan' && !recipe}
      />
      <View style={{ flex: 1 }}>
        {recipe ? (
          <RecipeView recipe={recipe} settings={settings} ctx={ctx} onBack={() => setOpen(null)} />
        ) : tab === 'plan' ? (
          <PlanView
            plan={plan} settings={settings} ctx={ctx} over={over}
            onOpen={setOpen}
            onSwap={(i) => updatePlan(swapMeal(settings, plan, i).plan)}
            onLock={(id) => updatePlan({
              ...plan, locked: plan.locked.includes(id) ? plan.locked.filter((x) => x !== id) : [...plan.locked, id],
            })}
            onRedo={() => create(settings)}
            onAccept={() => setTab('list')}
            onSettings={(s) => create(s)}
          />
        ) : tab === 'list' ? (
          <ListView
            list={list} plan={plan} settings={settings} ctx={ctx} checked={checked}
            onToggle={(id) => {
              const c = checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id];
              setChecked(c); persist(settings, plan, c);
            }}
            onClear={() => { setChecked([]); persist(settings, plan, []); }}
            onPrice={(item, sar) => {
              const s = { ...settings, myPrices: withMyPrice(settings.myPrices, item, settings.store, sar) };
              setSettings(s); persist(s, plan, checked);
            }}
            onStore={(store) => { const s = { ...settings, store }; setSettings(s); persist(s, plan, checked); }}
          />
        ) : (
          <Onboarding initial={settings} ctx={ctx} settingsMode onDone={(s) => create(s)} />
        )}
      </View>
      {!recipe && (
        <View style={[styles.tabs, row]} accessibilityRole="tablist">
          {(['plan', 'list', 'settings'] as Tab[]).map((k) => (
            <Pressable
              key={k} style={styles.tab} onPress={() => setTab(k)}
              accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
            >
              <View style={[styles.tabInner, tab === k && styles.tabInnerOn]}>
                <Text style={styles.tabIcon}>{TAB_ICON[k]}</Text>
                <Text style={[styles.tabText, tab === k && styles.tabOn]}>{t(k, lang)}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

type Ctx = {
  lang: 'ar' | 'en'; rtl: boolean;
  row: { flexDirection: 'row' | 'row-reverse' };
  txt: { textAlign: 'left' | 'right'; writingDirection: 'ltr' | 'rtl' };
};

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.shell}>{children}</View>
    </View>
  );
}

/** The budget strip: what the groceries cost against the weekly budget. */
/** The budget strip: what the groceries cost against the weekly budget. */
function Header({ settings, total, ctx, over, onHome, atHome }: { settings: Settings; total: number; ctx: Ctx; over: boolean; onHome: () => void; atHome: boolean }) {
  const { lang, row, txt } = ctx;
  const ratio = Math.min(total / settings.budget, 1);
  const warn = !over && ratio > 0.85;
  const color = over ? C.sumac : warn ? C.saffron : C.cardamom;
  const ink = over ? C.sumac : warn ? C.saffronDeep : C.cardamomDeep;
  const bg = over ? C.sumacTint : warn ? C.saffronTint : C.cardamomTint;
  const left = settings.budget - total;
  const status = over ? `${t('over', lang)} ${money(-left, lang)}` : `${t('left', lang)} ${money(left, lang)}`;
  return (
    <View style={styles.header} accessible accessibilityLabel={`${t('spent', lang)} ${money(total, lang)} / ${money(settings.budget, lang)}. ${status}`}>
      <View style={[row, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <View style={[row, { alignItems: 'center', gap: 10 }]}>
          <Pressable
            onPress={onHome} disabled={atHome} style={[styles.homeBtn, atHome && { opacity: 0.45 }]}
            accessibilityRole="button" accessibilityLabel={t('home', lang)} accessibilityState={{ disabled: atHome }}
          >
            <Text style={styles.homeIcon}>{'\u{1F3E0}'}</Text>
          </Pressable>
          <Text style={[styles.brand, txt]}>{t('appName', lang)}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: bg }]}>
          <Text style={[styles.pillText, { color: ink }]}>{status}</Text>
        </View>
      </View>
      <View style={[row, { alignItems: 'baseline', gap: 8 }]}>
        <Text style={styles.bigNum}>{money(total, lang)}</Text>
        <Text style={styles.small}>/ {money(settings.budget, lang)}</Text>
      </View>
      <View style={[styles.meter, { flexDirection: ctx.rtl ? 'row-reverse' : 'row' }]}>
        <View style={{ width: `${ratio * 100}%`, backgroundColor: color, height: '100%', borderRadius: 7 }} />
      </View>
    </View>
  );
}

/** Explains an over-budget plan and offers the two fixes: a higher budget or a cheaper store. */
function OverBudget({ settings, ctx, onSettings }: { settings: Settings; ctx: Ctx; onSettings: (s: Settings) => void }) {
  const { lang, row, txt } = ctx;
  const mins = useMemo(() => minBudgets(settings), [settings]);
  // Round up to the next 5 so the suggested budget clears the cheapest plan.
  const need = Math.ceil(mins[settings.store] / 5) * 5;
  const alt = STORES.map((s) => s.id)
    .filter((id) => id !== settings.store && mins[id] <= settings.budget)
    .sort((a, b) => mins[a] - mins[b])[0];
  if (need <= settings.budget) {
    // A plan within budget exists; this one went over through swaps or kept meals.
    return (
      <View style={styles.warnBox}>
        <Text style={[styles.warnTitle, txt]}>{t('overPlanTitle', lang)}</Text>
        <Text style={[styles.warnBody, txt]}>{tf('overPlanBody', lang, { b: money(settings.budget, lang) })}</Text>
        <View style={[row, styles.wrap, { marginTop: 8 }]}>
          <Pressable style={styles.ghost} onPress={() => onSettings(settings)}>
            <Text style={styles.ghostText}>{tf('overPlanAction', lang, { b: money(settings.budget, lang) })}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.warnBox}>
      <Text style={[styles.warnTitle, txt]}>
        {tf('overTitle', lang, { b: money(settings.budget, lang), s: storeName(settings.store, lang) })}
      </Text>
      <Text style={[styles.warnBody, txt]}>
        {tf('overBody', lang, { p: num(settings.people, lang), s: storeName(settings.store, lang), m: money(need, lang) })}
      </Text>
      <View style={[row, styles.wrap, { marginTop: 8 }]}>
        <Pressable style={styles.ghost} onPress={() => onSettings({ ...settings, budget: need })}>
          <Text style={styles.ghostText}>{tf('useBudget', lang, { m: money(need, lang) })}</Text>
        </Pressable>
        {alt && (
          <Pressable style={styles.ghost} onPress={() => onSettings({ ...settings, store: alt })}>
            <Text style={styles.ghostText}>{tf('useStore', lang, { s: storeName(alt, lang), m: money(mins[alt], lang) })}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function PlanView(p: {
  plan: Plan; settings: Settings; ctx: Ctx; over: boolean;
  onOpen: (id: string) => void; onSwap: (i: number) => void; onLock: (id: string) => void;
  onRedo: () => void; onAccept: () => void; onSettings: (s: Settings) => void;
}) {
  const { lang, row, txt } = p.ctx;
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={styles.pad}>
      {p.over && <OverBudget settings={p.settings} ctx={p.ctx} onSettings={p.onSettings} />}
      {p.plan.recipeIds.length < p.settings.days && <Text style={[styles.warn, txt]}>{t('noRecipes', lang)}</Text>}
      {p.plan.recipeIds.map((id, i) => {
        const r = RECIPE_MAP[id];
        const kept = p.plan.locked.includes(id);
        const g = GROUP_STYLE[r.group];
        const extra = r.needs.filter((n) => n !== 'stove');
        return (
          <View key={id} style={[styles.card, kept && styles.cardKept, row, { alignItems: 'center', gap: 14 }]}>
            <Pressable
              onPress={() => p.onOpen(id)} accessibilityRole="button" accessibilityLabel={`${DAYS[lang][i]}, ${r.name[lang]}`}
              style={[styles.tile, { backgroundColor: g.tint }]}
            >
              <Text style={styles.tileEmoji}>{g.icon}</Text>
              <Text style={styles.tileDay}>{DAYS[lang][i]}</Text>
            </Pressable>
            <View style={{ flex: 1 }}>
              <Pressable onPress={() => p.onOpen(id)} accessibilityRole="button" style={{ gap: 2 }}>
                <Text style={[styles.cardTitle, txt]}>{r.name[lang]}</Text>
                <Text style={[styles.small, txt]}>
                  {num(r.minutes, lang)} {t('minutes', lang)} · {num(r.kcal, lang)} {t('kcal', lang)} · {num(r.protein, lang)}{t('grams', lang)} {t('protein', lang)}
                </Text>
                {extra.length > 0 && (
                  <Text style={[styles.small, txt]}>{extra.map((n) => `${TOOL_MAP[n].icon} ${TOOL_MAP[n].name[lang]}`).join(' · ')}</Text>
                )}
              </Pressable>
              <View style={[row, { gap: 20 }]}>
                <Pressable
                  onPress={() => p.onLock(id)} style={styles.action}
                  accessibilityRole="switch" accessibilityState={{ checked: kept }}
                  accessibilityLabel={`${kept ? t('unlock', lang) : t('lock', lang)} ${r.name[lang]}`}
                >
                  <Text style={[styles.actionText, kept && { color: C.cardamomDeep }]}>{kept ? `\u{1F512} ${t('unlock', lang)}` : t('lock', lang)}</Text>
                </Pressable>
                {!kept && (
                  <Pressable onPress={() => p.onSwap(i)} style={styles.action} accessibilityLabel={`${t('swap', lang)} ${r.name[lang]}`}>
                    <Text style={styles.actionText}>{t('swap', lang)}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        );
      })}
      {p.plan.locked.length > 0 && <Text style={[styles.small, txt]}>{t('lockHint', lang)}</Text>}
    </ScrollView>
    <View style={[styles.footer, row]}>
      <Pressable onPress={p.onAccept} style={[styles.primary, styles.footerMain]} accessibilityRole="button">
        <Text style={styles.primaryText}>{t('acceptPlan', lang)}</Text>
      </Pressable>
      <Pressable onPress={p.onRedo} style={styles.footerAlt} accessibilityRole="button">
        <Text style={styles.actionText}>{t('redo', lang)}</Text>
      </Pressable>
    </View>
    </View>
  );
}

function ListView(p: {
  list: ShoppingList; plan: Plan; settings: Settings; ctx: Ctx; checked: string[];
  onToggle: (id: string) => void; onClear: () => void; onStore: (s: StoreId) => void;
  onPrice: (item: string, sar: number | null) => void;
}) {
  const { list, settings, checked } = p;
  const { lang, row, txt } = p.ctx;
  const [notice, setNotice] = useState<string | null>(null);
  const costed = list.lines.filter((l) => !l.have);
  const estimated = costed.filter((l) => l.source === 'estimate').length;
  const asOf = pricesAsOf(settings.store);
  const age = asOf ? priceAgeDays(asOf) : null;
  const own = costed.filter((l) => l.source === 'user').length;
  const [editing, setEditing] = useState<string | null>(null);
  const stores = useMemo(() => compareStores(settings, p.plan.recipeIds), [settings, p.plan.recipeIds]);
  const ticked = list.lines.filter((l) => checked.includes(l.item.id)).length;

  const onShare = async () => {
    const r = await shareList(listText(list, settings));
    setNotice(r === 'copied' ? t('copied', lang) : null);
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <View style={[row, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <Text style={[styles.section, txt, { marginTop: 0 }]}>{storeName(settings.store, lang)}</Text>
        <Pressable onPress={onShare} style={styles.ghost}>
          <Text style={styles.ghostText}>{t('share', lang)}</Text>
        </Pressable>
      </View>
      {notice && <Text style={[styles.small, txt, { color: C.cardamom }]} accessibilityLiveRegion="polite">{notice}</Text>}
      <Pressable
        onPress={() => Linking.openURL(STORES.find((x) => x.id === settings.store)!.url)}
        style={styles.action} accessibilityRole="link"
        accessibilityLabel={tf('openStore', lang, { s: storeName(settings.store, lang) })}
      >
        <Text style={[styles.actionText, txt]}>{tf('openStore', lang, { s: storeName(settings.store, lang) })} {'\u2197'}</Text>
      </Pressable>
      <View style={styles.infoBox}>
        <Text style={[styles.body, txt]}>{tf('estimatesNote', lang, { x: num(estimated, lang), y: num(costed.length, lang) })}</Text>
        <Text style={[styles.small, txt]}>{asOf ? tf('asOf', lang, { d: date(asOf, lang) }) : t('noRecorded', lang)}</Text>
        {own > 0 && <Text style={[styles.small, txt, { color: C.cardamomDeep }]}>{tf('yourPricesNote', lang, { x: num(own, lang) })}</Text>}
        <Text style={[styles.small, txt]}>{t('editPriceHint', lang)}</Text>
      </View>
      {age !== null && age > STALE_DAYS && (
        <Text style={[styles.warn, txt]}>{tf('staleNote', lang, { n: num(age, lang), s: storeName(settings.store, lang) })}</Text>
      )}
      <View style={[row, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <Text style={[styles.small, txt]}>{tf('ticked', lang, { x: num(ticked, lang), y: num(list.lines.length, lang) })}</Text>
        {ticked > 0 && (
          <Pressable onPress={p.onClear}><Text style={styles.link}>{t('clearTicks', lang)}</Text></Pressable>
        )}
      </View>
      {AISLES.map((a) => {
        const lines = list.lines.filter((l) => l.item.aisle === a.id);
        if (!lines.length) return null;
        return (
          <View key={a.id} style={styles.card}>
            <Text style={[styles.aisle, txt]}>{a.name[lang]}</Text>
            {lines.map((l) => {
              const on = checked.includes(l.item.id);
              // The tick area and the price are sibling buttons: a button inside a button breaks on web.
              return (
                <View key={l.item.id}>
                  <View style={[row, styles.lineRow]}>
                    <Pressable
                      style={[row, styles.tickArea]} onPress={() => p.onToggle(l.item.id)}
                      accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                      accessibilityLabel={`${l.item.name[lang]}, ${num(l.qty, lang)} ${UNIT[l.item.unit][lang]}`}
                    >
                      <View style={[styles.box, on && styles.boxOn]}>{on && <Text style={styles.boxTick}>✓</Text>}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.body, txt, on && styles.done]}>{l.item.name[lang]}</Text>
                        <Text style={[styles.small, txt]}>
                          {num(l.qty, lang)} {UNIT[l.item.unit][lang]}
                          {!l.have && l.source === 'estimate' ? ` · ${t('estimate', lang)}` : ''}
                          {!l.have && l.source === 'user' ? <Text style={styles.ownTag}> · {t('yourPrice', lang)}</Text> : null}
                        </Text>
                      </View>
                    </Pressable>
                    {l.have ? (
                      <Text style={[styles.price, { color: C.inkSoft }]}>{t('atHome', lang)}</Text>
                    ) : (
                      <Pressable
                        onPress={() => setEditing(editing === l.item.id ? null : l.item.id)} style={styles.priceButton}
                        accessibilityRole="button" accessibilityState={{ expanded: editing === l.item.id }}
                        accessibilityLabel={`${tf('editPrice', lang, { s: l.item.name[lang] })}, ${money(l.cost, lang)}`}
                      >
                        <Text style={styles.price}>{money(l.cost, lang)}</Text>
                      </Pressable>
                    )}
                  </View>
                  {editing === l.item.id && !l.have && (
                    <PriceEditor
                      key={settings.store} item={l.item} settings={settings} ctx={p.ctx}
                      onDone={(sar) => { if (sar !== undefined) p.onPrice(l.item.id, sar); setEditing(null); }}
                    />
                  )}
                </View>
              );
            })}
          </View>
        );
      })}
      <View style={[row, styles.totalRow]}>
        <Text style={[styles.section, txt]}>{t('total', lang)}</Text>
        <Text style={styles.price}>{money(list.total, lang)}</Text>
      </View>

      <Text style={[styles.section, txt]}>{t('compare', lang)}</Text>
      <View style={styles.card}>
        {stores.map((s, i) => (
          <View key={s.store} style={[row, styles.lineRow, i === 0 && { borderTopWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.body, txt, s.store === settings.store && { fontFamily: F.bold }]}>
                {storeName(s.store, lang)}{i === 0 ? ` · ${t('cheapest', lang)}` : ''}
              </Text>
              <Text style={[styles.small, txt]}>{tf('compareEst', lang, { x: num(s.estimated, lang), y: num(s.lines, lang) })}</Text>
            </View>
            <Text style={styles.price}>{money(s.total, lang)}</Text>
            {s.store !== settings.store && (
              <Pressable onPress={() => p.onStore(s.store)} style={styles.ghost} accessibilityLabel={tf('switchTo', lang, { s: storeName(s.store, lang) })}>
                <Text style={styles.ghostText}>{tf('switchTo', lang, { s: storeName(s.store, lang) })}</Text>
              </Pressable>
            )}
          </View>
        ))}
      </View>
      <Text style={[styles.small, txt, { marginTop: 8 }]}>{t('note', lang)}</Text>
      <Text style={[styles.small, txt]}>{t('legal', lang)}</Text>
    </ScrollView>
  );
}

/** Lets the user replace the app's price for one pack with what they paid. `undefined` means cancelled. */
function PriceEditor({ item, settings, ctx, onDone }: {
  item: ShoppingList['lines'][number]['item']; settings: Settings; ctx: Ctx; onDone: (sar: number | null | undefined) => void;
}) {
  const { lang, row, txt } = ctx;
  const current = priceOf(item, settings.store, settings.myPrices);
  const [value, setValue] = useState(String(current.sar));
  const [bad, setBad] = useState(false);
  const label = tf('priceForPack', lang, { q: `${num(item.pack, lang)} ${UNIT[item.unit][lang]}`, s: storeName(settings.store, lang) });
  const submit = () => {
    const sar = parsePrice(value);
    if (sar === null) setBad(true);
    else onDone(sar);
  };
  return (
    <View style={styles.editor}>
      <Text style={[styles.small, txt, { color: C.ink }]}>{label}</Text>
      <View style={[row, { alignItems: 'center', gap: 8 }]}>
        <TextInput
          value={value} onChangeText={(v) => { setValue(v); setBad(false); }} onSubmitEditing={submit}
          keyboardType="decimal-pad" autoFocus selectTextOnFocus style={[styles.input, txt]} accessibilityLabel={label}
        />
        <Text style={styles.body}>{t('sar', lang)}</Text>
      </View>
      {bad && <Text style={[styles.small, txt, { color: C.sumac }]} accessibilityLiveRegion="polite">{t('badPrice', lang)}</Text>}
      <View style={[row, styles.wrap, { alignItems: 'center' }]}>
        <Pressable onPress={submit} style={[styles.ghost, styles.ghostOn]} accessibilityRole="button">
          <Text style={[styles.ghostText, { color: '#fff' }]}>{t('savePrice', lang)}</Text>
        </Pressable>
        {current.source === 'user' && (
          <Pressable onPress={() => onDone(null)} style={styles.ghost} accessibilityRole="button">
            <Text style={styles.ghostText}>{t('resetPrice', lang)}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => onDone(undefined)} style={styles.action} accessibilityRole="button">
          <Text style={styles.actionText}>{t('cancel', lang)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function RecipeView({ recipe, settings, ctx, onBack }: { recipe: Recipe; settings: Settings; ctx: Ctx; onBack: () => void }) {
  const { lang, row, txt } = ctx;
  const scale = settings.people / 4;
  const g = GROUP_STYLE[recipe.group];
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack} accessibilityRole="button" style={styles.action}><Text style={[styles.actionText, txt]}>{t('back', lang)}</Text></Pressable>
      <View style={[styles.heroCard, { backgroundColor: g.tint }]}>
        <Text style={styles.heroEmoji}>{g.icon}</Text>
        <Text style={[styles.h1, txt]} accessibilityRole="header">{recipe.name[lang]}</Text>
        <Text style={[styles.small, txt, { color: C.ink }]}>
          {num(recipe.minutes, lang)} {t('minutes', lang)} · {tf('servings', lang, { p: num(settings.people, lang) })}
        </Text>
        <Text style={[styles.small, txt, { color: C.ink }]}>
          {t('perServing', lang)}: {num(recipe.kcal, lang)} {t('kcal', lang)} · {num(recipe.protein, lang)}{t('grams', lang)} {t('protein', lang)}
        </Text>
      </View>
      <View style={[row, styles.wrap]}>
        {[`cuisine.${recipe.cuisine}` as const, ...recipe.tags.map((g2) => `tag.${g2}` as const)].map((k) => (
          <Text key={k} style={styles.tag}>{t(k, lang)}</Text>
        ))}
      </View>
      <Text style={[styles.section, txt]}>{t('needsTools', lang)}</Text>
      <View style={[row, styles.wrap]}>
        {recipe.needs.map((n) => (
          <Text key={n} style={[styles.tag, settings.tools.includes(n) ? null : styles.tagMissing]}>{TOOL_MAP[n].icon} {TOOL_MAP[n].name[lang]}</Text>
        ))}
      </View>
      <Text style={[styles.section, txt]}>{t('ingredients', lang)}</Text>
      <View style={styles.card}>
        {recipe.ingredients.map((i, n) => {
          const it = ITEM_MAP[i.item];
          return (
            <View key={i.item} style={[row, styles.lineRow, n === 0 && { borderTopWidth: 0 }]}>
              <Text style={[styles.body, txt, { flex: 1 }]}>{it.name[lang]}</Text>
              <Text style={styles.small}>{num(Math.round(i.qty * scale * 100) / 100, lang)} {UNIT[it.unit][lang]}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.section, txt]}>{t('steps', lang)}</Text>
      <View style={styles.card}>
        {recipe.steps[lang].map((s, i) => (
          <View key={i} style={[row, { gap: 10, marginBottom: 10 }]}>
            <Text style={styles.stepNum}>{num(i + 1, lang)}</Text>
            <Text style={[styles.body, txt, { flex: 1 }]}>{s}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function Onboarding({ initial, ctx, onDone, settingsMode }: {
  initial: Settings; ctx: Ctx; onDone: (s: Settings) => void; settingsMode?: boolean;
}) {
  const [s, setS] = useState<Settings>(initial);
  const lang = s.lang;
  const rtl = lang === 'ar';
  const row = { flexDirection: rtl ? ('row-reverse' as const) : ('row' as const) };
  const txt = { textAlign: rtl ? ('right' as const) : ('left' as const), writingDirection: rtl ? ('rtl' as const) : ('ltr' as const) };
  const toggle = <T extends string>(arr: T[], id: T) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const Chip = ({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {!settingsMode && (
        <>
          <Text style={[styles.hero, txt]}>{t('appName', lang)}</Text>
          <Text style={[styles.body, txt]}>{t('tagline', lang)}</Text>
        </>
      )}
      <Pressable onPress={() => setS({ ...s, lang: rtl ? 'en' : 'ar' })} style={[styles.action, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}>
        <Text style={styles.actionText}>{t('language', lang)}</Text>
      </Pressable>

      <View style={styles.group}>
        <Text style={[styles.section, txt, styles.groupTitle]}>{t('budget', lang)}</Text>
        <View style={[row, { alignItems: 'center', gap: 8 }]}>
          <TextInput
            value={String(s.budget)} keyboardType="numeric" style={[styles.input, txt]} accessibilityLabel={t('budget', lang)}
            onChangeText={(v) => setS({ ...s, budget: Math.max(0, parseInt(v.replace(/\D/g, ''), 10) || 0) })}
          />
          <Text style={styles.body}>{t('sar', lang)}</Text>
        </View>
        <Text style={[styles.section, txt]}>{t('store', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {STORES.map((st) => <Chip key={st.id} on={s.store === st.id} label={st.name[lang]} onPress={() => setS({ ...s, store: st.id })} />)}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.section, txt, styles.groupTitle]}>{t('people', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} on={s.people === n} label={num(n, lang)} onPress={() => setS({ ...s, people: n })} />)}
        </View>
        <Text style={[styles.section, txt]}>{t('days', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {[3, 4, 5, 6, 7].map((n) => <Chip key={n} on={s.days === n} label={num(n, lang)} onPress={() => setS({ ...s, days: n })} />)}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.section, txt, styles.groupTitle]}>{t('tools', lang)}</Text>
        <Text style={[styles.small, txt]}>{t('toolsHint', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {TOOLS.map((tool) => {
            const on = s.tools.includes(tool.id);
            return (
              <Pressable
                key={tool.id} onPress={() => setS({ ...s, tools: toggle(s.tools, tool.id) })}
                style={[styles.toolTile, row, on && styles.toolTileOn]}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={tool.name[lang]}
              >
                <Text style={styles.toolIcon}>{tool.icon}</Text>
                <Text style={[styles.toolName, txt, { flex: 1 }]}>{tool.name[lang]}</Text>
                <View style={[styles.box, styles.toolBox, on && styles.boxOn]}>{on && <Text style={[styles.boxTick, { fontSize: 12, lineHeight: 14 }]}>{'\u2713'}</Text>}</View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.section, txt, styles.groupTitle]}>{t('diet', lang)}</Text>
        <View style={[row, styles.wrap]}>
          <Chip on={s.diet === 'any'} label={t('any', lang)} onPress={() => setS({ ...s, diet: 'any' })} />
          <Chip on={s.diet === 'veg'} label={t('veg', lang)} onPress={() => setS({ ...s, diet: 'veg' })} />
        </View>
        <Text style={[styles.section, txt]}>{t('exclude', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {EXCLUDABLE.map((id) => (
            <Chip key={id} on={s.exclude.includes(id)} label={ITEM_MAP[id].name[lang]} onPress={() => setS({ ...s, exclude: toggle(s.exclude, id) })} />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.section, txt, styles.groupTitle]}>{t('pantryTitle', lang)}</Text>
        <Text style={[styles.small, txt]}>{t('pantryHint', lang)}</Text>
        <View style={[row, styles.wrap]}>
          {PANTRY_STAPLES.map((id) => (
            <Chip key={id} on={s.pantry.includes(id)} label={ITEM_MAP[id].name[lang]} onPress={() => setS({ ...s, pantry: toggle(s.pantry, id) })} />
          ))}
        </View>
      </View>

      <Pressable onPress={() => s.budget > 0 && onDone(s)} style={[styles.primary, s.budget <= 0 && { opacity: 0.4 }]} accessibilityRole="button" accessibilityState={{ disabled: s.budget <= 0 }}>
        <Text style={styles.primaryText}>{settingsMode ? t('save', lang) : t('makePlan', lang)}</Text>
      </Pressable>
      <Text style={[styles.small, txt, { marginTop: 12 }]}>{t('note', lang)}</Text>
      <Text style={[styles.small, txt]}>{t('legal', lang)}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: 560 },
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 6, backgroundColor: C.bg },
  homeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  homeIcon: { fontSize: 18, lineHeight: 22 },
  pill: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
  pillText: { fontFamily: F.bold, fontSize: 13 },
  bigNum: { fontFamily: F.display, fontSize: 34, color: C.ink, lineHeight: 46, letterSpacing: -0.5 },
  brand: { fontFamily: F.display, fontSize: 21, lineHeight: 32, color: C.ink },
  meter: { height: 14, backgroundColor: C.line, borderRadius: 7, overflow: 'hidden', borderWidth: 1, borderColor: '#BFC3B9' },
  pad: { padding: 16, gap: 10, paddingBottom: 32 },
  hero: { fontFamily: F.display, fontSize: 40, color: C.ink, lineHeight: 56 },
  h1: { fontFamily: F.display, fontSize: 26, color: C.ink, lineHeight: 38 },
  section: { fontFamily: F.bold, fontSize: 17, color: C.ink, marginTop: 14 },
  body: { fontFamily: F.body, fontSize: 16, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13, color: C.inkSoft },
  link: { fontFamily: F.medium, fontSize: 15, color: C.sumac, paddingVertical: 4 },
  action: { minHeight: 44, justifyContent: 'center' },
  actionText: { fontFamily: F.bold, fontSize: 14, color: C.sumac },
  tile: { width: 68, height: 68, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 0 },
  tileEmoji: { fontSize: 30, lineHeight: 36 },
  tileDay: { fontFamily: F.medium, fontSize: 11, color: C.ink },
  heroCard: { borderRadius: 22, padding: 20, gap: 4 },
  heroEmoji: { fontSize: 52, lineHeight: 64 },
  group: { backgroundColor: C.card, borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: C.line },
  groupTitle: { marginTop: 0, fontSize: 18 },
  toolTile: { flexBasis: '47%', flexGrow: 1, alignItems: 'center', gap: 6, padding: 10, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.bg, minHeight: 60 },
  toolBox: { width: 18, height: 18, borderRadius: 5 },
  toolTileOn: { borderColor: C.cardamom, backgroundColor: C.cardamomTint },
  toolIcon: { fontSize: 22 },
  toolName: { fontFamily: F.medium, fontSize: 13, color: C.ink },
  card: { backgroundColor: C.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: C.line },
  cardKept: { borderColor: C.cardamom, borderWidth: 1.5 },
  cardTitle: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  
  
  ghost: { borderWidth: 1, borderColor: C.ink, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, minHeight: 40, justifyContent: 'center' },
  ghostOn: { backgroundColor: C.ink },
  ghostText: { fontFamily: F.medium, fontSize: 14, color: C.ink, textAlign: 'center' },
  primary: { backgroundColor: C.ink, borderRadius: 16, paddingVertical: 16, minHeight: 52, alignItems: 'center', marginTop: 16 },
  primaryText: { fontFamily: F.bold, fontSize: 16, color: '#fff' },
  warn: { fontFamily: F.medium, fontSize: 14, color: C.sumac, backgroundColor: '#F6E3E5', padding: 12, borderRadius: 10 },
  warnBox: { backgroundColor: '#F6E3E5', padding: 14, borderRadius: 12, gap: 4 },
  warnTitle: { fontFamily: F.bold, fontSize: 15, color: C.sumac },
  warnBody: { fontFamily: F.body, fontSize: 14, color: C.ink },
  infoBox: { backgroundColor: C.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line, gap: 2 },
  aisle: { fontFamily: F.bold, fontSize: 15, color: C.cardamomDeep, marginBottom: 6 },
  lineRow: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.cardamom, borderColor: C.cardamom },
  boxTick: { color: '#fff', fontSize: 14, lineHeight: 16 },
  done: { textDecorationLine: 'line-through', color: C.inkSoft },
  tickArea: { flex: 1, alignItems: 'center', gap: 10, minHeight: 44 },
  priceButton: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingHorizontal: 8 },
  ownTag: { fontFamily: F.bold, color: C.cardamomDeep },
  editor: { backgroundColor: C.bg, borderRadius: 12, padding: 12, gap: 8, marginBottom: 8 },
  price: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  totalRow: { justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 },
  tagMissing: { borderColor: C.sumac, color: C.sumac },
  tag: { fontFamily: F.medium, fontSize: 12, color: C.ink, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden' },
  stepNum: { fontFamily: F.display, fontSize: 16, color: C.sumac, width: 24 },
  input: { fontFamily: F.bold, fontSize: 22, color: C.ink, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, minWidth: 110 },
  wrap: { flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.ink, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.card },
  chipOn: { backgroundColor: C.ink },
  chipText: { fontFamily: F.medium, fontSize: 15, color: C.ink },
  footer: { gap: 12, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
  footerMain: { flex: 1, marginTop: 0 },
  footerAlt: { minHeight: 52, paddingHorizontal: 8, justifyContent: 'center' },
  tabs: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabInner: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 6, borderRadius: 16, gap: 1, minWidth: 80 },
  tabInnerOn: { backgroundColor: C.bg },
  tabIcon: { fontSize: 20, lineHeight: 24 },
  tabText: { fontFamily: F.medium, fontSize: 15, color: C.inkSoft },
  tabOn: { color: C.ink, fontFamily: F.bold },
  
});
