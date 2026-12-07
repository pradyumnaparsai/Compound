import { addDays } from '@/domain/date';
import {
  CARRY_DAYS,
  agendaFor,
  agendaProgress,
  dayMinutes,
  dayStatus,
  formatMinutes,
  itemDone,
  itemKeys,
  itemProgress,
  parsePrepStarred,
  parsePrepVisible,
  prepEnabled,
  prepShown,
  prepStreak,
  serializePrepStarred,
  studyDayPosition,
  togglePrepStar,
  toggleTarget,
} from '@/domain/prep';
import { addFact, EMPTY_MEMORY } from '@/domain/memory';
import { PREP_END, PREP_PLAN, PREP_START, type PrepDay } from '@/domain/prepPlan';

const day = (date: string) => PREP_PLAN.find((d) => d.date === date)!;
const allKeys = (d: PrepDay) => new Set(d.items.flatMap(itemKeys));
const lldOf = (date: string) => day(date).items.find((i) => i.kind === 'lld')!;
const dsaOf = (date: string) => day(date).items.filter((i) => i.kind === 'dsa');

describe('plan calendar', () => {
  const items = PREP_PLAN.flatMap((d) => d.items.map((i) => ({ ...i, date: d.date })));

  it('runs Dec 7 - Jan 7, 32 consecutive study days with no rest days', () => {
    expect(PREP_START).toBe('2026-12-07');
    expect(PREP_END).toBe('2027-01-07');
    expect(PREP_PLAN).toHaveLength(32);
    PREP_PLAN.forEach((d, i) => expect(d.date).toBe(addDays(PREP_START, i)));
    expect(PREP_PLAN.some((d) => d.rest)).toBe(false);
  });

  it('only has DSA and LLD items: no HLD, fundamentals, behavioral, mock or revision', () => {
    expect(new Set(items.map((i) => i.kind))).toEqual(new Set(['dsa', 'lld']));
    expect(items.filter((i) => /mock|revision|revisit|STAR|HLD|fundamentals|drill/i.test(`${i.title} ${i.badge ?? ''}`))).toEqual([]);
  });

  it('gives every weekday 2 DSA problems and 1 LLD session, and every weekend day a third DSA problem', () => {
    for (const d of PREP_PLAN) {
      const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      const weekend = dow === 0 || dow === 6;
      expect([d.date, d.items.map((i) => i.kind)]).toEqual([d.date, weekend ? ['dsa', 'dsa', 'dsa', 'lld'] : ['dsa', 'dsa', 'lld']]);
    }
  });

  it('has globally unique item and step ids, none reusing an id of the previous plan', () => {
    const ids = PREP_PLAN.flatMap((d) => d.items.flatMap((i) => [i.id, ...i.steps.map((s) => s.id)]));
    expect(new Set(ids).size).toBe(ids.length);
    const slots = new Set(items.map((i) => i.id.split('.')[1]));
    expect(slots).toEqual(new Set(['p1', 'p2', 'p3', 'ld']));
  });

  it('numbers calendar weeks from Dec 7', () => {
    expect(day('2026-12-07').week).toBe(1);
    expect(day('2026-12-13').week).toBe(1);
    expect(day('2026-12-14').week).toBe(2);
    expect(day('2027-01-04').week).toBe(5);
    expect(day('2027-01-07').week).toBe(5);
  });
});

