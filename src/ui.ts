import type { ProteinGroup } from './types';
import { C } from './theme';

/** A food tile stands in for a photo: a glyph on a soft tint of the palette. */
export const GROUP_STYLE: Record<ProteinGroup, { icon: string; tint: string }> = {
  chicken: { icon: '\u{1F357}', tint: C.saffronTint },
  lamb: { icon: '\u{1F356}', tint: '#F1D5D9' },
  beef: { icon: '\u{1F969}', tint: '#F1D5D9' },
  fish: { icon: '\u{1F41F}', tint: '#D6E4D9' },
  shrimp: { icon: '\u{1F990}', tint: '#F6E3E5' },
  egg: { icon: '\u{1F373}', tint: C.saffronTint },
  veg: { icon: '\u{1F96C}', tint: '#D6E4D9' },
};
