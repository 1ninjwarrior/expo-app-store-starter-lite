// One-line confirmation toasts ("Saved", "Backed up"). A global store + a host mounted in the root layout.

import { useEffect } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { fonts, useTheme } from './theme';

type ToastState = { text: string | null; id: number; action?: { label: string; run: () => void } };
const useToast = create<ToastState>(() => ({ text: null, id: 0 }));

export function toast(text: string, action?: ToastState['action']) {
  useToast.setState((s) => ({ text, id: s.id + 1, action }));
}

export function ToastHost() {
  const { text, id, action } = useToast();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!text) return;
    const timer = setTimeout(() => useToast.setState((s) => (s.id === id ? { text: null, id } : s)), action ? 4500 : 2600);
    return () => clearTimeout(timer);
  }, [text, id, action]);
  if (!text) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 8, alignItems: 'center' }}>
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.ink, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16, boxShadow: '0 8px 24px rgba(0,0,0,0.18)' }}
      >
        <RNText style={{ color: t.onInk, fontFamily: fonts.semibold, fontSize: 15 }}>{text}</RNText>
        {action ? (
          <Pressable
            onPress={() => {
              action.run();
              useToast.setState({ text: null });
            }}
            hitSlop={8}
          >
            <RNText style={{ color: t.primary, fontFamily: fonts.heavy, fontSize: 15 }}>{action.label}</RNText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
