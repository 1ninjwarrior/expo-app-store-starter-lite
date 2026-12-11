// /onboarding: first launch only (kv `onboarded`). Welcome → optional account. Add your own steps to STEPS.
// The step is saved, so closing the app mid-way (e.g. to open the sign-in email) resumes where the user left off.

import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../auth/session';
import { accountsEnabled } from '../../auth/supabase';
import { APP } from '../../config';
import { kvGet, kvSet } from '../../db';
import { Button, Card, fonts, Icon, Row, Text, useTheme } from '../../ui';

export function finishOnboarding() {
  kvSet('onboarded', '1');
  kvSet('onboarding_step', null);
  router.replace('/');
}

// Replace with your app's three best reasons to keep going.
const VALUE: { sf: string; title: string; body: string }[] = [
  { sf: 'note.text', title: 'Works offline', body: 'Everything is saved on your phone first.' },
  { sf: 'person.crop.circle', title: 'Optional account', body: 'Sign in with Apple or email, whenever you like.' },
  { sf: 'trash', title: 'Yours to delete', body: 'Delete your account from inside the app at any time.' },
];

export function OnboardingScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const steps = accountsEnabled ? 2 : 1;
  const [step, setStepState] = useState(() => Math.min(Math.max(0, Number(kvGet('onboarding_step')) || 0), steps - 1));
  const setStep = (n: number) => {
    setStepState(n);
    kvSet('onboarding_step', String(n));
  };
  const session = useAuth((s) => s.session);

  const next = () => (step + 1 < steps ? setStep(step + 1) : finishOnboarding());

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }}>
      <Row gap={6} style={{ justifyContent: 'center', paddingBottom: 8 }}>
        {Array.from({ length: steps }, (_, i) => (
          <View key={i} style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= step ? t.primary : t.track }} />
        ))}
      </Row>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 24, gap: 20 }}>
        {step === 0 ? (
          <>
            <View style={{ width: 76, height: 76, borderRadius: 24, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon sf="sparkles" size={36} color={t.onPrimary} />
            </View>
            <View style={{ gap: 8 }}>
              <Text v="title" style={{ fontSize: 36, lineHeight: 42 }}>
                {`Welcome to ${APP.name}.`}
              </Text>
              <Text v="sub">One sentence about what your app does for people.</Text>
            </View>
            <Card style={{ gap: 16 }}>
              {VALUE.map((v) => (
                <Row key={v.title} gap={12} style={{ alignItems: 'flex-start' }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon sf={v.sf} size={19} color={t.onPrimarySoft} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 16 }}>{v.title}</Text>
                    <Text v="sub" style={{ fontSize: 14 }}>
                      {v.body}
                    </Text>
                  </View>
                </Row>
              ))}
            </Card>
          </>
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <Text v="title">Keep it safe</Text>
              <Text v="sub">{'A free account keeps your stuff tied to you. The app works without one.'}</Text>
            </View>
            {session ? (
              <Card style={{ gap: 6 }}>
                <Row gap={10}>
                  <Icon sf="checkmark.circle.fill" size={22} color={t.primary} />
                  <Text style={{ fontFamily: fonts.bold, fontSize: 16 }}>Signed in as {session.user.email ?? 'your Apple ID'}</Text>
                </Row>
              </Card>
            ) : (
              <Button title="Create a free account" icon="person.crop.circle" onPress={() => router.push('/sign-in')} />
            )}
          </>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 24, gap: 6 }}>
        <Button title={step + 1 < steps ? 'Continue' : 'Get started'} onPress={next} />
        {step === steps - 1 && accountsEnabled && !session ? <Button kind="ghost" title="Maybe later" onPress={finishOnboarding} /> : null}
      </View>
    </View>
  );
}
