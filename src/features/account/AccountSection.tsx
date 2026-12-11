// Me → Account (sign in / sign out / delete account) and Me → Help (support, legal, version).

import * as Application from 'expo-application';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { siteBase } from '../../api/client';
import { deleteAccount, signOut, useAuth } from '../../auth/session';
import { accountsEnabled } from '../../auth/supabase';
import { APP } from '../../config';
import { fonts, Row, Text, toast, useTheme } from '../../ui';
import { Group, SettingRow } from '../me/settingsRows';

export function AccountSection() {
  const t = useTheme();
  const session = useAuth((s) => s.session);
  const [busy, setBusy] = useState(false);
  if (!accountsEnabled) return null;

  if (!session) {
    return (
      <Group title="Account">
        <SettingRow icon="person.crop.circle" accent label="Sign in or create a free account" onPress={() => router.push('/sign-in')} />
      </Group>
    );
  }

  const email = session.user.email || 'Signed in with Apple';
  const confirmDelete = () =>
    Alert.alert('Delete your account?', 'This permanently deletes your account and everything stored with it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete account', style: 'destructive', onPress: runDelete },
    ]);
  const runDelete = async () => {
    setBusy(true);
    const err = await deleteAccount();
    setBusy(false);
    if (err) return Alert.alert('Couldn’t delete your account', err);
    await signOut().catch(() => {});
    toast('Your account was deleted');
  };

  return (
    <>
      <Group title="Account">
        <Row gap={12} style={{ paddingVertical: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 18, color: t.onPrimary }}>{(session.user.email?.[0] ?? 'A').toUpperCase()}</Text>
          </View>
          <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 16 }} numberOfLines={1}>
            {email}
          </Text>
        </Row>
      </Group>
      <Group>
        <SettingRow icon="rectangle.portrait.and.arrow.right" label="Sign out" onPress={() => signOut()} />
        <SettingRow icon="trash" label={busy ? 'Working…' : 'Delete account'} danger onPress={busy ? () => {} : confirmDelete} />
      </Group>
    </>
  );
}

export function HelpSection() {
  const support = process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim();
  const open = (path: string) => WebBrowser.openBrowserAsync(`${siteBase()}${path}`).catch(() => Linking.openURL(`${siteBase()}${path}`).catch(() => {}));
  const version = `${Application.nativeApplicationVersion ?? '1.0.0'} (${Application.nativeBuildVersion ?? 'dev'})`;
  const contact = () => (support ? Linking.openURL(`mailto:${support}?subject=${encodeURIComponent(`${APP.name} ${version}`)}`).catch(() => open('/support')) : open('/support'));
  return (
    <Group title="Help & legal">
      <SettingRow icon="envelope" label="Contact support" onPress={contact} />
      <SettingRow icon="hand.raised" label="Privacy policy" onPress={() => open('/privacy')} />
      <SettingRow icon="doc.text" label="Terms of use" onPress={() => open('/terms')} />
      <SettingRow label="Version" value={version} />
    </Group>
  );
}
