// WeightScreen.tsx — trend, chart, goal progress, and progress photos, all from the API.

import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Hero, Icon, NumberPad, ProgressBar, Screen, SectionLabel, SegmentedControl, Sheet, T, useNumberField, WeightChart, type WeightPoint, LinkButton, Tag } from '../components';
import { api, fileUrl, type WeightEntry } from '../lib/api';
import { confirmAction } from '../lib/dialog';
import { addDaysStr, prettyDate, todayStr } from '../lib/date';
import { fmtWeight, fromDisplayWeight, type Units } from '../lib/units';
import { FontSize, Media, Radius, useTheme } from '../theme';
import type { WeightStackParams } from '../navigation/types';

const RANGE_DAYS: Record<string, number> = { '1M': 30, '3M': 90, '6M': 180, All: 100000 };

export function WeightScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<WeightStackParams, 'Weight'>>();
  const [range, setRange] = useState('3M');

  const settings = useQuery({ queryKey: ['settings'], queryFn: api.settings.get });
  const entries = useQuery({ queryKey: ['weight'], queryFn: api.weight.list });
  const goal = useQuery({ queryKey: ['weight', 'goal'], queryFn: api.weight.goal });
  const photos = useQuery({ queryKey: ['weight', 'photos'], queryFn: () => api.weightPhotos.list() });

  useFocusEffect(
    useCallback(() => {
      entries.refetch();
      goal.refetch();
      photos.refetch();
    }, [entries.refetch, goal.refetch, photos.refetch]),
  );

  const units = settings.data?.units ?? 'lb';
  const all = entries.data ?? [];
  const cutoff = addDaysStr(todayStr(), -RANGE_DAYS[range]);
  const pts: WeightPoint[] = all
    .filter((e) => e.entry_date >= cutoff || range === 'All')
    .map((e, i) => ({ x: i, raw: e.weight_lb, trend: e.trend_lb ?? e.weight_lb, date: e.entry_date }));
  const g = goal.data;
  // the hero figure scales with its card, as .ss-hero-value does
  const figure = Math.round(Math.max(FontSize.hero, Math.min(96, Math.min(useWindowDimensions().width, 600) * 0.09 + 28)));
  const [editing, setEditing] = useState<WeightEntry | null>(null);
  const recent = [...all].reverse().slice(0, 10);

  if (entries.isLoading) {
    return (
      <Screen>
        <T w={600} color={t.muted} style={{ paddingTop: 60, textAlign: 'center' }}>
          Loading…
        </T>
      </Screen>
    );
  }

  return (
    <Screen>
      {g?.current_trend != null ? (
        <Hero style={{ marginTop: 12, marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <SectionLabel>Trend weight</SectionLabel>
            {g.lost != null && g.lost > 0 ? (
              <Tag tone="good" icon="trend">
                −{fmtWeight(g.lost, units)} {units}
              </Tag>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <T num w={700} size={figure} style={{ lineHeight: figure + 8, letterSpacing: -2 }}>
              {fmtWeight(g.current_trend, units)}
            </T>
            <T w={700} size={18}>
              {units}
            </T>
          </View>
          {g.pct != null ? <GoalProgress pct={g.pct} lost={g.lost} remaining={g.remaining} units={units} /> : null}
        </Hero>
      ) : (
        <View style={{ marginTop: 12, marginBottom: 16 }}>
          <SectionLabel>Trend weight</SectionLabel>
          <T size={15} color={t.ink2} style={{ marginTop: 6 }}>
            No weigh-ins yet.
          </T>
        </View>
      )}

      {pts.length >= 2 ? (
        <Card pad={20} style={{ marginBottom: 16 }}>
          <View style={{ marginBottom: 14 }}>
            <SegmentedControl options={['1M', '3M', '6M', 'All']} value={range} onChange={setRange} />
          </View>
          <WeightChart data={pts} goal={g?.target ?? undefined} height={210} fmtY={(lb) => fmtWeight(lb, units, 0)} />
        </Card>
      ) : (
        <T size={13} color={t.muted} style={{ marginBottom: 16 }}>
          Log a few weigh-ins and your smoothed trend line will appear here.
        </T>
      )}

      {/* recent weigh-ins — tap one to fix a typo or remove it */}
      {recent.length ? (
        <View style={{ marginBottom: 16 }}>
          <SectionLabel style={{ marginBottom: 10 }}>Recent weigh-ins · tap to edit</SectionLabel>
          <Card pad={6}>
            {recent.map((e, i) => (
              <Pressable
                key={e.id}
                onPress={() => setEditing(e)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: i === recent.length - 1 ? 0 : 1, borderBottomColor: t.line }}
              >
                <T w={600} size={13} color={t.ink2} style={{ flex: 1 }}>
                  {prettyDate(e.entry_date)}
                </T>
                {e.note ? <Icon name="edit" size={14} color={t.muted} /> : null}
                <T num w={700} size={15}>
                  {fmtWeight(e.weight_lb, units)} {units}
                </T>
              </Pressable>
            ))}
          </Card>
        </View>
      ) : null}

      <EditWeightSheet entry={editing} units={units} onClose={() => setEditing(null)} />

      {/* progress photos */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 2, marginTop: 6, marginBottom: 12 }}>
        <SectionLabel>Progress photos</SectionLabel>
      </View>
      {photos.data && photos.data.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
          {photos.data.slice(0, 8).map((p, i) => {
            const extra = photos.data!.length - 8;
            const isLast = i === 7 && extra > 0;
            return (
              <View key={p.id} style={{ width: '22.5%', aspectRatio: 3 / 4, borderRadius: Radius.field, overflow: 'hidden', backgroundColor: t.sunken }}>
                <Image source={{ uri: fileUrl(`/api/weight-photos/${p.id}/file`) }} style={{ width: '100%', height: '100%' }} />
                {isLast ? (
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: Media.scrim, alignItems: 'center', justifyContent: 'center' }}>
                    <T w={700} size={FontSize.body} color={Media.fg}>
                      +{extra + 1}
                    </T>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <T w={400} size={13} color={t.muted} style={{ marginBottom: 20 }}>
          Add a photo when you log your weight to watch the change over time.
        </T>
      )}

      <Button full size="lg" icon="plus" onPress={() => nav.navigate('LogWeight')}>
        Log weight
      </Button>
    </Screen>
  );
}

// How far along the goal is. Sits on the hero, under the figure it belongs to.
function GoalProgress({ pct, lost, remaining, units }: { pct: number; lost: number | null; remaining: number | null; units: Units }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <SectionLabel>Goal progress</SectionLabel>
        <T w={700} size={13} color={t.ink2}>
          {pct}% there
        </T>
      </View>
      <ProgressBar value={pct} max={100} height={12} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <T num w={600} size={13} color={t.ink2}>
          {lost != null ? `${fmtWeight(lost, units)} ${units} lost` : '—'}
        </T>
        <T num w={600} size={13} color={t.muted}>
          {remaining != null ? `${fmtWeight(remaining, units)} ${units} to go` : '—'}
        </T>
      </View>
    </View>
  );
}

// Fix a typo'd weigh-in (or remove one) without deleting and re-entering everything.
function EditWeightSheet({ entry, units, onClose }: { entry: WeightEntry | null; units: Units; onClose: () => void }) {
  const t = useTheme();
  const qc = useQueryClient();
  const field = useNumberField('0');
  useEffect(() => {
    if (entry) field.reset(fmtWeight(entry.weight_lb, units));
  }, [entry]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['weight'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
    qc.invalidateQueries({ queryKey: ['analytics'] });
  };
  const save = useMutation({
    mutationFn: (p: { id: number; weight_lb: number }) => api.weight.update(p.id, { weight_lb: p.weight_lb }),
    onSuccess: () => {
      invalidate();
      onClose();
    },
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.weight.remove(id),
    onSuccess: () => {
      invalidate();
      onClose();
    },
  });

  if (!entry) return null;
  const val = Number(field.value) || 0;
  return (
    <Sheet visible={!!entry} onClose={onClose} title={prettyDate(entry.entry_date)}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 14 }}>
        <T num w={700} size={32}>
          {field.value || '0'}
        </T>
        <T w={700} size={15} color={t.muted}>
          {units}
        </T>
      </View>
      <View style={{ marginBottom: 16 }}>
        <NumberPad onKey={field.press} />
      </View>
      <Button full size="lg" icon="check" onPress={() => val > 0 && save.mutate({ id: entry.id, weight_lb: Math.round(fromDisplayWeight(val, units) * 10) / 10 })}>
        Save
      </Button>
      <LinkButton
        tone="bad"
        size={FontSize.body}
        onPress={() => confirmAction('Remove this weigh-in?', prettyDate(entry.entry_date), () => remove.mutate(entry.id), { confirmText: 'Remove', destructive: true })}
        style={{ alignSelf: 'center', marginTop: 4 }}
      >
        Remove weigh-in
      </LinkButton>
    </Sheet>
  );
}
