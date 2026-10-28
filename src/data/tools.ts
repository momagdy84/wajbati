import type { Bilingual, Tool } from '../types';

export const TOOLS: { id: Tool; icon: string; name: Bilingual }[] = [
  { id: 'stove', icon: '\u{1F373}', name: { ar: 'الموقد', en: 'Stove' } },
  { id: 'oven', icon: '\u{1F525}', name: { ar: 'الفرن أو الشواية', en: 'Oven or grill' } },
  { id: 'pressure', icon: '\u{1F372}', name: { ar: 'قدر الضغط', en: 'Pressure cooker' } },
  { id: 'airfryer', icon: '\u{1F35F}', name: { ar: 'القلاية الهوائية', en: 'Air fryer' } },
  { id: 'ricecooker', icon: '\u{1F35A}', name: { ar: 'طباخ الأرز', en: 'Rice cooker' } },
  { id: 'blender', icon: '\u{1F964}', name: { ar: 'الخلاط أو محضّر الطعام', en: 'Blender or food processor' } },
];
export const TOOL_MAP = Object.fromEntries(TOOLS.map((x) => [x.id, x])) as Record<Tool, (typeof TOOLS)[number]>;

/** Most homes have a stove and an oven. */
export const DEFAULT_TOOLS: Tool[] = ['stove', 'oven'];
