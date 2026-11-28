import { create } from 'zustand';
import type { SettingsRepository } from '@/data/repository';
import { sqliteSettingsRepo } from '@/data/sqliteRepository';
import { parsePrepVisible, PREP_VISIBLE_KEY } from '@/domain/prep';

const repo: SettingsRepository = sqliteSettingsRepo;

type State = {
  visible: boolean;
  load: () => Promise<void>;
  setVisible: (visible: boolean) => Promise<void>;
};

/** The "show switch prep" toggle (long-press the "done today" card on the Today tab). Persists across launches. */
export const usePrepVisibility = create<State>((set, get) => ({
  visible: true,
  async load() {
    set({ visible: parsePrepVisible(await repo.getValue(PREP_VISIBLE_KEY)) });
  },
  async setVisible(visible) {
    const prev = get().visible;
    set({ visible }); // optimistic
    try {
      await repo.setValue(PREP_VISIBLE_KEY, visible ? '1' : '0');
    } catch (e) {
      set({ visible: prev });
      throw e;
    }
  },
}));