describe('DSA content', () => {
  const dsa = PREP_PLAN.flatMap((d) => d.items.filter((i) => i.kind === 'dsa').map((i) => ({ ...i, date: d.date })));
  const topicOf = (date: string) => day(date).focus.split(' · ')[0];

  it('schedules 72 distinct problems: 64 weekday ones plus 8 weekend extras', () => {
    expect(dsa).toHaveLength(72);
    expect(new Set(dsa.map((i) => i.title)).size).toBe(72);
    expect(dsa.filter((i) => i.badge?.includes('Weekend extra'))).toHaveLength(8);
  });

  it('puts one weekend extra on each of the 8 weekend days, after what it builds on', () => {
    const extras = dsa.filter((i) => i.badge?.includes('Weekend extra')).map((i) => [i.date, i.title]);
    expect(extras).toEqual([
      ['2026-12-12', 'Implement Trie (Prefix Tree)'],
      ['2026-12-13', 'Recover Binary Search Tree'],
      ['2026-12-19', 'Perfect Squares'],
      ['2026-12-20', 'Maximum Subarray'],
      ['2026-12-26', 'Palindrome Partitioning II'],
      ['2026-12-27', 'Jump Game'],
      ['2027-01-02', 'Accounts Merge'],
      ['2027-01-03', 'Path With Minimum Effort'],
    ]);
    const date = (title: string) => dsa.find((i) => i.title === title)!.date;
    // DSU and Dijkstra are taught before the extras that use them.
    expect(date('Number of Provinces') <= date('Accounts Merge')).toBe(true);
    expect(date('Network Delay Time') <= date('Path With Minimum Effort')).toBe(true);
    expect(date('Coin Change') <= date('Perfect Squares')).toBe(true);
    expect(date('Validate Binary Search Tree') <= date('Recover Binary Search Tree')).toBe(true);
  });

  it('does Trees (22) first, then DP (28), then Graphs (14) last', () => {
    const by = (topic: string) => PREP_PLAN.filter((d) => topicOf(d.date) === topic);
    expect(by('Trees').map((d) => d.date)).toEqual(PREP_PLAN.slice(0, 11).map((d) => d.date));
    expect(by('Trees')).toHaveLength(11);
    expect(by('DP')).toHaveLength(14);
    expect(by('Graphs')).toHaveLength(7);
    expect(by('Trees')[0].date).toBe('2026-12-07');
    expect(by('Trees')[10].date).toBe('2026-12-17');
    expect(by('DP')[0].date).toBe('2026-12-18');
    expect(by('DP')[13].date).toBe('2026-12-31');
    expect(by('Graphs')[0].date).toBe('2027-01-01');
    expect(by('Graphs')[6].date).toBe('2027-01-07');
  });

  it('covers the most-asked problems of each topic', () => {
    const titles = new Set(dsa.map((i) => i.title));
    for (const t of [
      // trees
      'Binary Tree Level Order Traversal',
      'Lowest Common Ancestor of a Binary Tree',
      'Validate Binary Search Tree',
      'Binary Tree Maximum Path Sum',
      'Serialize and Deserialize Binary Tree',
      'Construct Binary Tree from Preorder and Inorder Traversal',
      // DP
      'Coin Change',
      'Longest Increasing Subsequence',
      'Word Break',
      'Edit Distance',
      'Longest Common Subsequence',
      'Partition Equal Subset Sum',
      'Burst Balloons',
      // graphs
      'Number of Islands',
      'Accounts Merge',
      'Path With Minimum Effort',
      'Implement Trie (Prefix Tree)',
      'Maximum Subarray',
      'Course Schedule II',
      'Network Delay Time',
      'Word Ladder',
      'Number of Provinces',
      'Clone Graph',
    ]) {
      expect([t, titles.has(t)]).toEqual([t, true]);
    }
  });

  it('labels each problem with its pattern and a time badge', () => {
    for (const p of dsa) {
      expect(p.detail).toBeTruthy();
      expect(p.badge).toMatch(/^(Trees|DP|Graphs) · /);
    }
    expect(dsaOf('2026-12-07').map((p) => p.title)).toEqual(['Binary Tree Inorder Traversal', 'Binary Tree Level Order Traversal']);
  });
});

