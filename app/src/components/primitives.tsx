// primitives.tsx — fitsheet shared UI, drawn the way Stylesheet's Soft style draws it (src/sheet.css
// in gemivnet/stylesheet): 44px controls, pill buttons, 20px cards. Colors come from useTheme().

import React from 'react';
import { Platform, Pressable, Switch, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Control, FontSize, PHONE, Radius, Space, font, tnum, useTheme, type FontWeight, type Theme } from '../theme';
import { Icon, type IconName } from './Icon';

type Macro = 'pro' | 'carb' | 'fat';
const macroColor = (t: Theme, v: Macro) => ({ pro: t.dataViolet, carb: t.dataTeal, fat: t.dataBlue })[v];

// ── Themed text, optional tabular numerals ──────────────────────────────────
export function T({
  w = 400,
  size = FontSize.body,
  color,
  num,
  style,
  children,
  numberOfLines,
}: {
  w?: FontWeight;
  size?: number;
  color?: string;
  num?: boolean;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  numberOfLines?: number;
}) {
  const t = useTheme();
  return (
    <Text numberOfLines={numberOfLines} style={[font(w), { fontSize: size, color: color ?? t.ink }, num ? tnum : null, style]}>
      {children}
    </Text>
  );
}

// ── Card (ss-panel) ─────────────────────────────────────────────────────────
export function Card({
  children,
  style,
  pad,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  pad?: number;
  onPress?: () => void;
}) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const padding = pad ?? (width <= PHONE ? Space[4] : Space[5]);
  const body = (
    <View style={[{ backgroundColor: t.surface, borderRadius: Radius.card, borderWidth: 1, borderColor: t.line, padding }, t.shadowCard, style]}>
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => (pressed ? { opacity: 0.9 } : null)}>
      {body}
    </Pressable>
  );
}

/** A card or section title (ss-panel-title). */
export function SectionLabel({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[font(600), { fontSize: FontSize.body, color: t.ink }, style]}>{children}</Text>;
}

/** The label above a field or a set of choices (ss-label). */
export function FieldLabel({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[font(500), { fontSize: FontSize.small, color: t.ink2, marginBottom: Space[1] }, style]}>{children}</Text>;
}

// ── Button (ss-btn) ─────────────────────────────────────────────────────────
type ButtonVariant = 'primary' | 'soft' | 'success' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export function Button({
  children,
  variant = 'primary',
  icon,
  size = 'md',
  full,
  style,
  onPress,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  icon?: IconName;
  size?: ButtonSize;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const t = useTheme();
  const quiet = { bg: t.surface, edge: t.lineStrong, fg: t.ink, mark: t.ink };
  const v = {
    primary: { bg: t.accent, edge: t.accent, fg: t.onAccent, mark: t.onAccent },
    soft: quiet,
    success: { ...quiet, mark: t.goodInk },
    ghost: { bg: 'transparent', edge: 'transparent', fg: t.ink2, mark: t.ink2 },
    danger: { bg: t.surface, edge: t.badInk, fg: t.badInk, mark: t.badInk },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Space[2],
          minHeight: Control,
          paddingVertical: Space[2],
          paddingHorizontal: full ? Space[3] : size === 'sm' ? 14 : 20, // ss-btn's own side padding in Soft
          borderRadius: Radius.full,
          borderWidth: 1,
          borderColor: v.edge,
          backgroundColor: v.bg,
          alignSelf: full ? 'stretch' : 'flex-start',
          width: full ? '100%' : undefined,
        },
        pressed ? { opacity: 0.85 } : null,
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={v.mark} /> : null}
      <Text style={[font(700), { fontSize: size === 'sm' ? FontSize.small : FontSize.body, color: v.fg, textAlign: 'center', flexShrink: 1 }]}>
        {children}
      </Text>
    </Pressable>
  );
}

