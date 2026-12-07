import { addDays } from './date';
import { DSA_DAYS, LLD_TOPICS, WEEKEND_EXTRAS, type LldPart, type LldTopic } from './prepContent';

export type PrepKind = 'dsa' | 'lld';

export type PrepStep = { id: string; title: string };

/** Without `steps` the item itself is the checkbox; with steps it is done once every step is. */
export type PrepItem = {
  id: string; // `${date}.${slot}`: stable, it is the key of the stored check
  kind: PrepKind;
  title: string;
  detail?: string;
  badge?: string; // e.g. "Day 1/2 · Design"
  /** Planned effort in minutes. */
  minutes: number;
  steps: PrepStep[];
};

export type PrepDay = {
  date: string;
  /** Calendar week of the plan (1 = the week of Dec 7), null on rest days (there are none today). */
  week: number | null;
  focus: string;
  rest: boolean;
  items: PrepItem[];
};

/** First day of the plan: Monday Dec 7, 2026. One day per DSA entry, so the plan ends Jan 7, 2027. */
const START = '2026-12-07';

const step = (itemId: string, i: number, title: string): PrepStep => ({ id: `${itemId}.${i + 1}`, title });

function dsaItems(date: string, d: (typeof DSA_DAYS)[number]): PrepItem[] {
  const core: PrepItem[] = d.problems.map((prob, k): PrepItem => {
    const id = `${date}.p${k + 1}`;
    return {
      id,
      kind: 'dsa',
      title: prob.title,
      detail: prob.pattern,
      badge: k === 0 ? `${d.topic} · 35–40 min` : `${d.topic} · 20–30 min`,
      minutes: k === 0 ? 40 : 30,
      steps: [],
    };
  });
  const x = WEEKEND_EXTRAS[date];
  if (!x) return core;
  const extra: PrepItem = {
    id: `${date}.p3`,
    kind: 'dsa',
    title: x.title,
    detail: x.pattern,
    badge: `${d.topic} · Weekend extra · 30 min`,
    minutes: 30,
    steps: [],
  };
  return [...core, extra];
}

const PART_MINUTES: Record<LldPart, number> = { design: 75, code: 100, full: 150, extend: 90 };

function partSteps(t: LldTopic, part: LldPart): string[] {
  const code = [
    'Write complete working Java code',
    t.codeFocus,
    `Java on the fly: ${t.java}`,
    'Test cases: happy path and edge cases',
    'Invalid input and failure handling',
    `Extensions and trade-offs: ${t.extensions}`,
  ];
  switch (part) {
    case 'design':
      return ['Clarify requirements and scope', 'Entities and responsibilities', 'Interfaces and class relationships', t.designFocus];
    case 'code':
      return code;
    case 'extend':
      return t.extendSteps ?? [];
    case 'full':
      return [
        'Clarify requirements, entities and interfaces',
        t.designFocus,
        'Write complete working Java code',
        t.codeFocus,
        `Java on the fly: ${t.java}`,
        'Test cases: happy path and edge cases',
        `Extensions and trade-offs: ${t.extensions}`,
      ];
  }
}

const PART_LABEL: Record<LldPart, string> = { design: 'Design', code: 'Code', extend: 'Concurrency & extensions', full: 'Design + code' };

type LldSession = { topic: LldTopic; part: LldPart; badge: string };

/** Every evening session in order: a topic's parts are on consecutive days. */
function lldSessions(): LldSession[] {
  return LLD_TOPICS.flatMap((topic) =>
    topic.parts.map((part, i) => ({
      topic,
      part,
      badge: topic.parts.length === 1 ? 'Full session · Design + code' : `Day ${i + 1}/${topic.parts.length} · ${PART_LABEL[part]}`,
    })),
  );
}

function lldItem(date: string, s: LldSession): PrepItem {
  const id = `${date}.ld`;
  return {
    id,
    kind: 'lld',
    title: `LLD: ${s.topic.name}`,
    detail: s.topic.patterns,
    badge: s.badge,
    minutes: PART_MINUTES[s.part],
    steps: partSteps(s.topic, s.part).map((title, i) => step(id, i, title)),
  };
}

function buildPlan(): PrepDay[] {
  const sessions = lldSessions();
  if (sessions.length !== DSA_DAYS.length) throw new Error(`prep plan mismatch: ${DSA_DAYS.length} DSA days vs ${sessions.length} LLD sessions`);
  return DSA_DAYS.map((dsa, i) => {
    const date = addDays(START, i);
    const lld = sessions[i];
    return {
      date,
      week: Math.floor(i / 7) + 1,
      focus: `${dsa.topic} · ${lld.topic.name}`,
      rest: false,
      items: [...dsaItems(date, dsa), lldItem(date, lld)],
    };
  });
}

/** Every day of the plan in calendar order. */
export const PREP_PLAN: PrepDay[] = buildPlan();
export const PREP_START = PREP_PLAN[0].date;
export const PREP_END = PREP_PLAN[PREP_PLAN.length - 1].date;
