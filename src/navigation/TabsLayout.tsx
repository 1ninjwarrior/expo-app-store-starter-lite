import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { kvGet } from '../db';
import { fonts, useTheme } from '../ui';

// Native tabs (UITabBarController on iOS). Add a tab: a file in src/app/(tabs)/ + a Trigger here.
export function TabsLayout() {
  const t = useTheme();
  if (!kvGet('onboarded')) return <Redirect href="/onboarding" />;
  return (
    <NativeTabs
      tintColor={t.primary}
      iconColor={{ default: t.faint, selected: t.primary }}
      labelStyle={{ default: { color: t.faint, fontFamily: fonts.semibold, fontSize: 11 }, selected: { color: t.primary, fontFamily: fonts.heavy, fontSize: 11 } }}
    >
      <NativeTabs.Trigger contentStyle={{ backgroundColor: t.bg }} name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger contentStyle={{ backgroundColor: t.bg }} name="me">
        <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person', selected: 'person.fill' }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
