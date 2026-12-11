// /auth: where the sign-in email's link lands (<scheme>://auth?code=…). Exchanges the code for a session.
// Gives up after 8 s (no link, an expired one, no network) with a way out instead of spinning forever.

import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { completeAuthRedirect, useAuth } from '../../auth/session';
import { kvGet } from '../../db';
import { Button, Empty, Loading, Row, useTheme } from '../../ui';

const TIMEOUT_MS = 8000;

export function AuthCallbackScreen() {
  const t = useTheme();
  const url = Linking.useLinkingURL();
  const session = useAuth((s) => s.session);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const done = useRef(false);

  // signed in (by this link, or already): onwards, through onboarding if it isn't finished
  useEffect(() => {
    if (!session || done.current) return;
    done.current = true;
    router.replace(kvGet('onboarded') ? '/' : '/onboarding');
  }, [session]);

  useEffect(() => {
    if (session) return;
    const timer = setTimeout(() => setTimedOut(true), TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [session]);

  useEffect(() => {
    if (!url || useAuth.getState().session) return;
    let alive = true;
    (async () => {
      const err = await completeAuthRedirect(url);
      if (alive && err) setError(err);
    })();
    return () => {
      alive = false;
    };
  }, [url]);

  const failed = !session && (error || timedOut);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center', padding: 24 }}>
      {failed ? (
        <Empty emoji="🔑" title="That link didn’t work" body={error ?? 'It may have expired, or been opened on a different phone. Ask for a new code and try again.'}>
          <Row gap={8}>
            <Button small title="Try again" onPress={() => router.replace('/sign-in')} />
            <Button small kind="secondary" title="Go home" onPress={() => router.replace('/')} />
          </Row>
        </Empty>
      ) : (
        <Loading label="Signing you in…" />
      )}
    </View>
  );
}
