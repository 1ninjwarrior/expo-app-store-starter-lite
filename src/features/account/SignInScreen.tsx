// /sign-in (modal): Sign in with Apple, or email: we email a 6-digit code (supabase/templates/code.html) that's typed
// here. Closes itself once signed in.

import * as AppleAuthentication from 'expo-apple-authentication';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import { siteBase } from '../../api/client';
import { APP } from '../../config';
import { appleSignInAvailable, sendEmailSignIn, signInWithApple, useAuth, verifyEmailCode } from '../../auth/session';
import { Button, Divider, fonts, Icon, Notice, Row, Text, TopBar, useTheme } from '../../ui';

const REASONS: Record<string, string> = {
  // /sign-in?reason=<key> shows one of these instead of the default line
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function SignInScreen() {
  const t = useTheme();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const session = useAuth((s) => s.session);
  const [apple, setApple] = useState(false);
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'apple' | 'email' | 'code' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    appleSignInAvailable().then(setApple);
  }, []);
  // signed in -> done
  useEffect(() => {
    if (session) router.back();
  }, [session]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const i = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(i);
  }, [cooldown]);

  const send = async () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL.test(e)) return setError('That doesn’t look like an email address.');
    setBusy('email');
    setError(null);
    const err = await sendEmailSignIn(e);
    setBusy(null);
    if (err) return setError(err);
    setSentTo(e);
    setCooldown(60);
  };
  const verify = async (c: string) => {
    if (!sentTo || c.length !== 6) return;
    setBusy('code');
    setError(null);
    const err = await verifyEmailCode(sentTo, c);
    setBusy(null);
    if (err) setError(err);
  };
  const withApple = async () => {
    setBusy('apple');
    setError(null);
    const err = await signInWithApple();
    setBusy(null);
    if (err && err !== 'cancelled') setError(err);
  };

  const legal = (path: string) => Linking.openURL(`${siteBase()}${path}`).catch(() => {});

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar close />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingBottom: 32,
          gap: 18,
        }}
      >
        <View style={{ gap: 8 }}>
          <Text v="title">{sentTo ? 'Check your email' : `Sign in to ${APP.name}`}</Text>
          <Text v="sub">
            {sentTo
              ? `We sent a 6-digit code to ${sentTo}. It works for 10 minutes.`
              : (REASONS[reason ?? ''] ?? 'Sign in with Apple or with a code we email you.')}
          </Text>
        </View>

        {error ? <Notice icon="exclamationmark.triangle">{error}</Notice> : null}

        {sentTo ? (
          <View style={{ gap: 14 }}>
            <Text v="label">Type the 6-digit code</Text>
            <TextInput
              value={code}
              onChangeText={(s) => {
                const c = s.replace(/\D/g, '').slice(0, 6);
                setCode(c);
                if (c.length === 6) verify(c);
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              maxLength={6}
              autoFocus
              autoComplete="one-time-code"
              placeholder="123456"
              placeholderTextColor={t.faint}
              accessibilityLabel="Six-digit code"
              style={{
                height: 60,
                borderRadius: 16,
                borderWidth: 2,
                borderColor: code.length ? t.primary : t.line,
                backgroundColor: t.card,
                textAlign: 'center',
                fontFamily: fonts.displayHeavy,
                fontSize: 30,
                letterSpacing: 10,
                color: t.text,
              }}
            />
            {busy === 'code' ? <Text v="small">Checking…</Text> : null}
            <Row gap={10}>
              <Button
                small
                kind="secondary"
                title={cooldown ? `Resend in ${cooldown}s` : 'Resend code'}
                disabled={cooldown > 0 || busy !== null}
                onPress={send}
              />
              <Button
                small
                kind="ghost"
                title="Use a different email"
                onPress={() => {
                  setSentTo(null);
                  setCode('');
                  setError(null);
                }}
              />
            </Row>
            <Notice tone="good" icon="envelope">
              Can’t find it? Check spam, and give it a minute.
            </Notice>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            {apple ? (
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                buttonStyle={t.dark ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                cornerRadius={16}
                style={{ height: 54, opacity: busy === 'apple' ? 0.6 : 1 }}
                onPress={withApple}
              />
            ) : null}
            {apple ? (
              <Row gap={12}>
                <View style={{ flex: 1 }}>
                  <Divider />
                </View>
                <Text v="small">or</Text>
                <View style={{ flex: 1 }}>
                  <Divider />
                </View>
              </Row>
            ) : null}
            <Row
              gap={10}
              style={{
                height: 54,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: t.line,
                backgroundColor: t.card,
                paddingHorizontal: 16,
              }}
            >
              <Icon sf="envelope" size={18} color={t.faint} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                onSubmitEditing={send}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                returnKeyType="send"
                placeholder="you@example.com"
                placeholderTextColor={t.faint}
                accessibilityLabel="Email address"
                style={{
                  flex: 1,
                  height: '100%',
                  fontFamily: fonts.medium,
                  fontSize: 17,
                  color: t.text,
                }}
              />
            </Row>
            <Button title="Email me a code" kind={apple ? 'secondary' : 'primary'} icon="envelope" loading={busy === 'email'} onPress={send} />
          </View>
        )}

        <Text v="caption" style={{ textAlign: 'center', lineHeight: 18 }}>
          By continuing you agree to the{' '}
          <Text v="caption" color={t.primary} style={{ fontFamily: fonts.bold }} onPress={() => legal('/terms')}>
            Terms
          </Text>{' '}
          and{' '}
          <Text v="caption" color={t.primary} style={{ fontFamily: fonts.bold }} onPress={() => legal('/privacy')}>
            Privacy policy
          </Text>
          .
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
