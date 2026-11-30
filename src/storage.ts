import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Plan, Settings } from './types';
import { DEFAULT_TOOLS } from './data/tools';

const KEY = 'wajbati.v1';
export interface Saved {
  settings: Settings | null;
  plan: Plan | null;
  /** Item ids ticked off on the grocery list for the current plan. */
  checked: string[];
}

/** Fill fields added after v1 so older saves keep working. */
function migrate(raw: { settings?: Partial<Settings> | null; plan?: Partial<Plan> | null; checked?: string[] }): Saved {
  const s = raw.settings;
  const settings = s ? ({ days: 7, exclude: [], pantry: [], tools: DEFAULT_TOOLS, myPrices: {}, ...s } as Settings) : null;
  const plan = raw.plan ? ({ locked: [], ...raw.plan } as Plan) : null;
  return { settings, plan, checked: raw.checked ?? [] };
}

export async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch {}
  return { settings: null, plan: null, checked: [] };
}
export async function save(s: Saved) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}
