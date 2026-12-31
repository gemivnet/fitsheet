// FoodDayScreen.tsx — the day's food log (diary). Meals split by time of day, each with a
// "complete" tick. Tap a food to edit its amount, move it to another meal, or remove it.

import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BankLine, Button, Card, Hero, Checkbox, Chip, FoodRow, Icon, NumberPad, ProgressBar, RoundBtn, Screen, SectionLabel, Sheet, showToast, T, useNumberField, IconButton, LinkButton } from '../components';
import { api, type LogEntry } from '../lib/api';
import { confirmAction } from '../lib/dialog';
import { addDaysStr, isToday, prettyDate, slotForNow, todayStr } from '../lib/date';
import { DAY_UNDER_GOAL, pick } from '../lib/encouragement';
import { FontSize, Space, useTheme } from '../theme';
import type { FoodStackParams } from '../navigation/types';

const SLOTS: { key: string; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snacks', label: 'Snacks' },
];

const fmt = (x: number) => String(Math.round(x * 10) / 10);

type Props = NativeStackScreenProps<FoodStackParams, 'FoodDay'>;

export function FoodDayScreen({ navigation }: Props) {
  const t = useTheme();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState(todayStr());
  const [editing, setEditing] = useState<LogEntry | null>(null);
  const day = useQuery({ queryKey: ['foodlog', date], queryFn: () => api.foodLog.day(date) });

  useFocusEffect(useCallback(() => void day.refetch(), [day.refetch]));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['foodlog', date] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const remove = useMutation({ mutationFn: (id: number) => api.foodLog.remove(id), onSuccess: invalidate });
  const update = useMutation({
    mutationFn: (p: { id: number; grams: number; meal_slot: string }) => api.foodLog.update(p.id, { grams: p.grams, meal_slot: p.meal_slot }),
    onSuccess: invalidate,
  });
  const snooze = useMutation({ mutationFn: (on: boolean) => api.foodLog.snooze(date, on), onSuccess: invalidate });
  const mealComplete = useMutation({
    mutationFn: (p: { slot: string; on: boolean }) => api.foodLog.mealComplete(date, p.slot, p.on),
    onSuccess: (sum, p) => {
      invalidate();
      if (p.slot === 'dinner' && p.on && isToday(date)) {
        qc.invalidateQueries({ queryKey: ['day-summary'] });
        const left = sum.banking ? sum.adjusted_remaining : sum.remaining;
        if (sum.totals.kcal > 0 && left >= 0) showToast(pick(DAY_UNDER_GOAL));
      }
    },
  });

  const removeItem = (e: LogEntry) => {
    setEditing(null);
    confirmAction('Remove food?', `${e.name} · ${Math.round(e.kcal)} kcal`, () => remove.mutate(e.id), { confirmText: 'Remove', destructive: true });
  };

  const openAdd = (slot: string) => navigation.navigate('AddFood', { slot, date });
  const d = day.data;
  const eaten = d ? Math.round(d.totals.kcal) : 0;
  const banking = !!d?.banking;
  const target = d ? (banking ? d.adjusted_goal : d.goal) : 0;
  const remaining = d ? (banking ? d.adjusted_remaining : d.remaining) : 0;

  const itemCount = SLOTS.reduce((n, s) => n + (d?.slots?.[s.key] ?? []).length, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen padBottom={110}>
      {/* date selector */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 16 }}>
        <RoundBtn icon="chevL" onPress={() => setDate((x) => addDaysStr(x, -1))} />
        <View style={{ alignItems: 'center' }}>
          <T w={700} size={24}>
            {isToday(date) ? 'Today' : prettyDate(date)}
          </T>
          <T w={600} size={13} color={t.muted}>
            {prettyDate(date)}
          </T>
        </View>
        <RoundBtn icon="chevR" onPress={() => setDate((x) => addDaysStr(x, 1))} />
      </View>

      {/* total vs goal (goal adjusts for the weekly bank when banking is on) */}
      <Hero style={{ marginBottom: 16 }}>
        <DayTotal eaten={eaten} target={target} remaining={remaining} />
        <ProgressBar value={eaten} max={target || 1} height={14} showOver />
        {banking && d && (d.bank_week !== 0 || d.bank_snoozed) ? <BankLine day={d} onSnooze={(on) => snooze.mutate(on)} /> : null}
      </Hero>

      <Card pad={18}>
      {SLOTS.map(({ key, label }, si) => {
        const items = d?.slots?.[key] ?? [];
        const sub = Math.round(d?.slot_kcal?.[key] ?? 0);
        const done = !!d?.slots_complete?.[key];
        return (
          <View key={key} style={si ? { borderTopWidth: 1, borderTopColor: t.line, marginTop: 12, paddingTop: 12 } : null}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: items.length ? 6 : 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                  <Checkbox checked={done} onToggle={() => mealComplete.mutate({ slot: key, on: !done })} />
                  <T w={700} size={18} color={done ? t.muted : t.ink}>
                    {label}
                  </T>
                  {sub ? (
                    <T num w={700} size={13} color={t.muted}>
                      {sub} kcal
                    </T>
                  ) : null}
                </View>
                <Button variant="soft" size="sm" icon="plus" onPress={() => openAdd(key)}>
                  Add
                </Button>
              </View>
              {items.length === 0 ? (
                <T w={400} size={13} color={t.muted} style={{ paddingTop: 8, paddingBottom: 2 }}>
                  Nothing logged yet — tap Add.
                </T>
              ) : (
                items.map((it, i) => (
                  <SwipeRow key={it.id} onRemove={() => removeItem(it)}>
                    <Pressable onPress={() => setEditing(it)} delayLongPress={250} onLongPress={() => removeItem(it)} style={{ backgroundColor: t.surface }}>
                      <FoodRow
                        name={it.name}
                        grams={Math.round(it.grams)}
                        kcal={Math.round(it.kcal)}
                        eatingOut={!!it.eating_out}
                        macros={[
                          { label: 'Protein', grams: Math.round(it.protein), varName: 'pro' },
                          { label: 'Carb', grams: Math.round(it.carb), varName: 'carb' },
                          { label: 'Fat', grams: Math.round(it.fat), varName: 'fat' },
                        ]}
                        last={i === items.length - 1}
                      />
                    </Pressable>
                  </SwipeRow>
                ))
              )}
          </View>
        );
      })}
      </Card>

      {itemCount > 0 ? (
        <T w={400} size={13} color={t.muted} style={{ textAlign: 'center', marginTop: 6 }}>
          Tip: tap a food to edit the amount, move it to another meal, or remove it.
        </T>
      ) : null}

      <LogItemSheet
        item={editing}
        onClose={() => setEditing(null)}
        onSave={(grams, slot) => {
          if (editing) update.mutate({ id: editing.id, grams, meal_slot: slot });
          setEditing(null);
        }}
        onRemove={(it) => removeItem(it)}
      />
      </Screen>

      {/* always-reachable add — no scrolling past the whole day to log something */}
      <IconButton
        icon="plus"
        variant="primary"
        size={56}
        onPress={() => openAdd(slotForNow())}
        style={[{ position: 'absolute', right: 22, bottom: 26 + insets.bottom }, t.shadowFloat]}
      />
    </View>
  );
}

