// CalorieRingSkia.tsx — the hero ring drawn with Skia: an arc with a soft glow that
// springs to its value, and a gentle pulse when you're near or over goal. Lazily loaded only after
// CanvasKit is ready (see CalorieRing.tsx); the SVG ring is the fallback so nothing breaks if WASM
// never loads. Default export so it can be code-split.

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurMask, Canvas, Path, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming, Easing } from 'react-native-reanimated';
import { FontSize, tnum, useTheme } from '../theme';
import { T } from './primitives';

export interface RingProps {
  consumed: number;
  goal: number;
  size?: number;
  stroke?: number;
  label?: string;
}

export default function CalorieRingSkia({ consumed, goal, size = 230, stroke = 20, label = 'remaining' }: RingProps) {
  const t = useTheme();
  const pct = Math.max(0, Math.min(1.18, consumed / goal));
  const over = consumed > goal;
  const near = pct >= 0.9;
  const remaining = goal - consumed;
  const ringColor = over && !t.inHero ? t.dataOrange : t.accentInk;
  const cx = size / 2;
  const r = (size - stroke) / 2;

  // a full circle starting at 12 o'clock; the trim end (0..1) is animated to show progress
  const path = React.useMemo(() => {
    return Skia.PathBuilder.Make().addCircle(cx, cx, r).build();
  }, [cx, r]);

  const progress = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(Math.min(1, pct), { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [pct, progress]);
  useEffect(() => {
    if (near) {
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1, true);
    } else {
      pulse.value = withTiming(0, { duration: 300 });
    }
  }, [near, pulse]);

  const end = useDerivedValue(() => progress.value);
  const blur = useDerivedValue(() => 6 + pulse.value * 8);
  const trackColor = t.line;

  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        {/* track */}
        <Path path={path} style="stroke" strokeWidth={stroke} color={trackColor} start={0} end={1} />
        {/* progress arc with a glow, rotated so it starts at the top */}
        <Path path={path} style="stroke" strokeWidth={stroke} strokeCap="round" start={0} end={end} color={ringColor} origin={vec(cx, cx)} transform={[{ rotate: -Math.PI / 2 }]}>
          {t.inHero ? null : <BlurMask blur={blur} style="solid" />}
        </Path>
      </Canvas>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <T num w={700} size={FontSize.heroPhone} color={over ? t.warnInk : t.ink} style={{ lineHeight: FontSize.heroPhone + 4 }}>
          {Math.abs(remaining)}
        </T>
        <T w={500} size={FontSize.small} color={t.ink2} style={[{ marginTop: 4 }, tnum]}>
          {over ? 'over goal' : label}
        </T>
      </View>
    </View>
  );
}
