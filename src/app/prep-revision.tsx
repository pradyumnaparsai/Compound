import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { onFail } from '@/components/notify';
import { PrepItemCard } from '@/components/PrepItemCard';
import { Screen } from '@/components/Screen';
import { MONTH_NAMES, fromKey } from '@/domain/date';
import { PREP_PLAN } from '@/domain/prepPlan';
import { usePrepEnabled } from '@/hooks/usePrepEnabled';
import { usePrepStore } from '@/store/usePrepStore';
import { radius, useTheme } from '@/theme';

const short = (key: string) => `${MONTH_NAMES[fromKey(key).getMonth()].slice(0, 3)} ${fromKey(key).getDate()}`;

export default function PrepRevisionScreen() {
  const t = useTheme();
  const enabled = usePrepEnabled();
  const { ready, checked, starred, toggleItem, toggleStep, toggleStar } = usePrepStore();
  const revision = useMemo(
    () =>
      PREP_PLAN.flatMap((day) => day.items.map((item) => ({ item, date: day.date }))).filter(
        ({ item }) => item.kind === 'dsa' && starred.has(item.id),
      ),
    [starred],
  );

  if (!enabled) return <Redirect href="/" />;

  return (
    <Screen padBottom>
      <View style={styles.head}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={t.text} />
        </Pressable>
        <Text style={[styles.title, { color: t.text }]}>Revision list</Text>
        <View style={{ width: 26 }} />
      </View>

      {!ready ? (
        <Text style={[styles.empty, { color: t.textDim }]}>Loading revision list…</Text>
      ) : revision.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="star-outline" size={40} color={t.textDim} />
          <Text style={[styles.emptyTitle, { color: t.text }]}>No starred questions yet</Text>
          <Text style={[styles.empty, { color: t.textDim }]}>Tap the star beside a DSA question to add it here.</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
          <Text style={[styles.intro, { color: t.textDim }]}>Starred DSA questions to revisit before the interview.</Text>
          {revision.map(({ item, date }) => (
            <PrepItemCard
              key={item.id}
              item={item}
              checked={checked}
              sub={`Scheduled ${short(date)}`}
              starred
              onToggleStar={() => toggleStar(item).catch(onFail())}
              onToggleItem={() => toggleItem(item).catch(onFail())}
              onToggleStep={(id) => toggleStep(id).catch(onFail())}
            />
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800' },
  intro: { fontSize: 13, marginBottom: 14, lineHeight: 18 },
  emptyBox: { alignItems: 'center', gap: 8, paddingVertical: 48, paddingHorizontal: 24, borderRadius: radius.lg },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  empty: { textAlign: 'center', lineHeight: 19 },
});