describe('LLD content', () => {
  const lld = PREP_PLAN.map((d) => ({ ...d, item: lldOf(d.date) }));
  const names = (titles: string[]) => titles.map((t) => t.replace('LLD: ', ''));

  it('covers every requested topic in the requested order', () => {
    const order = [...new Set(lld.map((d) => d.item.title))];
    expect(names(order)).toEqual([
      'Parking Lot',
      'Splitwise',
      'LRU Cache',
      'LFU Cache',
      'Thread-safe LRU Cache',
      'Vending Machine',
      'ATM',
      'Elevator System',
      'Text Editor with Undo/Redo',
      'In-memory File System',
      'Logger Framework',
      'Notification System',
      'Rate Limiter',
      'Pub-Sub / Message Queue',
      'Task Scheduler',
      'BookMyShow',
      'Meeting Room Scheduler',
      'Ride Sharing',
      'Food Delivery',
    ]);
  });

  it('schedules each topic on consecutive days', () => {
    const dates = (name: string) => lld.filter((d) => d.item.title === `LLD: ${name}`).map((d) => d.date);
    expect(dates('Parking Lot')).toEqual(['2026-12-07', '2026-12-08']);
    expect(dates('Splitwise')).toEqual(['2026-12-09', '2026-12-10']);
    expect(dates('LRU Cache')).toEqual(['2026-12-11']);
    expect(dates('LFU Cache')).toEqual(['2026-12-12']);
    expect(dates('Thread-safe LRU Cache')).toEqual(['2026-12-13']);
    expect(dates('Vending Machine')).toEqual(['2026-12-14', '2026-12-15']);
    expect(dates('ATM')).toEqual(['2026-12-16', '2026-12-17']);
    expect(dates('Elevator System')).toEqual(['2026-12-18', '2026-12-19']);
    expect(dates('Text Editor with Undo/Redo')).toEqual(['2026-12-20']);
    expect(dates('Rate Limiter')).toEqual(['2026-12-27']);
    expect(dates('BookMyShow')).toEqual(['2027-01-01', '2027-01-02']);
    expect(dates('Meeting Room Scheduler')).toEqual(['2027-01-03']);
    expect(dates('Ride Sharing')).toEqual(['2027-01-04', '2027-01-05', '2027-01-06']);
    expect(dates('Food Delivery')).toEqual(['2027-01-07']);
  });

  it('splits two-day topics into design, then code', () => {
    expect(lldOf('2026-12-07').badge).toBe('Day 1/2 · Design');
    expect(lldOf('2026-12-08').badge).toBe('Day 2/2 · Code');
    expect(lldOf('2027-01-06').badge).toBe('Day 3/3 · Concurrency & extensions');
    expect(lldOf('2026-12-12').badge).toBe('Full session · Design + code');
  });

  it('puts a full topic on each Sunday and a long session on every weekend day', () => {
    for (const d of PREP_PLAN) {
      const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      if (dow === 0 || dow === 6) expect([d.date, lldOf(d.date).minutes >= 100]).toEqual([d.date, true]);
      if (dow === 0) expect([d.date, lldOf(d.date).badge]).toEqual([d.date, 'Full session · Design + code']);
    }
  });

  it('teaches Java concepts on the fly: every code or full session has a "Java on the fly" step', () => {
    for (const d of lld) {
      const code = !d.item.badge!.includes('Design') || d.item.badge!.startsWith('Full');
      const hasJava = d.item.steps.some((s) => s.title.startsWith('Java on the fly: '));
      if (d.item.badge!.endsWith('Design')) expect([d.date, hasJava]).toEqual([d.date, false]);
      else if (code && !d.item.badge!.includes('extensions')) expect([d.date, hasJava]).toEqual([d.date, true]);
    }
    expect(lldOf('2026-12-13').steps.some((s) => /ReentrantLock/.test(s.title))).toBe(true);
    expect(lldOf('2026-12-17').steps.some((s) => /TreeMap/.test(s.title))).toBe(true);
  });

  it('names the patterns in the detail of each session', () => {
    expect(lldOf('2026-12-07').detail).toMatch(/Strategy.*Factory.*Singleton/);
    expect(lldOf('2026-12-16').detail).toMatch(/State.*Chain of Responsibility/);
    expect(lldOf('2026-12-20').detail).toMatch(/Command/);
    expect(lldOf('2026-12-21').detail).toMatch(/Composite/);
    expect(lldOf('2026-12-18').detail).toMatch(/SCAN \/ LOOK/);
  });

  it('gives every LLD session its own checklist steps', () => {
    for (const d of lld) expect(d.item.steps.length).toBeGreaterThanOrEqual(4);
  });
});

describe('plan load', () => {
  const items = PREP_PLAN.flatMap((d) => d.items);

  it('gives every item a positive planned time', () => {
    expect(items.every((i) => Number.isInteger(i.minutes) && i.minutes > 0)).toBe(true);
  });

  it('keeps every day realistic: 70 min of DSA plus an evening of 75-150 min; weekend days add a 30 min extra', () => {
    for (const d of PREP_PLAN) {
      const min = dayMinutes(d);
      const weekend = d.items.length === 4;
      expect([d.date, min >= 145 && min <= (weekend ? 250 : 220)]).toEqual([d.date, true]);
    }
  });

  it('formats minutes', () => {
    expect(formatMinutes(145)).toBe('2h 25m');
    expect(formatMinutes(120)).toBe('2h');
    expect(formatMinutes(45)).toBe('45m');
  });
});

