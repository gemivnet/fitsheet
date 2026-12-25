// BankLine.tsx — the weekly calorie-bank status row (shared by Home and the day view).
// Shows what the bank did to today's target, says so when the safety cap kicked in,
// and notes any days that looked partial/erroneous and were left out of the math.

import React from 'react';
import { View } from 'react-native';
import { Icon } from './Icon';
import { Button, T } from './primitives';
import { useTheme } from '../theme';

interface BankDay {
  bank_week: number;
  bank_snoozed: boolean;
  bank_capped?: boolean;
  bank_skipped_days?: number;
}

export function BankLine({ day, onSnooze }: { day: BankDay; onSnooze: (on: boolean) => void }) {
  const t = useTheme();
  const main = day.bank_snoozed
    ? 'Bank paused today — using your plain goal'
    : day.bank_week > 0
      ? `+${day.bank_week} banked this week — folded into today`
      : `${Math.abs(day.bank_week)} over this week — trimmed from today`;
  const extras: string[] = [];
  if (!day.bank_snoozed && day.bank_capped) extras.push('capped for a steady pace');
  if ((day.bank_skipped_days ?? 0) > 0) extras.push(`${day.bank_skipped_days} odd day${day.bank_skipped_days === 1 ? '' : 's'} left out`);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
        <Icon
          name={day.bank_snoozed ? 'bell' : day.bank_week > 0 ? 'trend' : 'flame'}
          size={14}
          color={day.bank_snoozed ? t.muted : day.bank_week > 0 ? t.goodInk : t.warnInk}
        />
        <T w={600} size={13} color={t.ink2} numberOfLines={3} style={{ flexShrink: 1 }}>
          {main}
          {extras.length ? (
            <T size={12} color={t.muted}>
              {' '}
              · {extras.join(' · ')}
            </T>
          ) : null}
        </T>
      </View>
      <Button variant="soft" size="sm" onPress={() => onSnooze(!day.bank_snoozed)}>
        {day.bank_snoozed ? 'Undo' : 'Snooze'}
      </Button>
    </View>
  );
}