/** A button that is only an icon (ss-btn-icon). */
export function IconButton({
  icon,
  onPress,
  variant = 'quiet',
  size = Control,
  disabled,
  style,
}: {
  icon: IconName;
  onPress?: () => void;
  variant?: 'quiet' | 'primary';
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: Radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: primary ? t.accent : t.lineStrong,
          backgroundColor: primary ? t.accent : t.surface,
        },
        disabled ? { opacity: 0.5 } : null,
        pressed ? { opacity: 0.85 } : null,
        style,
      ]}
    >
      <Icon name={icon} size={20} color={primary ? t.onAccent : t.ink} />
    </Pressable>
  );
}

/** Words you can press: a link, or a quiet action inside a line. Always 44px tall. */
export function LinkButton({
  children,
  onPress,
  tone = 'accent',
  size = FontSize.small,
  icon,
  disabled,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  tone?: 'accent' | 'muted' | 'bad';
  size?: number;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const color = { accent: t.accentInk, muted: t.ink2, bad: t.badInk }[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={[{ minHeight: Control, minWidth: Control, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space[1] }, style]}
    >
      {icon ? <Icon name={icon} size={16} color={color} /> : null}
      <Text style={[font(600), { fontSize: size, color }]}>{children}</Text>
    </Pressable>
  );
}

// ── Tag (ss-tag): a word that is not pressed. A tone means status, never a category. ──
export function Tag({ children, tone, icon }: { children: React.ReactNode; tone?: 'good' | 'warn' | 'bad'; icon?: IconName }) {
  const t = useTheme();
  const v = tone
    ? { good: { bg: t.goodSoft, fg: t.goodInk }, warn: { bg: t.warnSoft, fg: t.warnInk }, bad: { bg: t.badSoft, fg: t.badInk } }[tone]
    : { bg: t.surface, fg: t.ink2 };
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: Space[1],
        paddingVertical: 1,
        paddingHorizontal: Space[2],
        borderRadius: Radius.full,
        borderWidth: 1,
        borderColor: tone ? 'transparent' : t.line,
        backgroundColor: v.bg,
      }}
    >
      {icon ? <Icon name={icon} size={14} color={v.fg} /> : null}
      <Text style={[font(500), { fontSize: FontSize.small, color: v.fg }]}>{children}</Text>
    </View>
  );
}

// ── Chip (ss-chip): on or off ───────────────────────────────────────────────
export function Chip({
  children,
  active,
  icon,
  onPress,
  style,
}: {
  children: React.ReactNode;
  active?: boolean;
  icon?: IconName;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const fg = active ? t.accentInk : t.ink2;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: Space[1],
          minHeight: Control,
          minWidth: Control,
          paddingHorizontal: Space[3],
          borderRadius: Radius.full,
          borderWidth: 1,
          borderColor: active ? t.accentInk : t.lineStrong,
          backgroundColor: active ? t.accentSoft : t.surface,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text style={[font(active ? 600 : 500), { fontSize: FontSize.small, color: fg }]}>{children}</Text>
    </Pressable>
  );
}