describe('item completion', () => {
  const lld = lldOf('2026-12-07'); // design session: 4 steps
  const dsa = dsaOf('2026-12-07')[0];

  it('an item without steps is its own checkbox', () => {
    expect(itemKeys(dsa)).toEqual([dsa.id]);
    expect(itemDone(dsa, new Set())).toBe(false);
    expect(itemDone(dsa, new Set([dsa.id]))).toBe(true);
  });

  it('an item with steps is done only when every step is', () => {
    const keys = itemKeys(lld);
    expect(keys).toHaveLength(4);
    expect(itemProgress(lld, new Set(keys.slice(0, 2)))).toEqual({ done: 2, total: 4 });
    expect(itemDone(lld, new Set(keys.slice(0, 3)))).toBe(false);
    expect(itemDone(lld, new Set(keys))).toBe(true);
  });

  it('toggleTarget finishes everything, or clears a finished item', () => {
    expect(toggleTarget(lld, new Set([itemKeys(lld)[0]]))).toEqual({ keys: itemKeys(lld), done: true });
    expect(toggleTarget(lld, new Set(itemKeys(lld)))).toEqual({ keys: itemKeys(lld), done: false });
  });
});

describe('agendaFor / rollover', () => {
  const today = '2026-12-09';

  it('shows only own items on day one: nothing is behind it', () => {
    const a = agendaFor('2026-12-07', '2026-12-07', new Set());
    expect(a.carried).toEqual([]);
    expect(a.own).toEqual(day('2026-12-07').items);
  });

  it('shows only own items when nothing is behind', () => {
    const done = new Set([...allKeys(day('2026-12-07')), ...allKeys(day('2026-12-08'))]);
    const a = agendaFor(today, today, done);
    expect(a.carried).toEqual([]);
    expect(a.own).toEqual(day(today).items);
  });

  it('rolls unfinished items from recent days into today, oldest first', () => {
    const a = agendaFor(today, today, new Set());
    const froms = a.carried.map((c) => c.from);
    expect(froms).toEqual([...froms].sort());
    expect(new Set(froms)).toEqual(new Set(['2026-12-07', '2026-12-08']));
    expect(a.carried.length).toBe(day('2026-12-07').items.length + day('2026-12-08').items.length);
  });

  it('drops carried items once they are checked, even partly-done ones stay until finished', () => {
    const lld = lldOf('2026-12-08');
    const partial = new Set([...allKeys(day('2026-12-07')), ...itemKeys(lld).slice(0, 2)]);
    const a = agendaFor(today, today, partial);
    expect(a.carried.map((c) => c.item.id)).toContain(lld.id);
    const finished = new Set([...allKeys(day('2026-12-07')), ...allKeys(day('2026-12-08'))]);
    expect(agendaFor(today, today, finished).carried).toEqual([]);
  });

  it('only looks back CARRY_DAYS days', () => {
    const d = '2026-12-14';
    const a = agendaFor(d, d, new Set());
    const oldest = addDays(d, -CARRY_DAYS);
    expect(a.carried.every((c) => c.from >= oldest)).toBe(true);
    expect(a.carried.some((c) => c.from === oldest)).toBe(true);
  });

  it('does not carry into past or future days', () => {
    expect(agendaFor('2026-12-08', today, new Set()).carried).toEqual([]);
    expect(agendaFor('2026-12-10', today, new Set()).carried).toEqual([]);
  });

  it('never carries across a rest day', () => {
    const plan: PrepDay[] = [
      { ...day('2026-12-07') },
      { date: '2026-12-08', week: null, focus: 'Rest', rest: true, items: [] },
      { ...day('2026-12-09') },
    ];
    expect(agendaFor('2026-12-09', '2026-12-09', new Set(), plan).carried).toEqual([]);
    expect(agendaFor('2026-12-08', '2026-12-08', new Set(), plan).carried).toEqual([]);
  });

  it('is empty outside the plan', () => {
    const a = agendaFor('2026-12-06', '2026-12-06', new Set());
    expect(a.day).toBeUndefined();
    expect(a.own).toEqual([]);
    expect(agendaProgress(a, new Set())).toEqual({ done: 0, total: 0, fraction: 0, complete: false });
  });
});

