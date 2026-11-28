import { detectPRs, exerciseProgress, firstPRBadge, type PR } from '@/domain/records';
import { ex, set, workout } from '../testutils/workoutFixtures';

const typeOf = (id: string) => (id === 'pullup' ? ('bodyweight_reps' as const) : id === 'plank' ? ('duration' as const) : ('weight_reps' as const));
const kinds = (prs: PR[]) => prs.map((p) => p.kind).sort();

describe('detectPRs', () => {
  const history = [workout('2026-01-01', [ex('bench', [set(100, 5), set(60, 12, { type: 'warmup' })])])];

  it('has no PRs for an exercise with no history', () => {
    expect(detectPRs([], workout('2026-02-01', [ex('bench', [set(100, 5)])]), typeOf)).toEqual([]);
  });

  it('detects heaviest weight, 1RM, reps at weight and set volume', () => {
    const cur = workout('2026-02-01', [ex('bench', [set(105, 5)])]);
    expect(kinds(detectPRs(history, cur, typeOf))).toEqual(['oneRM', 'reps', 'setVolume', 'weight'].sort());
  });

  it('ties are not PRs', () => {
    expect(detectPRs(history, workout('2026-02-01', [ex('bench', [set(100, 5)])]), typeOf)).toEqual([]);
  });

  it('warm-up sets never count, in history or in the current workout', () => {
    // history warm-up 60×12 must not be the baseline for reps; current warm-up 200 must not be a PR
    const cur = workout('2026-02-01', [ex('bench', [set(200, 10, { type: 'warmup' }), set(100, 5)])]);
    expect(detectPRs(history, cur, typeOf)).toEqual([]);
    const lighter = workout('2026-02-01', [ex('bench', [set(60, 13)])]);
    // 60×13 beats all previous counted sets at ≥60 kg (100×5 only): most reps at a weight
    expect(kinds(detectPRs(history, lighter, typeOf))).toContain('reps');
  });

  it('ignores unfinished sets', () => {
    const cur = workout('2026-02-01', [ex('bench', [set(150, 5, { isCompleted: false })])]);
    expect(detectPRs(history, cur, typeOf)).toEqual([]);
  });

  it('awards each kind once per workout, to the best set', () => {
    const cur = workout('2026-02-01', [ex('bench', [set(110, 5), set(105, 5)])]);
    const weight = detectPRs(history, cur, typeOf).filter((p) => p.kind === 'weight');
    expect(weight).toHaveLength(1);
    expect(weight[0].value).toBe(110);
  });

  it('does not compare a workout with itself', () => {
    const cur = workout('2026-02-01', [ex('bench', [set(120, 5)])]);
    expect(kinds(detectPRs([...history, cur], cur, typeOf)).length).toBeGreaterThan(0);
  });

  it('reps-only and duration exercises', () => {
    const h = [workout('2026-01-01', [ex('pushup', [set(null, 20)]), ex('plank', [set(null, null, { durationSeconds: 60 })])])];
    const cur = workout('2026-02-01', [ex('pushup', [set(null, 25)]), ex('plank', [set(null, null, { durationSeconds: 75 })])]);
    const t = (id: string) => (id === 'pushup' ? ('reps_only' as const) : ('duration' as const));
    expect(detectPRs(h, cur, t).map((p) => `${p.exerciseId}:${p.kind}`).sort()).toEqual(['plank:duration', 'pushup:reps']);
  });
});

describe('exerciseProgress', () => {
  it('returns best weight, best 1RM and volume per date, excluding warm-ups', () => {
    const ws = [
      workout('2026-02-01', [ex('bench', [set(100, 5), set(90, 8)])]),
      workout('2026-01-01', [ex('bench', [set(80, 10), set(40, 10, { type: 'warmup' })]), ex('squat', [set(200, 1)])]),
    ];
    const p = exerciseProgress(ws, 'bench', 'weight_reps');
    expect(p.map((x) => x.date)).toEqual(['2026-01-01', '2026-02-01']);
    expect(p[0]).toMatchObject({ bestWeightKg: 80, volume: 800 });
    expect(p[0].best1RM).toBeCloseTo(80 * (1 + 10 / 30), 6);
    expect(p[1]).toMatchObject({ bestWeightKg: 100, volume: 500 + 720 });
  });
});

describe('firstPRBadge', () => {
  const typeOf = () => 'weight_reps' as const;
  const history = [workout('2026-01-01', [ex('bench', [set(80, 8)])])];
  const sets = (...s: ReturnType<typeof set>[]) => workout('2026-02-01', [ex('bench', s)], { endedAt: null });

  it('stays on the first record set while later sets keep improving (no trophy per set)', () => {
    const [s1, s2, s3] = [set(85, 8), set(87.5, 8), set(90, 8)];
    // Logging set by set: the badge never moves off set 1.
    expect(firstPRBadge(history, sets(s1), 'bench', typeOf)?.setId).toBe(s1.id);
    expect(firstPRBadge(history, sets(s1, s2), 'bench', typeOf)?.setId).toBe(s1.id);
    expect(firstPRBadge(history, sets(s1, s2, s3), 'bench', typeOf)?.setId).toBe(s1.id);
  });

  it('lists the kinds hit by that first set', () => {
    const s1 = set(85, 8);
    expect(firstPRBadge(history, sets(s1), 'bench', typeOf)?.kinds).toEqual(expect.arrayContaining(['weight', 'oneRM']));
  });

  it('shows one line on the first set listing every kind the exercise hit, including ones set later', () => {
    // History best: 80 x 8. Set 1 is heavier (weight PR); set 3 is lighter but has more reps than 80 x 8 → a reps PR.
    const [s1, s2, s3] = [set(85, 5), set(60, 6), set(80, 12)];
    const badge = firstPRBadge(history, sets(s1, s2, s3), 'bench', typeOf);
    expect(badge?.setId).toBe(s1.id);
    expect(badge?.kinds).toEqual(expect.arrayContaining(['weight', 'reps']));
    const detected = detectPRs(history, sets(s1, s2, s3), typeOf);
    expect(detected.some((p) => p.setId === s3.id && p.kind === 'reps')).toBe(true); // the reps record really is on set 3
  });

  it('skips sets that are not records and unticked sets', () => {
    const [s1, s2, s3] = [set(80, 8), set(95, 8, { isCompleted: false }), set(85, 8)];
    expect(firstPRBadge(history, sets(s1, s2, s3), 'bench', typeOf)?.setId).toBe(s3.id);
  });

  it('is null with nothing to beat, with no record, or for an exercise that is not in the workout', () => {
    expect(firstPRBadge([], sets(set(85, 8)), 'bench', typeOf)).toBeNull();
    expect(firstPRBadge(history, sets(set(70, 8)), 'bench', typeOf)).toBeNull();
    expect(firstPRBadge(history, sets(set(85, 8)), 'squat', typeOf)).toBeNull();
  });
});
