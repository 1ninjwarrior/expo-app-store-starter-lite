// The first tab. Your app goes here.

import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/session';
import { accountsEnabled } from '../../auth/supabase';
import { APP } from '../../config';
import { Button, Card, Text, useTheme } from '../../ui';

export function HomeScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const session = useAuth((s) => s.session);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 16, paddingHorizontal: 16, gap: 16 }}>
      <Text v="title" accessibilityRole="header">
        {APP.name}
      </Text>
      <Card style={{ gap: 10 }}>
        <Text v="strong">{session ? `Signed in as ${session.user.email ?? 'your Apple ID'}` : 'Not signed in'}</Text>
        <Text v="sub">Build your app here. Account, sign out and Delete account live in the Me tab.</Text>
        {accountsEnabled && !session ? <Button title="Sign in" onPress={() => router.push('/sign-in')} /> : null}
      </Card>
    </View>
  );
}
