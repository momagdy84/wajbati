import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Plan, Settings } from './types';

const KEY = 'wajbati.v1';
export interface Saved { settings: Settings | null; plan: Plan | null }

export async function load(): Promise<Saved> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {}
  return { settings: null, plan: null };
}
export async function save(s: Saved) {
  try { await AsyncStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}
