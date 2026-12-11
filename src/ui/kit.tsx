// The shared UI kit. Import from 'src/ui' (i.e. '../../ui').

import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  Switch,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { fonts, radius, space, useTheme } from './theme';

export const haptic = () => Haptics.selectionAsync().catch(() => {});

// ---------- text ----------

type Variant = 'title' | 'display' | 'h2' | 'h3' | 'body' | 'strong' | 'sub' | 'small' | 'caption' | 'overline' | 'label';
const VARIANTS: Record<Variant, TextStyle> = {
  title: { fontFamily: fonts.display, fontSize: 32, letterSpacing: -0.6 },
  display: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.heavy, fontSize: 18 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  strong: { fontFamily: fonts.semibold, fontSize: 16 },
  sub: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: fonts.medium, fontSize: 13 },
  caption: { fontFamily: fonts.medium, fontSize: 12 },
  overline: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
  label: { fontFamily: fonts.bold, fontSize: 13 },
};

/**
 * A variant's lineHeight is for its own fontSize. When a style changes the size but not the lineHeight, keep the
 * variant's proportions; otherwise e.g. `<Text style={{ fontSize: 36 }}>` keeps body's 22 pt line and iOS clips the glyphs.
 */
function scaledLineHeight(v: Variant, style: TextProps['style']): TextStyle | null {
  const base = VARIANTS[v];
  if (!base.lineHeight || !base.fontSize) return null;
  const flat = StyleSheet.flatten(style);
  if (!flat?.fontSize || flat.lineHeight !== undefined || flat.fontSize === base.fontSize) return null;
  return { lineHeight: Math.round(flat.fontSize * (base.lineHeight / base.fontSize)) };
}

export function Text({ v = 'body', color, style, ...rest }: TextProps & { v?: Variant; color?: string }) {
  const t = useTheme();
  const c = color ?? (v === 'sub' ? t.sub : v === 'small' || v === 'caption' || v === 'overline' || v === 'label' ? t.faint : t.text);
  return <RNText {...rest} style={[VARIANTS[v], { color: c, fontVariant: ['tabular-nums'] }, style, scaledLineHeight(v, style)]} />;
}

// ---------- icons ----------

/** SF Symbol on iOS, Material Symbol on Android/web. */
export function Icon({ sf, md, size = 20, color, weight }: { sf: string; md?: string; size?: number; color?: string; weight?: SymbolViewProps['weight'] }) {
  const t = useTheme();
  const name = { ios: sf, android: md ?? 'circle', web: md ?? 'circle' } as SymbolViewProps['name'];
  return <SymbolView name={name} size={size} weight={weight ?? 'semibold'} tintColor={color ?? t.text} style={{ width: size, height: size }} />;
}

// ---------- buttons ----------

type ButtonKind = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  icon,
  style,
  small,
}: {
  title: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  /** SF Symbol name */
  icon?: string;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const t = useTheme();
  const bg = { primary: t.primary, secondary: t.card, soft: t.primarySoft, ghost: 'transparent', danger: 'transparent' }[kind];
  const fg = { primary: t.onPrimary, secondary: t.text, soft: t.onPrimarySoft, ghost: t.primary, danger: t.over }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={() => {
        haptic();
        onPress();
      }}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: small ? radius.pill : radius.lg,
          height: small ? 40 : kind === 'ghost' || kind === 'danger' ? 48 : 54,
          paddingHorizontal: small ? 14 : 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: small ? 6 : 8,
          borderWidth: kind === 'secondary' ? 1 : 0,
          borderColor: t.line,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon sf={icon} size={small ? 16 : 20} color={fg} weight="bold" /> : null}
      <RNText style={{ fontFamily: small ? fonts.bold : fonts.heavy, fontSize: small ? 14 : kind === 'ghost' || kind === 'danger' ? 16 : 19, color: fg }}>{title}</RNText>
    </Pressable>
  );
}

/** 44 px round icon button (header close/back, steppers…). */
export function CircleButton({
  icon,
  label,
  onPress,
  bg,
  color,
  border,
  size = 44,
  iconSize = 18,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  bg?: string;
  color?: string;
  border?: boolean;
  size?: number;
  iconSize?: number;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptic();
        onPress();
      }}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg ?? t.card,
        borderWidth: border ? 1 : 0,
        borderColor: t.line,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon sf={icon} size={iconSize} color={color ?? t.text} weight="bold" />
    </Pressable>
  );
}

/** Top bar for pushed/modal screens: round close/back on the left, optional centred title, optional right slot. */
export function TopBar({ back, title, subtitle, right, close }: { back?: boolean; close?: boolean; title?: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.sm, minHeight: 60 }}>
      {back || close ? (
        <CircleButton icon={close ? 'xmark' : 'chevron.left'} label={close ? 'Close' : 'Back'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      ) : (
        <View style={{ width: 44 }} />
      )}
      {title ? (
        <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: space.sm }}>
          <Text v="h3" style={{ fontSize: 17, fontFamily: fonts.bold }} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text v="small" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={{ minWidth: 44, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

// ---------- containers ----------

export function Card({ children, style, onPress, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean }) {
  const t = useTheme();
  // no outline: the white panel on the porcelain ground plus a soft shadow is enough, and reads calmer than a box per block
  const base: ViewStyle = { backgroundColor: t.card, borderRadius: radius.card, padding: padded ? space.lg : 0, borderCurve: 'continuous', boxShadow: t.cardShadow };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

/**
 * The one section-header style: a short title with optional muted detail and an optional action on the right.
 * Sits on the ground (not inside a card), 16 px in from the screen edge when `inset`.
 */
export function SectionHeader({ title, detail, action, inset }: { title: string; detail?: string; action?: ReactNode; inset?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.sm, paddingHorizontal: inset ? space.lg : 0, minHeight: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexShrink: 1 }}>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.heavy, fontSize: 17 }} numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: t.faint }} numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

