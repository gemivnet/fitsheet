// Checkbox.tsx — the tick used for meal-complete + weekly goals (ss-check: a 20px-odd box with a
// strong edge, filled in the accent ink when checked). One primitive so every checkbox matches.

import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from './Icon';
import { Control, Radius, useTheme } from '../theme';

export function Checkbox({ checked, onToggle, size = 22 }: { checked: boolean; onToggle?: () => void; size?: number }) {
  const t = useTheme();
  const box = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Radius.box,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: checked ? t.accentInk : t.surface,
        borderWidth: 1.5,
        borderColor: checked ? t.accentInk : t.lineStrong,
      }}
    >
      {checked ? <Icon name="check" size={size * 0.62} stroke={3} color={t.surface} /> : null}
    </View>
  );
  if (!onToggle) return box;
  // a 44px target without moving anything around it (web has no hitSlop)
  const extra = (Control - size) / 2;
  return (
    <Pressable onPress={onToggle} style={{ padding: extra, margin: -extra }} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      {box}
    </Pressable>
  );
}
