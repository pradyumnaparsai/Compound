import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { onFail } from '@/components/notify';
import { PrepCard } from '@/components/PrepCard';
import { ProgressBar } from '@/components/ProgressBar';
import { ReorderableList } from '@/components/ReorderableList';
import { RoutineRow } from '@/components/RoutineRow';
import { Screen } from '@/components/Screen';
import { TaskAdder } from '@/components/TaskAdder';
import { TaskRow } from '@/components/TaskRow';
import { ActiveWorkoutBanner } from '@/components/workouts/ActiveWorkoutBanner';
import { useOneTimeHint } from '@/hooks/useOneTimeHint';
import { usePrepOwner } from '@/hooks/usePrepEnabled';
import { MONTH_NAMES, addDays, fromKey } from '@/domain/date';
import { useToday } from '@/hooks/useToday';
import { completionKey, currentStreak, scheduledOn } from '@/domain/recurrence';
import { dayProgress, overdueTasks, tasksOn } from '@/domain/task';
import { displayName } from '@/domain/memory';
import { useMemoryStore } from '@/store/useMemoryStore';
import { usePrepVisibility } from '@/store/usePrepVisibility';
import { useRoutineStore } from '@/store/useRoutineStore';
import { useTaskStore } from '@/store/useTaskStore';
import { radius, useTheme } from '@/theme';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function TodayScreen() {
  const t = useTheme();
  const { routines, done, toggle, reorder, ready } = useRoutineStore();
  const { tasks, toggle: toggleTask, remove: removeTask, reschedule } = useTaskStore();
  const today = useToday();
  const memory = useMemoryStore((s) => s.memory);
  const name = useMemo(() => displayName(memory), [memory]);

  // Open tasks first; done ones sink to the bottom (stable otherwise).
  const todayTasks = useMemo(
    () => [...tasksOn(tasks, today)].sort((a, b) => Number(!!a.completedAt) - Number(!!b.completedAt)),
    [tasks, today],
  );
  const overdue = useMemo(() => overdueTasks(tasks, today), [tasks, today]);
  const hasTasks = todayTasks.length + overdue.length > 0;

  const scheduled = useMemo(() => scheduledOn(routines, today), [routines, today]);
  const doneCount = scheduled.filter((r) => done.has(completionKey(r.id, today))).length;
  const progress = dayProgress(doneCount, scheduled.length, todayTasks, overdue);
  const streak = useMemo(() => currentStreak(routines, done), [routines, done]);
  const d = fromKey(today);
  const showReorderHint = useOneTimeHint('reorder', scheduled.length > 1);
  const tomorrow = addDays(today, 1);

  // Long-press the "done today" card to reveal the switch-prep toggle (hidden otherwise; only for its owner).
  const prepOwner = usePrepOwner();
  const prepVisible = usePrepVisibility((s) => s.visible);
  const [prepToggleOpen, setPrepToggleOpen] = useState(false);

  return (
    <Screen>
      <Text style={[styles.greet, { color: t.textDim }]}>
        {greeting()}
        {name ? `, ${name}` : ''}
      </Text>
      <Text style={[styles.date, { color: t.text }]}>
        {MONTH_NAMES[d.getMonth()]} {d.getDate()}
      </Text>

      <ActiveWorkoutBanner />

      <Pressable
        onLongPress={() => {
          if (!prepOwner) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          setPrepToggleOpen((o) => !o);
        }}
        delayLongPress={400}
        accessibilityHint={prepOwner ? 'Long-press to show or hide the switch prep option' : undefined}
        style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }]}
      >
        <View style={styles.cardTop}>
          <View>
            <Text style={[styles.big, { color: t.text }]}>
              {progress.done}
              <Text style={{ color: t.textDim }}> / {progress.total}</Text>
            </Text>
            <Text style={[styles.small, { color: t.textDim }]}>done today</Text>
          </View>
          <View style={[styles.streak, { backgroundColor: t.accentSoft }]}>
            <Ionicons name="flame" size={18} color={t.accent} />
            <Text style={[styles.streakText, { color: t.accent }]}>{streak} day streak</Text>
          </View>
        </View>
        <ProgressBar value={progress.fraction} />
        {prepOwner && prepToggleOpen && (
          <View style={[styles.prepToggle, { borderColor: t.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }}>Switch prep</Text>
              <Text style={{ color: t.textDim, fontSize: 12 }}>{prepVisible ? 'Shown on Today' : 'Hidden'}</Text>
            </View>
            <Switch
              value={prepVisible}
              onValueChange={(v) => usePrepVisibility.getState().setVisible(v).catch(onFail())}
              trackColor={{ true: t.accent }}
              accessibilityLabel="Show switch prep"
            />
          </View>
        )}
      </Pressable>

      <ReorderableList
        data={scheduled}
        contentContainerStyle={{ paddingBottom: 24 }}
        header={
          <View style={{ marginBottom: 8 }}>
            <PrepCard />
            <Text style={[styles.section, { color: t.textDim }]}>Tasks for today</Text>
            <TaskAdder date={today} />
            {overdue.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                sub={`Overdue · was due ${MONTH_NAMES[fromKey(task.date).getMonth()].slice(0, 3)} ${fromKey(task.date).getDate()}`}
                onToggle={() => toggleTask(task.id).catch(onFail())}
                onDelete={() => removeTask(task.id).catch(onFail())}
                onMoveToToday={() => reschedule(task.id, today).catch(onFail())}
                onMoveToTomorrow={() => reschedule(task.id, tomorrow).catch(onFail())}
              />
            ))}
            {todayTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={() => toggleTask(task.id).catch(onFail())}
                onDelete={() => removeTask(task.id).catch(onFail())}
                onMoveToTomorrow={() => reschedule(task.id, tomorrow).catch(onFail())}
              />
            ))}
            {scheduled.length > 0 && <Text style={[styles.section, { color: t.textDim, marginTop: 12 }]}>Routines</Text>}
          </View>
        }
        onReorder={(ids) => reorder(ids).catch(onFail())}
        renderItem={(item, dragProps) => (
          <RoutineRow
            routine={item}
            date={today}
            done={done.has(completionKey(item.id, today))}
            onToggle={() => toggle(item.id, today).catch(onFail())}
            dragProps={dragProps}
          />
        )}
        empty={
          ready && !hasTasks ? (
            <View style={styles.empty}>
              <Ionicons name="sparkles-outline" size={40} color={t.textDim} />
              <Text style={[styles.emptyTitle, { color: t.text }]}>
                {routines.some((r) => !r.archivedAt) ? 'Nothing scheduled today' : 'No routines yet'}
              </Text>
              <Pressable
                onPress={() => router.push('/routine-form')}
                style={[styles.cta, { backgroundColor: t.accent }]}
              >
                <Text style={styles.ctaText}>Add a routine</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
      {showReorderHint && (
        <Text style={{ color: t.textDim, fontSize: 12, textAlign: 'center', paddingBottom: 12 }}>
          Long-press and drag to reorder
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  greet: { fontSize: 15, fontWeight: '500' },
  date: { fontSize: 34, fontWeight: '800', marginBottom: 16 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 18, gap: 16, marginBottom: 20 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  big: { fontSize: 36, fontWeight: '800' },
  small: { fontSize: 13 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill },
  prepToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14 },
  streakText: { fontWeight: '700', fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  cta: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: radius.pill, marginTop: 4 },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
