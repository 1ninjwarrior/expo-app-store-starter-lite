// The Me tab: account (sign out, delete account), preferences, help & legal.

import { ActionSheetIOS, Alert, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '../../db';
import { getAppearance, setAppearance, Text, useTheme, type Appearance } from '../../ui';
import { AccountSection, HelpSection } from '../account/AccountSection';
import { Group, SettingRow } from './settingsRows';

const APPEARANCE_LABEL: Record<Appearance, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export function MeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const appearance = useQuery(['kv'], getAppearance);

  const pickAppearance = () => {
    const options: Appearance[] = ['system', 'light', 'dark'];
    const labels = options.map((o) => APPEARANCE_LABEL[o]);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: [...labels, 'Cancel'], cancelButtonIndex: 3, title: 'Appearance' }, (i) => {
        if (i < 3) setAppearance(options[i]);
      });
    } else {
      Alert.alert('Appearance', undefined, [...options.map((o) => ({ text: APPEARANCE_LABEL[o], onPress: () => setAppearance(o) })), { text: 'Cancel', style: 'cancel' as const }]);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120, gap: 24 }}>
        <Text v="title" accessibilityRole="header">
          Me
        </Text>

        <AccountSection />

        <Group title="Preferences">
          <SettingRow label="Appearance" value={APPEARANCE_LABEL[appearance]} accessibilityLabel={`Appearance: ${APPEARANCE_LABEL[appearance]}`} onPress={pickAppearance} />
        </Group>

        <HelpSection />
      </ScrollView>
      {/* keep scrolled content from running under the clock and battery */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: t.bg }} />
    </View>
  );
}
