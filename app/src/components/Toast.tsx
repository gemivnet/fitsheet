// Toast.tsx — one app-wide toast. Mount <ToastHost/> once at the root; call showToast() anywhere.

import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatePresence, MotiView } from 'moti';
import { Icon } from './Icon';
import { T } from './primitives';
import { Control, Radius, Space, useTheme } from '../theme';
import { transition } from '../lib/moti';

export interface ToastOptions {
  kind?: 'success' | 'error';
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

type ToastData = ToastOptions & { id: number; text: string };

let emit: ((t: ToastData) => void) | null = null;
let seq = 0;

export function showToast(text: string, opts: ToastOptions = {}): void {
  emit?.({ id: ++seq, text, ...opts });
}

export function ToastHost() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    emit = (next) => {
      setToast(next);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setToast(null), next.duration ?? (next.actionLabel ? 4000 : 2400));
    };
    return () => {
      emit = null;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const error = toast?.kind === 'error';
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 24 + insets.bottom, /* over the bottom bar: any higher and Undo covers the + on the Food day */ alignItems: 'center' }}>
      <AnimatePresence>
        {toast ? (
          <MotiView
            key={toast.id}
            from={{ opacity: 0, scale: 0.85, translateY: 12 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            exit={{ opacity: 0, scale: 0.9, translateY: 8 }}
            transition={transition({ type: 'spring', damping: 16, stiffness: 220, mass: 0.7 })}
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: Space[3],
                minHeight: Control,
                paddingVertical: Space[1],
                paddingLeft: Space[4],
                paddingRight: toast.actionLabel ? Space[1] : Space[4],
                marginHorizontal: Space[3],
                borderRadius: Radius.field,
                backgroundColor: t.ink,
              },
              t.shadowFloat,
            ]}
          >
            <Icon name={error ? 'info' : 'check'} size={18} color={t.surface} />
            <T w={600} color={t.surface} numberOfLines={2} style={{ flexShrink: 1 }}>
              {toast.text}
            </T>
            {toast.actionLabel ? (
              <Pressable
                onPress={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                accessibilityRole="button"
                style={{ minHeight: Control, justifyContent: 'center', paddingHorizontal: Space[3], borderRadius: Radius.field, borderWidth: 1, borderColor: t.surface }}
              >
                <T w={600} color={t.surface}>
                  {toast.actionLabel}
                </T>
              </Pressable>
            ) : null}
          </MotiView>
        ) : null}
      </AnimatePresence>
    </View>
  );
}