// Its own component so it reads the hero's colors, not the screen's.
function DayTotal({ eaten, target, remaining }: { eaten: number; target: number; remaining: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: Space[3], alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7 }}>
        <T num w={700} size={FontSize.heroPhone}>
          {eaten}
        </T>
        <T w={700} size={15} color={t.muted}>
          / {target} kcal
        </T>
      </View>
      <T num w={700} size={15} color={remaining < 0 ? t.warnInk : t.ink2}>
        {remaining} left
      </T>
    </View>
  );
}

// Swipe a food row left to reveal Remove — still routes through the same confirm + delete as a
// long-press, so a slip of the thumb can't wipe a row by accident.
function SwipeRow({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  const t = useTheme();
  const renderRight = () => (
    <Pressable onPress={onRemove} style={{ backgroundColor: t.badInk, justifyContent: 'center', alignItems: 'center', width: 96, flexDirection: 'row', gap: 6 }}>
      <Icon name="flame" size={16} color={t.surface} />
      <T w={700} size={13} color={t.surface}>
        Remove
      </T>
    </Pressable>
  );
  return (
    <Swipeable renderRightActions={renderRight} overshootRight={false} rightThreshold={40} friction={1.6}>
      {children}
    </Swipeable>
  );
}

function LogItemSheet({
  item,
  onClose,
  onSave,
  onRemove,
}: {
  item: LogEntry | null;
  onClose: () => void;
  onSave: (grams: number, slot: string) => void;
  onRemove: (it: LogEntry) => void;
}) {
  const t = useTheme();
  const grams = useNumberField('100');
  const [slot, setSlot] = useState('snacks');

  useEffect(() => {
    if (!item) return;
    grams.reset(fmt(item.grams));
    setSlot(item.meal_slot);
  }, [item]);

  if (!item) return null;
  const g = Number(grams.value) || 0;
  const per100 = item.grams > 0 ? (item.kcal / item.grams) * 100 : 0;
  const kcal = Math.round((per100 * g) / 100);

  return (
    <Sheet visible={!!item} onClose={onClose} title={item.name}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
          <T num w={700} size={24}>
            {fmt(g)}
          </T>
          <T w={700} size={15} color={t.muted}>
            g
          </T>
        </View>
        <T num w={700} size={24}>
          {kcal} kcal
        </T>
      </View>

      <View style={{ marginBottom: 16 }}>
        <NumberPad onKey={grams.press} keyHeight={54} />
      </View>

      <SectionLabel style={{ marginBottom: 8 }}>Meal</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {SLOTS.map((s) => (
          <Chip key={s.key} active={slot === s.key} onPress={() => setSlot(s.key)}>
            {s.label}
          </Chip>
        ))}
      </View>

      <Button full size="lg" icon="check" onPress={() => onSave(g, slot)}>
        Save
      </Button>
      <LinkButton tone="bad" size={FontSize.body} onPress={() => onRemove(item)} style={{ alignSelf: 'center', marginTop: 4 }}>
        Remove from log
      </LinkButton>
    </Sheet>
  );
}
