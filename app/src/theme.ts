// theme.ts — the look comes from Stylesheet (gemivnet/stylesheet): coral accent, touch density.
// Every color, radius, shadow, space and type size is read from the package's tokens.json, the same
// file the web page's CSS is built from. Light and dark follow the device.

import React, { createContext, useContext } from 'react';
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import tokens from 'stylesheet/tokens.json';

export type ThemeMode = 'light' | 'dark';

const ACCENT = 'coral';

const px = (list: { name: string; value: string }[], name: string): number => parseInt(list.find((t) => t.name === name)!.value, 10);

function color(mode: ThemeMode, name: string): string {
  return tokens.color.tokens.find((t) => t.name === name)!.value[mode];
}
function shadow(mode: ThemeMode, name: string): ViewStyle {
  return { boxShadow: tokens.shadow.tokens.find((t) => t.name === name)!.value[mode] };
}
/** `percent` of `a` over `b`, both #rrggbb. React Native has no color-mix(). */
function mix(a: string, b: string, percent: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round((channel(a, i) * percent + channel(b, i) * (100 - percent)) / 100));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function build(mode: ThemeMode) {
  const c = (name: string) => color(mode, name);
  const surface = c('surface');
  const accentInk = c(`accent-ink-${ACCENT}`);
  return {
    mode,
    inHero: false,
    page: mix(accentInk, c('page'), 2.5), // the ground: the page with a trace of the accent
    surface,
    raised: mode === 'dark' ? mix(c('ink'), surface, 9) : surface, // every quiet button
    hero: c(`hero-${ACCENT}`), // fills the one hero card
    sunken: c('sunken'),
    line: c('line'), // decoration only
    lineStrong: c('line-strong'), // the edge of anything you can press or type in
    ink: c('ink'),
    ink2: c('ink-2'),
    muted: c('muted'),
    accent: c(`accent-${ACCENT}`), // fills the one primary button
    onAccent: c(`on-accent-${ACCENT}`),
    accentInk, // links, current tab, meters, checked boxes
    accentSoft: mix(accentInk, surface, 12),
    goodInk: c('good-ink'),
    goodSoft: c('good-soft'),
    warnInk: c('warn-ink'),
    warnSoft: c('warn-soft'),
    badInk: c('bad-ink'),
    badSoft: c('bad-soft'),
    // chart marks only
    dataBlue: c('data-blue'),
    dataOrange: c('data-orange'), // past a limit
    dataViolet: c('data-violet'),
    dataTeal: c('data-teal'),
    dataGreen: c('data-green'),
    dataPink: c('data-pink'),
    dataNeutral: c('data-neutral'),
    shadowControl: shadow(mode, 'shadow-control'), // quiet buttons
    shadowCard: shadow(mode, 'shadow-card'),
    shadowFloat: shadow(mode, 'shadow-float'), // only for things over the page
  };
}

export type Theme = ReturnType<typeof build>;

export const lightTheme: Theme = build('light');
export const darkTheme: Theme = build('dark');

/** Inside the hero card every part takes its colors from the hero fill (as .ss-hero does). */
function onHero(base: Theme): Theme {
  const fg = tokens.color.tokens.find((t) => t.name === `on-hero-${ACCENT}`)!.value[base.mode];
  const bg = base.hero;
  const soft = mix(fg, bg, 84);
  const raised = mix(fg, bg, 12);
  return {
    ...base,
    inHero: true,
    surface: bg,
    raised,
    sunken: mix(fg, bg, 18),
    line: mix(fg, bg, 25),
    lineStrong: soft,
    ink: fg,
    ink2: soft,
    muted: soft,
    accent: fg,
    onAccent: bg,
    accentInk: fg,
    accentSoft: raised,
    goodInk: fg,
    warnInk: fg,
    dataOrange: mix(fg, bg, 55), // past a limit: orange would vanish on coral; the words say it too
    shadowControl: {},
  };
}
const lightHero = onHero(lightTheme);
const darkHero = onHero(darkTheme);

/** Camera views and photos are not themed surfaces. */
export const Media = { bg: '#000', fg: '#fff', scrim: 'rgba(0,0,0,0.45)' } as const;

// ── Type ───────────────────────────────────────────────────────────────────
// The device's own font. Native uses it by default; web needs the stack named.
export const fontFamily: string | undefined = Platform.OS === 'web' ? tokens.type.families.sans : undefined;

export type FontWeight = 400 | 500 | 600 | 700;
/** Style for one of the four weights, for places that draw their own text (inputs, SVG). */
export const font = (w: FontWeight): TextStyle => ({ fontFamily, fontWeight: `${w}` });

const typeStyles = tokens.type.groups.flatMap((g) => g.styles);
const size = (name: string): number => parseInt(typeStyles.find((s) => s.name === name)!.fontSize, 10);
export const FontSize = {
  tick: size('text-tick'),
  small: size('text-small'),
  body: size('text-body'),
  lead: size('text-lead'),
  page: size('text-page'),
  stat: size('text-stat'),
  headline: size('text-headline'),
  heroPhone: 44, // text-hero on a phone (guide.md)
  hero: size('text-hero'),
} as const;

// ── Space, corners, control height ─────────────────────────────────────────
const sp = (n: number) => px(tokens.spacing.tokens, `space-${n}`);
export const Space = { 1: sp(1), 2: sp(2), 3: sp(3), 4: sp(4), 5: sp(5), 6: sp(6), 7: sp(7) } as const;
export const Radius = {
  box: px(tokens.radius.tokens, 'radius-sm'), // checkboxes and tags
  field: px(tokens.radius.tokens, 'radius-lg'), // controls and fields at touch size
  card: px(tokens.radius.tokens, 'radius-xl'),
  full: px(tokens.radius.tokens, 'radius-full'),
} as const;
export const Control = px(tokens.size.tokens, 'control-lg');
/** Under this width the phone sizes apply (bp-phone). */
export const PHONE = px(tokens.breakpoint.tokens, 'bp-phone');

// Tabular numerals — keeps figures from jittering as they animate.
export const tnum: TextStyle = { fontVariant: ['tabular-nums'] };

// ── Provider ───────────────────────────────────────────────────────────────
const ThemeCtx = createContext<Theme>(lightTheme);
export const useTheme = (): Theme => useContext(ThemeCtx);

export function ThemeProvider({ children, mode }: { children: React.ReactNode; mode?: ThemeMode }) {
  const sys = useColorScheme();
  const resolved: ThemeMode = mode ?? (sys === 'dark' ? 'dark' : 'light');
  const theme = resolved === 'dark' ? darkTheme : lightTheme;
  return React.createElement(ThemeCtx.Provider, { value: theme }, children);
}

/** Gives everything inside it the hero colors. Used by the Hero card only. */
export function HeroScope({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return React.createElement(ThemeCtx.Provider, { value: t.mode === 'dark' ? darkHero : lightHero }, children);
}
