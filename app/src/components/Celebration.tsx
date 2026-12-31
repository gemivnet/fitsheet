// Celebration.tsx — milestone moment. Confetti + KPI + encouraging copy.
// Ported from components.jsx (CelebrationModal/Confetti).

import React from 'react';
import { Easing, Modal, View, type DimensionValue } from 'react-native';
import { MotiView } from 'moti';
import { FontSize, Media, Radius, useTheme } from '../theme';
import { transition } from '../lib/moti';
import { Button, Card, T } from './primitives';

function Piece({ i, height }: { i: number; height: number }) {
  const t = useTheme();
  const colors = [t.accent, t.accentSoft, t.dataGreen, t.dataOrange, t.dataBlue, t.dataPink];
  const delay = (i % 7) * 180;
  const dur = 1600 + (i % 5) * 300;
  const left = `${(i * 37) % 100}%` as DimensionValue;
  const size = 7 + (i % 4) * 2;
  return (
    <MotiView
      from={{ translateY: -16, rotate: `${i * 47}deg`, opacity: 1 }}
      animate={{ translateY: height, rotate: `${i * 47 + 540}deg`, opacity: 0.9 }}
      transition={transition({ type: 'timing', duration: dur, delay, loop: true, repeatReverse: false, easing: Easing.bezier(0.4, 0.6, 0.6, 1) })}
      style={{
        position: 'absolute',
        top: 0,
        left,
        width: size,
        height: size * 1.4,
        backgroundColor: colors[i % colors.length],
        borderRadius: 2,
      }}
    />
  );
}

export function Confetti({ n = 28, height = 440 }: { n?: number; height?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: Radius.card }}>
      {Array.from({ length: n }).map((_, i) => (
        <Piece key={i} i={i} height={height} />
      ))}
    </View>
  );
}

export function CelebrationModal({
  visible,
  title,
  body,
  kpi,
  cta = 'Keep it up!',
  onClose,
}: {
  visible: boolean;
  title: string;
  body: string;
  kpi: string | number;
  cta?: string;
  onClose: () => void;
}) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: Media.scrim }}>
        <Card pad={0} style={[{ width: '100%', maxWidth: 440, overflow: 'hidden' }, t.shadowFloat]}>
          <Confetti />
          <View style={{ paddingTop: 40, paddingBottom: 30, paddingHorizontal: 34, alignItems: 'center' }}>
            <View style={{ width: 96, height: 96, marginBottom: 18, borderRadius: Radius.card, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <T num w={700} size={FontSize.heroPhone} color={t.accentInk}>
                {kpi}
              </T>
            </View>
            <T w={700} size={24} style={{ marginBottom: 8, textAlign: 'center' }}>
              {title}
            </T>
            <T w={400} size={15} color={t.ink2} style={{ lineHeight: 24, marginBottom: 26, textAlign: 'center' }}>
              {body}
            </T>
            <Button full size="lg" onPress={onClose}>
              {cta}
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}