/** A thin rounded progress bar; `frac` is clamped to 0…1. */
export function ProgressBar({ frac, color, height = 6, track }: { frac: number; color: string; height?: number; track?: string }) {
  const t = useTheme();
  const f = Number.isFinite(frac) ? Math.max(0, Math.min(1, frac)) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track ?? t.track, overflow: 'hidden' }}>
      {f > 0 ? <View style={{ width: `${f * 100}%`, height: '100%', borderRadius: height / 2, backgroundColor: color }} /> : null}
    </View>
  );
}

/** Label / value / muted note, for a tidy row of up to three stats (give each `flex: 1`). */
export function Stat({ label, value, note, color }: { label: string; value: string; note?: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }} accessible accessibilityLabel={`${label}: ${value}${note ? `, ${note}` : ''}`}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: t.faint }} numberOfLines={1}>
        {label}
      </Text>
      <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 20, lineHeight: 26, color: color ?? t.text }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {note ? (
        <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: t.sub }} numberOfLines={1}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

export function Row({ children, style, gap = space.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.line }} />;
}

/** Tile with an emoji (entries, recents, results). */
export function EmojiTile({ emoji, size = 44, bg }: { emoji: string; size?: number; bg?: string }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg ?? t.tint, alignItems: 'center', justifyContent: 'center' }}>
      <RNText style={{ fontSize: size * 0.5 }}>{emoji}</RNText>
    </View>
  );
}

export function Notice({ children, tone = 'warn', icon }: { children: ReactNode; tone?: 'warn' | 'good' | 'over'; icon?: string }) {
  const t = useTheme();
  const bg = tone === 'warn' ? t.warnSoft : tone === 'good' ? t.primarySoft : t.overSoft;
  const fg = tone === 'warn' ? t.warnText : tone === 'good' ? t.onPrimarySoft : t.text;
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 14,
        padding: 12,
        flexDirection: 'row',
        gap: 8,
        alignItems: 'flex-start',
        borderWidth: tone === 'warn' ? 1 : 0,
        borderStyle: 'dashed',
        borderColor: t.warnLine,
      }}
    >
      {icon ? (
        <View style={{ paddingTop: 1 }}>
          <Icon sf={icon} size={15} color={fg} />
        </View>
      ) : null}
      <RNText style={{ flex: 1, fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19, color: fg }}>{children}</RNText>
    </View>
  );
}

export function Empty({ emoji, title, body, children }: { emoji: string; title: string; body?: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 26, paddingHorizontal: 10, gap: 10 }}>
      <RNText style={{ fontSize: 40 }}>{emoji}</RNText>
      <Text v="display" style={{ fontSize: 22, textAlign: 'center' }}>
        {title}
      </Text>
      {body ? (
        <Text v="sub" style={{ textAlign: 'center', maxWidth: 280 }}>
          {body}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
      <ActivityIndicator color={t.primary} />
      {label ? <Text v="sub">{label}</Text> : null}
    </View>
  );
}

// ---------- inputs ----------

export function Field({ label, style, ...rest }: TextInputProps & { label?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      {label ? <Text v="caption" style={{ fontFamily: fonts.bold }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={t.faint}
        {...rest}
        style={[
          { backgroundColor: t.card, color: t.text, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, fontFamily: fonts.medium, borderWidth: 1, borderColor: t.line },
          rest.multiline ? { minHeight: 100, textAlignVertical: 'top' } : null,
          style,
        ]}
      />
    </View>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={() => {
        haptic();
        onPress?.();
      }}
      style={({ pressed }) => ({
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? t.ink : t.card,
        borderWidth: 1,
        borderColor: selected ? t.ink : t.line,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon ? <Icon sf={icon} size={14} color={selected ? t.onInk : t.text} /> : null}
      <RNText style={{ fontFamily: fonts.semibold, fontSize: 14, color: selected ? t.onInk : t.sub }}>{label}</RNText>
    </Pressable>
  );
}

/** iOS-style segmented control (Servings | Grams, US | Metric). */
export function Segmented<T extends string>({ options, value, onChange, stretch }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; stretch?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', padding: 3, borderRadius: 12, backgroundColor: t.tint, alignSelf: stretch ? 'stretch' : 'flex-start' }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptic();
              onChange(o.id);
            }}
            style={{
              flex: stretch ? 1 : undefined,
              minHeight: 34,
              paddingHorizontal: 14,
              borderRadius: 9,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? t.card : 'transparent',
              boxShadow: on ? '0 1px 3px rgba(0,0,0,0.08)' : undefined,
            }}
          >
            <RNText style={{ fontFamily: fonts.bold, fontSize: 13.5, color: on ? t.text : t.sub }}>{o.label}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** − [ 1.5 servings ] + */
export function Stepper({ value, onChange, step = 0.5, min = 0.25, max = 99, caption, format }: { value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number; caption?: string; format?: (n: number) => string }) {
  return (
    <Row gap={14}>
      <CircleButton icon="minus" label="Less" border onPress={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))} />
      <View style={{ minWidth: 64, alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 38 }}>{format ? format(value) : fmtAmount(value)}</Text>
        {caption ? <Text v="caption">{caption}</Text> : null}
      </View>
      <CircleButton icon="plus" label="More" border onPress={() => onChange(Math.min(max, Math.round((value + step) * 100) / 100))} />
    </Row>
  );
}

export const fmtAmount = (n: number) => String(Math.round(n * 100) / 100);

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text v="strong" style={{ fontSize: 15 }}>
        {label}
      </Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: t.primary, false: t.track }} accessibilityLabel={label} />
    </Row>
  );
}