// ── Segmented control (ss-seg) ──────────────────────────────────────────────
export function SegmentedControl({
  options,
  value,
  onChange,
  labels,
}: {
  options: string[];
  value: string;
  onChange?: (o: string) => void;
  /** Optional human-readable text per option value (the value stays the key). */
  labels?: Record<string, string>;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 2, padding: 2, backgroundColor: t.sunken, borderRadius: Radius.field, borderWidth: 1, borderColor: t.lineStrong }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange?.(o)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{
              flexGrow: 1,
              flexBasis: 0,
              minHeight: Control,
              paddingHorizontal: Space[1],
              borderRadius: Radius.field - 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? t.ink : 'transparent',
            }}
          >
            <Text style={[font(on ? 600 : 500), { fontSize: FontSize.small, color: on ? t.page : t.ink2, textAlign: 'center' }]}>{labels?.[o] ?? o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ── On/off switch ───────────────────────────────────────────────────────────
export function Toggle({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  const t = useTheme();
  // react-native-web paints the "on" thumb its own teal unless told otherwise
  const webOnly = Platform.OS === 'web' ? { activeThumbColor: t.surface } : null;
  return <Switch value={value} onValueChange={onValueChange} trackColor={{ false: t.lineStrong, true: t.accentInk }} thumbColor={t.surface} {...webOnly} />;
}

// ── Meter (ss-meter): a value against a limit; past the limit is orange, after a gap ──
export function ProgressBar({
  value,
  max,
  tone = 'accent',
  height = 12,
  showOver,
}: {
  value: number;
  max: number;
  tone?: 'accent' | 'success' | 'caution';
  height?: number;
  showOver?: boolean;
}) {
  const t = useTheme();
  const over = !!showOver && value > max;
  const fill = { accent: t.accentInk, success: t.goodInk, caution: t.warnInk }[tone];
  const pct = over ? max / value : Math.min(1, value / max);
  return (
    <View style={{ height, flexDirection: 'row', gap: 2, borderRadius: height / 2, backgroundColor: t.sunken, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}>
      <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: height / 2, backgroundColor: fill }} />
      {over ? <View style={{ flex: 1, height: '100%', borderRadius: height / 2, backgroundColor: t.dataOrange }} /> : null}
    </View>
  );
}

// ── Macro mini-bar + tag ────────────────────────────────────────────────────
export function MacroBar({ label, value, goal, varName }: { label: string; value: number; goal: number; varName: Macro }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: Space[1] }}>
        <T w={500} size={FontSize.small} color={t.ink2}>
          {label}
        </T>
        <T w={600} size={FontSize.small} num>
          {value}g
        </T>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: t.sunken, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        <View style={{ width: `${Math.min(100, (value / goal) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: macroColor(t, varName) }} />
      </View>
    </View>
  );
}

export function MacroChip({ label, grams, varName }: { label: string; grams: number; varName: Macro }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Space[1],
        paddingVertical: 1,
        paddingHorizontal: Space[2],
        borderRadius: Radius.full,
        borderWidth: 1,
        borderColor: t.line,
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: macroColor(t, varName) }} />
      <T num size={FontSize.tick} color={t.ink2}>
        {label} {grams}g
      </T>
    </View>
  );
}

// ── Food row (ss-rows) ──────────────────────────────────────────────────────
export interface FoodRowData {
  name: string;
  grams: number;
  kcal: number;
  macros: { label: string; grams: number; varName: Macro }[];
  eatingOut?: boolean;
}
export function FoodRow({ name, grams, kcal, macros, eatingOut, last }: FoodRowData & { last?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Space[3], paddingVertical: Space[3], borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Space[2], marginBottom: Space[1] }}>
          <T w={600} numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </T>
          {eatingOut ? <Tag>🍔 out</Tag> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: Space[1] }}>
          {macros.map((m) => (
            <MacroChip key={m.label} label={m.label[0]} grams={m.grams} varName={m.varName} />
          ))}
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T w={700} num>
          {kcal}
        </T>
        <T size={FontSize.small} num color={t.muted}>
          {grams} g
        </T>
      </View>
    </View>
  );
}

// ── Empty state (ss-empty) ──────────────────────────────────────────────────
export function EmptyState({
  icon = 'flame',
  title,
  body,
  cta,
  onPressCta,
}: {
  icon?: IconName;
  title: string;
  body: string;
  cta?: string;
  onPressCta?: () => void;
}) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: Space[2], paddingVertical: Space[5], paddingHorizontal: Space[4] }}>
      <Icon name={icon} size={32} color={t.muted} />
      <T w={600}>{title}</T>
      <T color={t.ink2} style={{ textAlign: 'center', maxWidth: 320, lineHeight: 22 }}>
        {body}
      </T>
      {cta ? (
        <Button variant="soft" icon="plus" onPress={onPressCta} style={{ alignSelf: 'center' }}>
          {cta}
        </Button>
      ) : null}
    </View>
  );
}

// ── Round icon button (date nav etc.) ───────────────────────────────────────
export function RoundBtn({ icon, onPress }: { icon: IconName; onPress?: () => void }) {
  return <IconButton icon={icon} onPress={onPress} />;
}
