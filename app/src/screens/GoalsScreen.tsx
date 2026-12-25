// GoalsScreen.tsx — the weekly-goals checklist on its own page. Marmalade suggests a few, you add
// your own, and the measurable ones (logging, walks, under-goal, weigh-in) tick themselves.

import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, Checkbox, Icon, Screen, ScreenHeader, T, TextField, IconButton, LinkButton, Tag } from '../components';
import { api, type WeeklyGoal } from '../lib/api';
import { todayStr } from '../lib/date';
import { Control, useTheme } from '../theme';

export function GoalsScreen() {
  const t = useTheme();
  const nav = useNavigation();
  const qc = useQueryClient();
  const date = todayStr();
  const q = useQuery({ queryKey: ['weekly-goals', date], queryFn: () => api.ai.weeklyGoals.get(date) });
  const items = q.data?.items ?? [];
  const set = (its: WeeklyGoal[]) => qc.setQueryData(['weekly-goals', date], { items: its });
  const save = useMutation({ mutationFn: (its: WeeklyGoal[]) => api.ai.weeklyGoals.save(its, date), onSuccess: (out) => set(out.items) });
  const suggest = useMutation({ mutationFn: () => api.ai.weeklyGoals.suggest(date), onSuccess: (out) => set(out.items), meta: { suppressErrorToast: true } });
  const [adding, setAdding] = useState('');

  const toggle = (g: WeeklyGoal) => {
    if (g.auto) return; // auto goals tick themselves
    save.mutate(items.map((i) => (i.id === g.id ? { ...i, done: !i.done } : i)));
  };
  const remove = (g: WeeklyGoal) => save.mutate(items.filter((i) => i.id !== g.id));
  const addOwn = () => {
    if (!adding.trim()) return;
    save.mutate([...items, { id: `g-${Date.now()}`, text: adding.trim(), source: 'me', auto: null, target: 0, done: false }]);
    setAdding('');
  };
  const done = items.filter((i) => i.done).length;

  return (
    <Screen>
      <ScreenHeader title="Weekly goals" onBack={() => nav.goBack()} />

      <Card pad={16}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: items.length ? 8 : 4 }}>
          <T w={700} size={15}>
            This week{items.length ? ` · ${done}/${items.length}` : ''}
          </T>
          <LinkButton icon="star" onPress={() => suggest.mutate()}>
            {suggest.isPending ? 'Thinking…' : 'Suggest'}
          </LinkButton>
        </View>

        {items.map((g) => (
          <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
            <Checkbox checked={!!g.done} onToggle={g.auto ? undefined : () => toggle(g)} />
            <T w={600} size={15} color={g.done ? t.muted : t.ink} style={{ flex: 1, textDecorationLine: g.done ? 'line-through' : 'none' }}>
              {g.text}
            </T>
            {g.auto ? (
              <Tag>Auto</Tag>
            ) : (
              <Pressable onPress={() => remove(g)} style={{ width: Control, height: Control, alignItems: 'center', justifyContent: 'center', marginVertical: -8 }}>
                <T w={700} size={18} color={t.muted}>
                  ×
                </T>
              </Pressable>
            )}
          </View>
        ))}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: items.length ? 8 : 0 }}>
          <View style={{ flex: 1 }}>
            <TextField value={adding} onChangeText={setAdding} placeholder="Add your own goal…" />
          </View>
          <IconButton icon="plus" variant={adding.trim() ? 'primary' : 'quiet'} onPress={addOwn} style={{ marginBottom: 12 }} />
        </View>
      </Card>

      <T w={400} size={13} color={t.muted} style={{ textAlign: 'center', marginTop: 12, lineHeight: 18 }}>
        Goals reset each week. The ones marked Auto tick themselves from your logging, walks, and weigh-ins.
      </T>
    </Screen>
  );
}
