// NumberPad.tsx — the on-screen numpad used everywhere a number is entered in the add-food flow.
// No system keyboard; the first keypress replaces the pre-filled value ("fresh"), so re-typing an
// amount is instant. Shared so every numeric input behaves identically on iPad + phone.

import React, { useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Control, FontSize, Radius, Space, useTheme } from '../theme';
import { Icon } from './Icon';
import { FieldLabel, T } from './primitives';

const KEYS: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

// Pure key handler. `fresh` = the current value is a pre-fill the first keypress should replace.
export function applyNumberKey(cur: string, key: string, fresh: boolean): string {
  if (key === 'back') return fresh || cur.length <= 1 ? '0' : cur.slice(0, -1);
  const base = fresh || cur === '0' ? '' : cur;
  if (key === '.') return base.includes('.') ? base : `${base === '' ? '0' : base}.`;
  const next = base + key;
  return next.length > 7 ? base : next;
}

// Single-value field: owns its own "fresh" flag. `reset(v)` re-arms fresh (next key replaces v).
export function useNumberField(initial = '0') {
  const [value, setValue] = useState(initial);
  const fresh = useRef(true);
  const press = useCallback((key: string) => {
    setValue((cur) => applyNumberKey(cur, key, fresh.current));
    fresh.current = false;
  }, []);
  const reset = useCallback((v: string) => {
    setValue(v);
    fresh.current = true;
  }, []);
  return { value, press, reset };
}

export function NumberPad({ onKey, keyHeight = 56 }: { onKey: (k: string) => void; keyHeight?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Space[2] }}>
      {KEYS.map((k) => (
        <Pressable
          key={k}
          onPress={() => onKey(k)}
          style={({ pressed }) => [
            {
              width: '31.5%',
              flexGrow: 1,
              height: keyHeight,
              borderRadius: Radius.field,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? t.sunken : t.raised,
            },
            t.shadowControl,
          ]}
        >
          {k === 'back' ? (
            <Icon name="chevL" size={22} color={t.ink2} />
          ) : (
            <T w={600} size={FontSize.page} num>
              {k}
            </T>
          )}
        </Pressable>
      ))}
    </View>
  );
}

// A tappable value box for calculator-style forms (several fields share one NumberPad).
export function NumberField({
  label,
  value,
  unit,
  active,
  flagged,
  onPress,
}: {
  label?: string;
  value: string;
  unit?: string;
  active: boolean;
  flagged?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={{ marginBottom: Space[3] }}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Space[2],
          minHeight: Control,
          backgroundColor: active ? t.accentSoft : t.surface,
          borderRadius: Radius.field,
          paddingHorizontal: Space[3],
          borderWidth: active || flagged ? 2 : 1,
          borderColor: active ? t.accentInk : flagged ? t.warnInk : t.lineStrong,
        }}
      >
        <T num w={600} size={FontSize.lead} style={{ flex: 1, paddingVertical: Space[2] }}>
          {value || '0'}
        </T>
        {unit ? (
          <T size={FontSize.small} color={active ? t.ink : t.muted}>
            {unit}
          </T>
        ) : null}
        {flagged ? <Icon name="edit" size={16} color={t.warnInk} /> : null}
      </View>
    </Pressable>
  );
}