describe('agendaProgress', () => {
  it('completes only when every item (own and carried) is done', () => {
    const today = '2026-12-08';
    const d1 = day('2026-12-07');
    const d2 = day(today);
    const checked = new Set(allKeys(d2));
    const a = agendaFor(today, today, checked);
    const p = agendaProgress(a, checked);
    expect(p.done).toBe(d2.items.length);
    expect(p.total).toBe(d2.items.length + d1.items.length);
    expect(p.complete).toBe(false);
    for (const k of allKeys(d1)) checked.add(k);
    const done = agendaProgress(agendaFor(today, today, checked), checked);
    expect(done).toMatchObject({ complete: true, fraction: 1 });
  });
});

describe('dayStatus', () => {
  const d = day('2026-12-07');
  it('reports rest / none / partial / done', () => {
    expect(dayStatus({ date: '2026-12-08', week: null, focus: 'Rest', rest: true, items: [] }, new Set())).toBe('rest');
    expect(dayStatus(d, new Set())).toBe('none');
    expect(dayStatus(d, new Set([d.items[0].id]))).toBe('partial');
    expect(dayStatus(d, allKeys(d))).toBe('done');
  });
});

describe('prepStreak', () => {
  const done = (...dates: string[]) => new Set(dates.flatMap((x) => [...allKeys(day(x))]));

  it('is 0 before the plan starts', () => {
    expect(prepStreak('2026-12-06', new Set())).toBe(0);
  });

  it('counts consecutive finished days; an unfinished today does not break it', () => {
    expect(prepStreak('2026-12-09', done('2026-12-07', '2026-12-08'))).toBe(2);
    expect(prepStreak('2026-12-09', done('2026-12-07', '2026-12-08', '2026-12-09'))).toBe(3);
  });

  it('breaks on a missed past day', () => {
    expect(prepStreak('2026-12-10', done('2026-12-07', '2026-12-09'))).toBe(1);
  });

  it('keeps counting the last day after the plan ends', () => {
    expect(prepStreak('2027-02-01', done('2027-01-06', '2027-01-07'))).toBe(2);
  });
});

describe('studyDayPosition', () => {
  it('numbers study days from 1 to 32', () => {
    expect(studyDayPosition('2026-12-07')).toEqual({ n: 1, total: 32 });
    expect(studyDayPosition('2026-12-31')).toEqual({ n: 25, total: 32 });
    expect(studyDayPosition(PREP_END)).toEqual({ n: 32, total: 32 });
  });
});

describe('prep revision stars', () => {
  it('round-trips starred ids and ignores malformed settings', () => {
    const starred = new Set(['2026-12-07.p1', '2026-12-08.p2']);
    expect(parsePrepStarred(serializePrepStarred(starred))).toEqual(starred);
    expect(parsePrepStarred('not json')).toEqual(new Set());
    expect(parsePrepStarred(JSON.stringify(['ok', 1, null, 'also ok']))).toEqual(new Set(['ok', 'also ok']));
  });

  it('toggles a question without mutating the previous set', () => {
    const before = new Set(['question-a']);
    const added = togglePrepStar(before, 'question-b');
    expect(added).toEqual(new Set(['question-a', 'question-b']));
    expect(before).toEqual(new Set(['question-a']));
    expect(togglePrepStar(added, 'question-b')).toEqual(new Set(['question-a']));
  });
});

describe('prepEnabled', () => {
  const named = (text: string) => addFact(EMPTY_MEMORY, 'name', text, 'n1').memory;

  it('is off with no saved name', () => {
    expect(prepEnabled(EMPTY_MEMORY)).toBe(false);
  });

  it('is on for Pradyumna however the name was saved', () => {
    expect(prepEnabled(named('Pradyumna'))).toBe(true);
    expect(prepEnabled(named('Pradyumna Parsai'))).toBe(true);
    expect(prepEnabled(named('call me pradyumna'))).toBe(true);
    expect(prepEnabled(named('PRADYUMNA'))).toBe(true);
  });

  it('is off for anyone else', () => {
    expect(prepEnabled(named('Alex'))).toBe(false);
    expect(prepEnabled(named('Not Pradyumna'))).toBe(false);
  });
});

describe('switch prep visibility toggle', () => {
  it('is shown unless it was explicitly hidden', () => {
    expect(parsePrepVisible(null)).toBe(true);
    expect(parsePrepVisible(undefined)).toBe(true);
    expect(parsePrepVisible('1')).toBe(true);
    expect(parsePrepVisible('0')).toBe(false);
  });

  it('needs both the owner and the toggle on', () => {
    expect(prepShown(true, true)).toBe(true);
    expect(prepShown(true, false)).toBe(false);
    expect(prepShown(false, true)).toBe(false);
  });
});
