import { create } from 'zustand';
import type { PrepRepository, SettingsRepository } from '@/data/repository';
import { sqlitePrepRepo, sqliteSettingsRepo } from '@/data/sqliteRepository';
import { parsePrepStarred, PREP_STARRED_KEY, serializePrepStarred, togglePrepStar, toggleTarget } from '@/domain/prep';
import type { PrepItem } from '@/domain/prepPlan';

const prepRepo: PrepRepository = sqlitePrepRepo;
const settings: SettingsRepository = sqliteSettingsRepo;

type State = {
  ready: boolean;
  checked: ReadonlySet<string>;
  starred: ReadonlySet<string>;
  load: () => Promise<void>;
  /** Checkbox on an item: finishes all its steps, or clears them if it was already finished. */
  toggleItem: (item: PrepItem) => Promise<void>;
  /** Checkbox on one step of a multi-step item. */
  toggleStep: (stepId: string) => Promise<void>;
  /** Stars a DSA question for later revision. */
  toggleStar: (item: PrepItem) => Promise<void>;
};

function applied(checked: ReadonlySet<string>, keys: string[], done: boolean): Set<string> {
  const next = new Set(checked);
  for (const k of keys) {
    if (done) next.add(k);
    else next.delete(k);
  }
  return next;
}

export const usePrepStore = create<State>((set, get) => {
  async function write(keys: string[], done: boolean) {
    set({ checked: applied(get().checked, keys, done) }); // optimistic
    try {
      await prepRepo.setMany(keys, done);
    } catch (e) {
      await get().load();
      throw e;
    }
  }

  return {
    ready: false,
    checked: new Set(),
    starred: new Set(),

    async load() {
      const [checked, rawStarred] = await Promise.all([prepRepo.list(), settings.getValue(PREP_STARRED_KEY)]);
      set({ checked: new Set(checked), starred: parsePrepStarred(rawStarred), ready: true });
    },

    toggleItem(item) {
      const { keys, done } = toggleTarget(item, get().checked);
      return write(keys, done);
    },

    toggleStep(stepId) {
      return write([stepId], !get().checked.has(stepId));
    },

    async toggleStar(item) {
      if (item.kind !== 'dsa') return;
      const next = togglePrepStar(get().starred, item.id);
      set({ starred: next });
      try {
        await settings.setValue(PREP_STARRED_KEY, serializePrepStarred(next));
      } catch (e) {
        await get().load();
        throw e;
      }
    },
  };
});
