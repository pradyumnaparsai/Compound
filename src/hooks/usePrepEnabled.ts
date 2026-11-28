import { useMemo } from 'react';
import { prepEnabled, prepShown } from '@/domain/prep';
import { useMemoryStore } from '@/store/useMemoryStore';
import { usePrepVisibility } from '@/store/usePrepVisibility';

/** Whether the switch-prep feature belongs to the current user (see `prepEnabled`), regardless of the hide toggle. */
export function usePrepOwner(): boolean {
  const memory = useMemoryStore((s) => s.memory);
  return useMemo(() => prepEnabled(memory), [memory]);
}

/** Whether switch prep is visible right now: the owner's feature, and not hidden from the Today tab. */
export function usePrepEnabled(): boolean {
  const owner = usePrepOwner();
  const visible = usePrepVisibility((s) => s.visible);
  return prepShown(owner, visible);
}
