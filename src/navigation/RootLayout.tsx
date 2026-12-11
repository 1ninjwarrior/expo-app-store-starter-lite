import { Archivo_800ExtraBold, Archivo_900Black } from '@expo-google-fonts/archivo';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold, useFonts } from '@expo-google-fonts/figtree';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Appearance, View } from 'react-native';
import { initAuth } from '../auth/session';
import { db, useQuery } from '../db';
import { getAppearance, ToastHost, useTheme } from '../ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

export function RootLayout() {
  const [loaded, error] = useFonts({
    Archivo_800ExtraBold,
    Archivo_900Black,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Figtree_800ExtraBold,
  });
  const ready = loaded || !!error;
  useEffect(() => {
    db(); // open + migrate before the first screen reads
    initAuth();
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return <Shell />;
}

function Shell() {
  const t = useTheme();
  const appearance = useQuery(['kv'], getAppearance);
  // Make iOS itself use the app's Light/Dark choice, so native parts (tab bar, screen transitions) match it.
  useEffect(() => {
    Appearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
  }, [appearance]);
  const modal = { presentation: 'modal' as const, headerShown: false, contentStyle: { backgroundColor: t.bg } };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="sign-in" options={modal} />
        <Stack.Screen name="auth" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack>
      <ToastHost />
    </View>
  );
}
