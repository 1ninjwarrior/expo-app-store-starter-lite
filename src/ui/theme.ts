// The app's look: a cool porcelain ground, white panels, dark ink and one green accent (swap `primary` for your brand).
// Archivo for headings, Figtree for UI (loaded in src/navigation/RootLayout.tsx). Light + dark palettes.

import { useColorScheme } from 'react-native';
import { kvGet, notify, useQuery, kvSet } from '../db';

export type Palette = {
  dark: boolean;
  bg: string;
  card: string;
  /** emoji tiles, segmented-control track, quiet buttons */
  tint: string;
  /** progress track behind bars/ring */
  track: string;
  /** hairline around cards so they stand off the ground */
  cardBorder: string;
  cardShadow: string;
  text: string;
  sub: string;
  faint: string;
  line: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  /** selected chip (ink) */
  ink: string;
  onInk: string;
  over: string;
  overSoft: string;
  warnSoft: string;
  warnText: string;
  warnLine: string;
  scrim: string;
};

const light: Palette = {
  dark: false,
  bg: '#F4F6F2',
  card: '#FFFFFF',
  tint: '#E8EEE7',
  track: '#E4EAE3',
  cardBorder: '#DEE3DC',
  cardShadow: '0 1px 2px rgba(28, 33, 30, 0.05)',
  text: '#1C211E',
  sub: '#4E5A53',
  faint: '#66736A',
  line: '#DEE3DC',
  primary: '#17784B',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDF0E4',
  onPrimarySoft: '#0F5A37',
  ink: '#1C211E',
  onInk: '#F4F6F2',
  over: '#B23158',
  overSoft: '#F8E1E8',
  warnSoft: '#FFF3CF',
  warnText: '#6E4300',
  warnLine: '#D9A12E',
  scrim: 'rgba(20,26,23,0.40)',
};

const dark: Palette = {
  dark: true,
  // neutral near-black (iOS system greys), green only as the accent
  bg: '#0B0B0C',
  card: '#1C1C1E',
  tint: '#2A2A2D',
  track: '#2C2C2E',
  cardBorder: '#26262A',
  cardShadow: '0 1px 2px rgba(0, 0, 0, 0.3)',
  text: '#F5F5F7',
  sub: '#B4B4BA',
  faint: '#8E8E93',
  line: '#2C2C2E',
  primary: '#4FD08F',
  onPrimary: '#06200F',
  primarySoft: '#1B2E23',
  onPrimarySoft: '#86E0A8',
  ink: '#F5F5F7',
  onInk: '#0B0B0C',
  over: '#FF7A9C',
  overSoft: '#431B27',
  warnSoft: '#3A2F0C',
  warnText: '#FFD470',
  warnLine: '#A07A18',
  scrim: 'rgba(0,0,0,0.55)',
};

// ---------- appearance preference ----------

export type Appearance = 'system' | 'light' | 'dark';

export function getAppearance(): Appearance {
  const v = kvGet('appearance');
  return v === 'light' || v === 'dark' ? v : 'system';
}

export function setAppearance(a: Appearance) {
  kvSet('appearance', a);
  notify('kv');
}

export function useTheme(): Palette {
  const system = useColorScheme();
  const pref = useQuery(['kv'], getAppearance);
  const mode = pref === 'system' ? system : pref;
  return mode === 'dark' ? dark : light;
}

// ---------- type ----------

/** Custom fonts are one family per weight in React Native (fontWeight doesn't pick them). */
export const fonts = {
  display: 'Archivo_800ExtraBold',
  displayHeavy: 'Archivo_900Black',
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  heavy: 'Figtree_800ExtraBold',
};

export const radius = { sm: 8, md: 14, lg: 16, card: 22, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
