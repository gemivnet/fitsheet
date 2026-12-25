// OfflineBanner.tsx — a thin bar that appears when the device drops offline, so Shelby knows
// the data she's seeing is cached (restored from localStorage) and changes won't save yet.
// Mount <OfflineBanner/> once at the root; driven by react-query's onlineManager.

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { T } from './primitives';
import { FontSize, Space, useTheme } from '../theme';

export function OfflineBanner() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [online, setOnline] = useState(() => onlineManager.isOnline());

  useEffect(() => onlineManager.subscribe(setOnline), []);

  if (online) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top + Space[2],
        paddingBottom: Space[2],
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Space[2],
        backgroundColor: t.warnSoft,
        borderBottomWidth: 1,
        borderColor: t.warnInk,
      }}
    >
      <Icon name="info" size={16} color={t.warnInk} />
      <T w={600} size={FontSize.small}>
        Offline — showing your last saved data
      </T>
    </View>
  );
}
