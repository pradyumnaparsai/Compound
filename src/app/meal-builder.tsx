import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { InlineNotice } from '@/components/InlineNotice';
import { MicButton } from '@/components/MicButton';
import { notifyError } from '@/components/notify';
import { Screen } from '@/components/Screen';
import { friendlyError } from '@/domain/errors';
import { MEAL_SLOTS, slotForTime, totalsOf, type MealSlot } from '@/domain/meal';
import { dateToTime, editSchedule, formatTime, parseTime, templateFromItems, timeToDate, WEEKDAY_NAMES, type MealSchedule } from '@/domain/mealSchedule';
import { mergeTranscript } from '@/domain/voice';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { AnalysisCancelled, analyzeMeal } from '@/services/mealAnalyzer';
import { useMealDraft } from '@/store/useMealDraft';
import { useMealStore } from '@/store/useMealStore';
import { radius, useTheme } from '@/theme';
import { newId } from '@/domain/id';

const TIME_PRESETS = ['07:00', '08:00', '12:30', '16:00', '19:30', '21:00'];

export default function MealBuilder() {
  const t = useTheme();
  const { id, fromMeal } = useLocalSearchParams<{ id?: string; fromMeal?: string }>();
  const { saved, schedules, meals, saveTemplate, updateTemplate, addSchedule, updateSchedule, removeSchedule } = useMealStore();
  const existing = id ? saved.find((m) => m.id === id) : undefined;
  const existingSchedule = existing ? schedules.find((s) => s.savedMealId === existing.id) : undefined;
  // "Create meal" on a logged diary entry: start a new meal from what was eaten.
  const source = !existing && fromMeal ? meals.find((m) => m.id === fromMeal) : undefined;
  const items = useMealDraft((s) => s.items);

  const [title, setTitle] = useState(existing?.title ?? source?.title.slice(0, 40) ?? '');
  const [auto, setAuto] = useState(!!existingSchedule?.enabled);
  const [timeText, setTimeText] = useState(existingSchedule?.time ?? '08:00');
  const [everyDay, setEveryDay] = useState(!existingSchedule?.days || existingSchedule.days.length === 0);
  const [days, setDays] = useState<number[]>(existingSchedule?.days?.length ? existingSchedule.days : [1, 2, 3, 4, 5]);
  const [slotPick, setSlotPick] = useState<MealSlot | null>(existingSchedule?.slot ?? null);
  const [saving, setSaving] = useState(false);

  // AI: describe the meal in words (or speak it) and the items are added to the list.
  const [aiText, setAiText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiAbort = useRef<AbortController | null>(null);
  useEffect(() => () => aiAbort.current?.abort(), []);

  // Start from the meal's items when editing, from the logged meal's items when creating from one, otherwise empty.
  useEffect(() => {
    useMealDraft.getState().reset(existing?.ingredients ?? source?.ingredients ?? []);
    return () => useMealDraft.getState().reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, fromMeal]);

  const time = parseTime(timeText);
  const pickerValue = useMemo(() => timeToDate(timeText), [timeText]);
  const tot = totalsOf(items);
  const canSave = !saving && items.length > 0 && title.trim().length > 0 && (!auto || (time !== null && (everyDay || days.length > 0)));
  // The section the auto-logged meal goes to: the user's pick, else what the time suggests.
  const slot: MealSlot = slotPick ?? slotForTime(pickerValue);

  const addFood = (mode: 'search' | 'scan') => router.push(`/scan?mode=${mode}&target=builder` as Href);

  const runAi = async (spoken?: string) => {
    if (aiBusy) {
      aiAbort.current?.abort(); // the send button doubles as Stop while analysing
      return;
    }
    const text = (spoken ?? aiText).trim();
    if (!text) return;
    Keyboard.dismiss();
    const ctrl = new AbortController();
    aiAbort.current = ctrl;
    setAiBusy(true);
    setAiError(null);
    try {
      const r = await analyzeMeal({ note: text, signal: ctrl.signal });
      if (aiAbort.current !== ctrl) return;
      for (const ing of r.ingredients) useMealDraft.getState().add(ing);
      if (!title.trim()) setTitle(r.title.slice(0, 40));
      setAiText('');
    } catch (e) {
      if (e instanceof AnalysisCancelled || aiAbort.current !== ctrl) return;
      console.warn('Meal builder AI failed', e);
      setAiError(friendlyError(e, 'Could not analyze that. Please try again.'));
    } finally {
      if (aiAbort.current === ctrl) {
        aiAbort.current = null;
        setAiBusy(false);
      }
    }
  };

  const voice = useVoiceInput(
    (spoken) => {
      const merged = mergeTranscript(aiText, spoken);
      setAiText(merged);
      setAiError(null);
      if (!aiBusy) void runAi(merged); // speak → items, no extra tap
    },
    (e) => setAiError(friendlyError(e, 'Voice input failed. Please try again.')),
  );

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const tpl = templateFromItems(
        { id: existing?.id ?? newId(), createdAt: existing?.createdAt ?? new Date().toISOString() },
        title,
        items,
      );
      if (existing) await updateTemplate(tpl);
      else await saveTemplate(tpl);

      if (auto && time) {
        const base = { time, days: everyDay ? null : [...days].sort((a, b) => a - b), slot };
        if (existingSchedule) {
          await updateSchedule(editSchedule(existingSchedule, base, new Date().toISOString()));
        } else {
          const s: MealSchedule = { id: newId(), savedMealId: tpl.id, enabled: true, createdAt: new Date().toISOString(), lastApplied: null, ...base };
          await addSchedule(s);
        }
      } else if (existingSchedule) {
        await removeSchedule(existingSchedule.id);
      }
      router.back();
    } catch (e) {
      notifyError(e, 'Could not save', 'Could not save this meal. Please try again.');
      setSaving(false);
    }
  };

  const card = [styles.card, { backgroundColor: t.surface, borderColor: t.border }];

  return (
    <Screen padBottom>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.head}>
          <Text style={[styles.heading, { color: t.text }]}>{existing ? 'Edit meal' : 'New meal'}</Text>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={{ color: t.accent, fontWeight: '600' }}>Cancel</Text>
          </Pressable>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
          <Text style={[styles.label, { color: t.textDim }]}>Name</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Protein shake"
            placeholderTextColor={t.textDim}
            maxLength={40}
            autoFocus={!existing}
            style={[styles.input, { backgroundColor: t.surface, borderColor: t.border, color: t.text }]}
          />

          <Text style={[styles.label, { color: t.textDim }]}>Foods</Text>
          {items.length === 0 ? (
            <Text style={{ color: t.textDim, marginBottom: 8 }}>No foods yet. Search or scan to add items.</Text>
          ) : (
            <View style={card}>
              {items.map((it, i) => (
                <View key={`${it.name}-${i}`} style={[styles.itemRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.text, fontSize: 15, fontWeight: '600' }} numberOfLines={2}>
                      {it.name}
                    </Text>
                    <Text style={{ color: t.textDim, fontSize: 12 }}>
                      {it.estimated_quantity} · {it.calories} kcal · {it.protein_g} g P
                    </Text>
                  </View>
                  <Pressable onPress={() => useMealDraft.getState().remove(i)} hitSlop={10} accessibilityLabel={`Remove ${it.name}`}>
                    <Ionicons name="close-circle" size={22} color={t.textDim} />
                  </Pressable>
                </View>
              ))}
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '800', marginTop: 10 }}>
                {tot.calories} kcal · {tot.proteinG} g protein
              </Text>
              <Text style={{ color: t.textDim, fontSize: 12, marginTop: 2 }}>
                Carbs {tot.carbsG} g · Fat {tot.fatG} g
              </Text>
            </View>
          )}
          <View style={[styles.composer, { backgroundColor: t.surface, borderColor: t.border }]}>
            <TextInput
              value={aiText}
              onChangeText={setAiText}
              placeholder="Describe it with AI — “30 g whey, 250 ml milk”"
              placeholderTextColor={t.textDim}
              multiline
              editable={!aiBusy}
              style={[styles.composerInput, { color: t.text }]}
            />
            <MicButton state={voice.state} onPress={voice.toggle} />
            <Pressable
              disabled={!aiBusy && aiText.trim() === ''}
              onPress={() => void runAi()}
              style={[styles.send, { backgroundColor: t.accent, opacity: !aiBusy && aiText.trim() === '' ? 0.35 : 1 }]}
              accessibilityLabel={aiBusy ? 'Cancel AI analysis' : 'Add foods with AI'}
            >
              {aiBusy ? (
                <>
                  <ActivityIndicator color="#fff" size="small" style={StyleSheet.absoluteFill} />
                  <Ionicons name="stop" size={10} color="#fff" />
                </>
              ) : (
                <Ionicons name="sparkles" size={16} color="#fff" />
              )}
            </Pressable>
          </View>
          {aiError && <InlineNotice message={aiError} onDismiss={() => setAiError(null)} />}
          <View style={styles.row}>
            <Pressable onPress={() => addFood('search')} style={[styles.addBtn, { backgroundColor: t.accentSoft }]}>
              <Ionicons name="search-outline" size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700' }}>Search food</Text>
            </Pressable>
            <Pressable onPress={() => addFood('scan')} style={[styles.addBtn, { backgroundColor: t.accentSoft }]}>
              <Ionicons name="barcode-outline" size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700' }}>Scan barcode</Text>
            </Pressable>
          </View>

          <View style={[styles.switchRow, { backgroundColor: t.surface, borderColor: t.border }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>Log automatically</Text>
              <Text style={{ color: t.textDim, fontSize: 12, marginTop: 2 }}>Added to your diary at the set time.</Text>
            </View>
            <Switch value={auto} onValueChange={setAuto} trackColor={{ true: t.accent }} />
          </View>

          {auto && (
            <>
              <Text style={[styles.label, { color: t.textDim }]}>Time</Text>
              <View style={[styles.dial, { backgroundColor: t.surface, borderColor: t.border }]}>
                <DateTimePicker
                  value={pickerValue}
                  mode="time"
                  display="spinner"
                  accentColor={t.accent}
                  themeVariant={t.dark ? 'dark' : 'light'}
                  onValueChange={(_e, d) => setTimeText(dateToTime(d))}
                />
              </View>
              <View style={styles.chips}>
                {TIME_PRESETS.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setTimeText(p)}
                    style={[styles.chip, { backgroundColor: time === p ? t.accent : t.surface, borderColor: time === p ? t.accent : t.border }]}
                  >
                    <Text style={{ color: time === p ? '#fff' : t.text, fontWeight: '600', fontSize: 13 }}>{formatTime(p)}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.label, { color: t.textDim, marginTop: 8 }]}>Add to</Text>
              <View style={styles.slotRow}>
                {MEAL_SLOTS.map((s) => (
                  <Pressable
                    key={s.key}
                    onPress={() => setSlotPick(s.key)}
                    style={[styles.slotPill, { backgroundColor: slot === s.key ? t.accent : t.surface, borderColor: slot === s.key ? t.accent : t.border }]}
                    accessibilityState={{ selected: slot === s.key }}
                  >
                    <Text style={{ color: slot === s.key ? '#fff' : t.text, fontSize: 13, fontWeight: '700' }}>{s.label}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={[styles.switchRow, { backgroundColor: t.surface, borderColor: t.border, marginTop: 16 }]}>
                <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>Every day</Text>
                <Switch value={everyDay} onValueChange={setEveryDay} trackColor={{ true: t.accent }} />
              </View>
              {!everyDay && (
                <View style={styles.chips}>
                  {WEEKDAY_NAMES.map((label, i) => {
                    const on = days.includes(i);
                    return (
                      <Pressable
                        key={label}
                        onPress={() => setDays(on ? days.filter((d) => d !== i) : [...days, i])}
                        style={[styles.chip, { backgroundColor: on ? t.accent : t.surface, borderColor: on ? t.accent : t.border }]}
                      >
                        <Text style={{ color: on ? '#fff' : t.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <Text style={{ color: t.textDim, fontSize: 12, marginTop: 12 }}>
                iOS can’t run the app in the background, so the meal is logged (stamped at the set time, under the section above) the next time you open Compound after that time. Only today is logged; missed days are skipped. A schedule starts from its next occurrence.
              </Text>
            </>
          )}
        </ScrollView>

        <Pressable
          disabled={!canSave}
          onPress={save}
          style={[styles.save, { backgroundColor: t.success, opacity: canSave ? 1 : 0.4 }]}
        >
          <Text style={{ color: '#06231B', fontWeight: '800' }}>{existing ? 'Save changes' : 'Save meal'}</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  heading: { fontSize: 28, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  input: { borderWidth: 1, borderRadius: radius.md, padding: 14, fontSize: 17, marginBottom: 16 },
  card: { borderWidth: 1, borderRadius: radius.md, padding: 14, marginBottom: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: 8, marginTop: 8, marginBottom: 20, flexWrap: 'wrap' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 10 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderRadius: radius.md, borderWidth: 1, marginBottom: 16 },
  dial: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden', marginBottom: 12 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: 8, marginTop: 8 },
  composerInput: { flex: 1, fontSize: 15, minHeight: 36, maxHeight: 110, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 8 },
  send: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  slotRow: { flexDirection: 'row', gap: 8 },
  slotPill: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1 },
  save: { borderRadius: radius.md, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
});
