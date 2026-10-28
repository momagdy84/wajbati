import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { ReemKufi_700Bold } from '@expo-google-fonts/reem-kufi';

import type { Plan, Recipe, Settings } from './src/types';
import { C, F } from './src/theme';
import { t, num, money, DAYS, UNIT } from './src/i18n';
import { AISLES, ITEM_MAP, STORES } from './src/data/items';
import { RECIPE_MAP } from './src/data/recipes';
import { buildList, makePlan, swapMeal } from './src/planner';
import { load, save } from './src/storage';

const DEFAULTS: Settings = { lang: 'ar', budget: 300, store: 'lulu', people: 4, diet: 'any' };
type Tab = 'plan' | 'list' | 'settings';

export default function App() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, ReemKufi_700Bold,
  });
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [tab, setTab] = useState<Tab>('plan');
  const [open, setOpen] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    load().then((s) => {
      setSettings(s.settings);
      if (s.settings && s.plan) {
        setPlan(s.plan);
        setOver(buildList(s.plan.recipeIds, s.settings.people, s.settings.store).total > s.settings.budget);
      }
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

  const persist = (s: Settings | null, p: Plan | null) => save({ settings: s, plan: p });

  const create = (s: Settings, seed = (plan?.seed ?? 0) + 1) => {
    const res = makePlan(s, seed);
    setSettings(s); setPlan(res.plan); setOver(res.overBudget); setTab('plan'); setOpen(null);
    persist(s, res.plan);
  };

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

  const list = buildList(plan.recipeIds, settings.people, settings.store);
  const recipe = open ? RECIPE_MAP[open] : null;

  return (
    <Screen>
      <Header settings={settings} total={list.total} ctx={ctx} over={over} />
      <View style={{ flex: 1 }}>
        {recipe ? (
          <RecipeView recipe={recipe} settings={settings} ctx={ctx} onBack={() => setOpen(null)} />
        ) : tab === 'plan' ? (
          <PlanView
            plan={plan} settings={settings} ctx={ctx} over={over}
            onOpen={setOpen}
            onSwap={(i) => { const r = swapMeal(settings, plan, i); setPlan(r.plan); setOver(r.overBudget); persist(settings, r.plan); }}
            onRedo={() => create(settings)}
          />
        ) : tab === 'list' ? (
          <ListView list={list} settings={settings} ctx={ctx} />
        ) : (
          <Onboarding initial={settings} ctx={ctx} settingsMode onDone={(s) => create(s)} />
        )}
      </View>
      {!recipe && (
        <View style={[styles.tabs, row]}>
          {(['plan', 'list', 'settings'] as Tab[]).map((k) => (
            <Pressable key={k} style={styles.tab} onPress={() => setTab(k)} accessibilityRole="tab">
              <Text style={[styles.tabText, tab === k && styles.tabOn]}>{t(k, lang)}</Text>
              {tab === k && <View style={styles.tabDot} />}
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
function Header({ settings, total, ctx, over }: { settings: Settings; total: number; ctx: Ctx; over: boolean }) {
  const { lang, row, txt } = ctx;
  const ratio = Math.min(total / settings.budget, 1);
  const color = over ? C.sumac : ratio > 0.85 ? C.saffron : C.cardamom;
  const left = settings.budget - total;
  return (
    <View style={styles.header}>
      <View style={[row, { justifyContent: 'space-between', alignItems: 'baseline' }]}>
        <Text style={[styles.brand, txt]}>{t('appName', lang)}</Text>
        <Text style={[styles.small, txt]}>{money(total, lang)} / {money(settings.budget, lang)}</Text>
      </View>
      <View style={[styles.meter, { flexDirection: ctx.rtl ? 'row-reverse' : 'row' }]}>
        <View style={{ width: `${ratio * 100}%`, backgroundColor: color, height: '100%', borderRadius: 6 }} />
      </View>
      <Text style={[styles.small, txt, { color }]}>
        {over ? `${t('over', lang)} ${money(-left, lang)}` : `${t('left', lang)} ${money(left, lang)}`}
      </Text>
    </View>
  );
}

function PlanView(p: {
  plan: Plan; settings: Settings; ctx: Ctx; over: boolean;
  onOpen: (id: string) => void; onSwap: (i: number) => void; onRedo: () => void;
}) {
  const { lang, row, txt } = p.ctx;
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      {p.over && <Text style={[styles.warn, txt]}>{t('overHint', lang)}</Text>}
      {p.plan.recipeIds.map((id, i) => {
        const r = RECIPE_MAP[id];
        return (
          <View key={id} style={[styles.card, row, { alignItems: 'center', gap: 12 }]}>
            <Text style={styles.dayChip}>{DAYS[lang][i]}</Text>
            <Pressable style={{ flex: 1 }} onPress={() => p.onOpen(id)}>
              <Text style={[styles.cardTitle, txt]}>{r.name[lang]}</Text>
              <Text style={[styles.small, txt]}>
                {num(r.minutes, lang)} {t('minutes', lang)} · {num(r.kcal, lang)} {t('kcal', lang)} · {num(r.protein, lang)}g {t('protein', lang)}
              </Text>
            </Pressable>
            <Pressable onPress={() => p.onSwap(i)} style={styles.ghost} accessibilityLabel={t('swap', lang)}>
              <Text style={styles.ghostText}>{t('swap', lang)}</Text>
            </Pressable>
          </View>
        );
      })}
      <Pressable onPress={p.onRedo} style={styles.primary}>
        <Text style={styles.primaryText}>{t('redo', lang)}</Text>
      </Pressable>
    </ScrollView>
  );
}

function ListView({ list, settings, ctx }: { list: ReturnType<typeof buildList>; settings: Settings; ctx: Ctx }) {
  const { lang, row, txt } = ctx;
  const store = STORES.find((s) => s.id === settings.store)!;
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={[styles.section, txt]}>{store.name[lang]}</Text>
      {AISLES.map((a) => {
        const lines = list.lines.filter((l) => l.item.aisle === a.id);
        if (!lines.length) return null;
        return (
          <View key={a.id} style={styles.card}>
            <Text style={[styles.aisle, txt]}>{a.name[lang]}</Text>
            {lines.map((l) => (
              <View key={l.item.id} style={[row, styles.lineRow]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.body, txt]}>{l.item.name[lang]}</Text>
                  <Text style={[styles.small, txt]}>
                    {num(l.qty, lang)} {UNIT[l.item.unit][lang]}
                    {l.item.source === 'estimate' ? ` · ${t('estimate', lang)}` : ''}
                  </Text>
                </View>
                <Text style={styles.price}>{money(l.cost, lang)}</Text>
              </View>
            ))}
          </View>
        );
      })}
      <View style={[row, styles.totalRow]}>
        <Text style={[styles.section, txt]}>{t('total', lang)}</Text>
        <Text style={styles.price}>{money(list.total, lang)}</Text>
      </View>
      <Text style={[styles.small, txt, { marginTop: 8 }]}>{t('note', lang)}</Text>
    </ScrollView>
  );
}

function RecipeView({ recipe, settings, ctx, onBack }: { recipe: Recipe; settings: Settings; ctx: Ctx; onBack: () => void }) {
  const { lang, row, txt } = ctx;
  const scale = settings.people / 4;
  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Pressable onPress={onBack}><Text style={[styles.link, txt]}>{t('back', lang)}</Text></Pressable>
      <Text style={[styles.h1, txt]}>{recipe.name[lang]}</Text>
      <Text style={[styles.small, txt]}>
        {num(recipe.minutes, lang)} {t('minutes', lang)} · {num(recipe.kcal, lang)} {t('kcal', lang)} · {num(recipe.protein, lang)}g {t('protein', lang)}
      </Text>
      <Text style={[styles.section, txt]}>{t('ingredients', lang)}</Text>
      <View style={styles.card}>
        {recipe.ingredients.map((i) => {
          const it = ITEM_MAP[i.item];
          return (
            <View key={i.item} style={[row, styles.lineRow]}>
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
  const Chip = ({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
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
      <Pressable onPress={() => setS({ ...s, lang: rtl ? 'en' : 'ar' })} style={{ alignSelf: rtl ? 'flex-end' : 'flex-start' }}>
        <Text style={styles.link}>{t('language', lang)}</Text>
      </Pressable>

      <Text style={[styles.section, txt]}>{t('budget', lang)}</Text>
      <View style={[row, { alignItems: 'center', gap: 8 }]}>
        <TextInput
          value={String(s.budget)} keyboardType="numeric" style={[styles.input, txt]}
          onChangeText={(v) => setS({ ...s, budget: Math.max(0, parseInt(v.replace(/\D/g, ''), 10) || 0) })}
        />
        <Text style={styles.body}>{t('sar', lang)}</Text>
      </View>

      <Text style={[styles.section, txt]}>{t('store', lang)}</Text>
      <View style={[row, styles.wrap]}>
        {STORES.map((st) => <Chip key={st.id} on={s.store === st.id} label={st.name[lang]} onPress={() => setS({ ...s, store: st.id })} />)}
      </View>

      <Text style={[styles.section, txt]}>{t('people', lang)}</Text>
      <View style={[row, styles.wrap]}>
        {[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} on={s.people === n} label={num(n, lang)} onPress={() => setS({ ...s, people: n })} />)}
      </View>

      <Text style={[styles.section, txt]}>{t('diet', lang)}</Text>
      <View style={[row, styles.wrap]}>
        <Chip on={s.diet === 'any'} label={t('any', lang)} onPress={() => setS({ ...s, diet: 'any' })} />
        <Chip on={s.diet === 'veg'} label={t('veg', lang)} onPress={() => setS({ ...s, diet: 'veg' })} />
      </View>

      <Pressable onPress={() => s.budget > 0 && onDone(s)} style={[styles.primary, s.budget <= 0 && { opacity: 0.4 }]}>
        <Text style={styles.primaryText}>{settingsMode ? t('save', lang) : t('makePlan', lang)}</Text>
      </Pressable>
      <Text style={[styles.small, txt, { marginTop: 12 }]}>{t('note', lang)}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: 560 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10, gap: 6, backgroundColor: C.bg },
  brand: { fontFamily: F.display, fontSize: 26, color: C.ink },
  meter: { height: 12, backgroundColor: C.line, borderRadius: 6, overflow: 'hidden' },
  pad: { padding: 16, gap: 10, paddingBottom: 32 },
  hero: { fontFamily: F.display, fontSize: 44, color: C.ink },
  h1: { fontFamily: F.display, fontSize: 30, color: C.ink },
  section: { fontFamily: F.bold, fontSize: 17, color: C.ink, marginTop: 14 },
  body: { fontFamily: F.body, fontSize: 16, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13, color: C.inkSoft },
  link: { fontFamily: F.medium, fontSize: 15, color: C.sumac, paddingVertical: 4 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line },
  cardTitle: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  dayChip: { fontFamily: F.medium, fontSize: 13, color: C.ink, backgroundColor: C.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, minWidth: 64, textAlign: 'center' },
  ghost: { borderWidth: 1, borderColor: C.ink, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  ghostText: { fontFamily: F.medium, fontSize: 14, color: C.ink },
  primary: { backgroundColor: C.ink, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  primaryText: { fontFamily: F.bold, fontSize: 16, color: '#fff' },
  warn: { fontFamily: F.medium, fontSize: 14, color: C.sumac, backgroundColor: '#F6E3E5', padding: 12, borderRadius: 10 },
  aisle: { fontFamily: F.bold, fontSize: 15, color: C.cardamom, marginBottom: 6 },
  lineRow: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  price: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  totalRow: { justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 },
  stepNum: { fontFamily: F.display, fontSize: 18, color: C.sumac, width: 22 },
  input: { fontFamily: F.bold, fontSize: 22, color: C.ink, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, minWidth: 110 },
  wrap: { flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.ink, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.card },
  chipOn: { backgroundColor: C.ink },
  chipText: { fontFamily: F.medium, fontSize: 15, color: C.ink },
  tabs: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 4 },
  tabText: { fontFamily: F.medium, fontSize: 15, color: C.inkSoft },
  tabOn: { color: C.ink, fontFamily: F.bold },
  tabDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.sumac },
});
