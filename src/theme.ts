/**
 * "Name your price" (2026-12-08, replaced Workshop's warm paper): charcoal and
 * safety orange on cool neutral greys, plus number-plate yellow. Archivo for
 * headings and prices, Barlow for body, Archivo Black for the wordmark only,
 * Barlow Semi Condensed for number plates only.
 *
 * Dark mode (added 2026-09-23, fill-vs-background contrast fixed same day):
 * `accent`/`primary`, `accentInk`/`tagInk` and `whatsapp` are deliberately
 * IDENTICAL in both palettes — vibrant/brand colors that read fine as a filled
 * background against paper OR charcoal, so there's nothing to invert. `header`
 * is NOT identical: it's a fill too (button/avatar/pill background, paired with
 * its own contrasting foreground, never text on the plain screen background),
 * but a dark charcoal fill needs to be LIGHTER than this theme's own near-black
 * background to still read as a distinct raised surface — using the exact same
 * value in both themes made every `header`-filled button/avatar/pill nearly
 * invisible in dark mode (only its white label text stayed visible, floating
 * with no boundary). Everything else (surfaces, text, borders, status colors)
 * flips normally. See `useColors()`.
 */

import { createContext, createElement, use, type ReactNode } from 'react';

import { useSettings } from '@/store/settings';

export type ColorPalette = Record<
  | 'background'
  | 'card'
  | 'cardImage'
  | 'header'
  | 'accent'
  | 'accentInk'
  | 'accentText'
  | 'primary'
  | 'ink'
  | 'muted'
  | 'placeholder'
  | 'navMuted'
  | 'border'
  | 'line'
  | 'importInk'
  | 'tagInk'
  | 'success'
  | 'danger'
  | 'whatsapp'
  | 'plate',
  string
>;

const LightColors: ColorPalette = {
  background: '#ECEDEA',
  card: '#FFFFFF',
  cardImage: '#E0E2DE',
  // The dominant fill color: primary buttons, active states, avatar/pill backgrounds.
  // Charcoal, not a hue — Workshop reads as bold hardware, not a colorful marketplace.
  // Always paired with its own light/accent foreground, so it doesn't need a dark variant.
  header: '#211D18',
  // The one accent. Used for both `accent` (tags, the wordmark's "Pa") and
  // `primary` (CTA emphasis, unread badges) on purpose — a single strong color,
  // not several competing ones. Vibrant enough to read on both a light paper and
  // a dark charcoal background, so it doesn't need a dark variant either.
  accent: '#FF6A00',
  accentInk: '#211D18',
  // Orange for words on a light surface: the fill orange is too pale to read there.
  accentText: '#A84300',
  primary: '#FF6A00',
  ink: '#211D18',
  muted: '#5A5C57',
  // As light as it can go and still be readable (4.5:1) on both `card` and `background`.
  placeholder: '#676A63',
  navMuted: '#5A5C57',
  border: '#D6D8D3',
  // Outline of an unselected choice: visible, but quieter than the ink of a selected one.
  line: '#B9BCB5',
  // Origin ink for imports — needs more contrast than the accent alone gives on a light surface.
  importInk: '#8C4B14',
  tagInk: '#211D18',
  // A muted workshop green — "in stock" label energy, not a generic system green.
  success: '#33703F',
  danger: '#B23A2E',
  whatsapp: '#25D366',
  plate: '#FFC91F',
};

const DarkColors: ColorPalette = {
  background: '#141513',
  card: '#20221F',
  cardImage: '#2A2C29',
  // NOT the same value as light mode, on purpose: `header` fills buttons/avatars/
  // pills that need to read as a distinct raised surface. In light mode a dark
  // charcoal fill pops against the light background; the identical value
  // against this theme's near-black background would have almost no contrast,
  // making the button's shape disappear (only its white text stays visible,
  // floating with no boundary) — the exact "invisible button" bug this fixes.
  header: '#3B3E39',
  accent: '#FF6A00',
  accentInk: '#211D18',
  accentText: '#FF6A00',
  primary: '#FF6A00',
  ink: '#F1F2F0',
  muted: '#ABAEA7',
  placeholder: '#90938B',
  navMuted: '#ABAEA7',
  border: '#343731',
  line: '#4A4D47',
  importInk: '#E0A15C',
  tagInk: '#211D18',
  success: '#5FA86C',
  danger: '#E8766A',
  whatsapp: '#25D366',
  plate: '#FFC91F',
};

// A static fallback for anything read outside a component (rare) — always light.
// Every screen/component should use `useColors()` instead so it actually reacts
// to the theme setting.
export const Colors = LightColors;

// True inside <ForceDarkColors>: that part of the screen is always dark,
// whatever the theme setting (the first-launch welcome screen).
const ForceDarkContext = createContext(false);

/** Everything inside uses the dark palette, whatever the user's theme setting. */
export function ForceDarkColors({ children }: { children: ReactNode }) {
  return createElement(ForceDarkContext, { value: true }, children);
}

/** The live color palette for the current theme setting — reactive, re-renders on toggle. */
export function useColors(): ColorPalette {
  const { themeMode } = useSettings();
  const forceDark = use(ForceDarkContext);
  return forceDark || themeMode === 'dark' ? DarkColors : LightColors;
}

export const Fonts = {
  // Reserved for the wordmark alone — see components/logo.tsx.
  display: 'ArchivoBlack_400Regular',
  // Headings and prices: big, plain and heavy, so a price reads at arm's length.
  headingMedium: 'Archivo_600SemiBold',
  headingSemiBold: 'Archivo_700Bold',
  headingBold: 'Archivo_800ExtraBold',
  // Number plates only (components/number-plate.tsx).
  plate: 'BarlowSemiCondensed_700Bold',
  // Body text stays Barlow — reads well at small sizes, and keeps one font
  // doing headings/emphasis and a different one carrying paragraph-length text,
  // rather than one face for everything.
  bodyRegular: 'Barlow_400Regular',
  bodyMedium: 'Barlow_500Medium',
  bodyBold: 'Barlow_700Bold',
} as const;

// Six sizes, nothing in between (the price on Home and offer cards is the one exception).
export const Type = {
  caption: 12,
  small: 13,
  body: 15,
  title: 18,
  heading: 24,
  display: 30,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

// Sharper than Market Bright's squircles — toolbox-label corners, not pebbles.
export const Radii = {
  sm: 4,
  chip: 8,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

// Tinted with the brand ink rather than pure black, so elevation stays warm
// instead of looking like a generic default shadow. Same in both themes — a
// black-tinted shadow reads fine on a dark surface too, just less visible,
// which is the correct behavior (elevation matters less once the backdrop
// itself is already dark).
export const Shadows = {
  sm: {
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  // Bottom sheets sit flush with the screen edge, so the shadow lifts
  // upward instead of down.
  sheet: {
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;
