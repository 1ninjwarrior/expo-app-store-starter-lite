// Me screen building blocks, iOS-settings style: a section header, one rounded group, simple rows with hairlines.

import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { fonts, haptic, Icon, Row, Text, useTheme } from '../../ui';

/** "GOALS" header + a rounded group; hairlines go between the rows. `footer` is muted text under the group. */
export function Group({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  if (!rows.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {title ? (
        <Text v="overline" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>
          {title}
        </Text>
      ) : null}
      <View style={{ backgroundColor: t.card, borderRadius: 16, borderCurve: 'continuous', paddingHorizontal: 16 }}>
        {rows.map((r, i) => (
          <View key={r.key ?? i}>
            {i > 0 ? <View style={{ height: 1, backgroundColor: t.line }} /> : null}
            {r}
          </View>
        ))}
      </View>
      {footer ? (
        <Text v="small" style={{ paddingHorizontal: 4, lineHeight: 18 }}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

/** Label on the left, value + chevron on the right. `danger` rows are red with no chevron. */
export function SettingRow({
  icon,
  label,
  sub,
  value,
  onPress,
  danger,
  accent,
  right,
  accessibilityLabel,
}: {
  icon?: string;
  label: string;
  sub?: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  /** primary-coloured label (the one call to action in a group) */
  accent?: boolean;
  right?: ReactNode;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const color = danger ? t.over : accent ? t.primary : t.text;
  const body = (
    <>
      {icon ? <Icon sf={icon} size={18} color={danger ? t.over : accent ? t.primary : t.sub} /> : null}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontFamily: accent ? fonts.bold : fonts.semibold, fontSize: 16, color }}>{label}</Text>
        {sub ? <Text v="small">{sub}</Text> : null}
      </View>
      {right}
      {value ? (
        <Text v="sub" numberOfLines={1} style={{ maxWidth: '55%', textAlign: 'right' }}>
          {value}
        </Text>
      ) : null}
      {onPress && !danger ? <Icon sf="chevron.right" size={13} color={t.faint} /> : null}
    </>
  );
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, minHeight: 52, paddingVertical: 12 };
  if (!onPress) return <Row style={style}>{body}</Row>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [label, sub, value].filter(Boolean).join(', ')}
      onPress={() => {
        haptic();
        onPress();
      }}
      style={({ pressed }) => [style, { opacity: pressed ? 0.6 : 1 }]}
    >
      {body}
    </Pressable>
  );
}
