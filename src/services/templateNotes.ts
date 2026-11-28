import { applyNotesToTemplate } from '@/domain/template';
import type { Workout } from '@/domain/workout';
import { useWorkoutLibraryStore } from '@/store/useWorkoutLibraryStore';

/**
 * After a live workout: writes the exercise notes you typed or cleared back to the template it came from, so they are
 * still there next session. Silent and best effort: a failure here must never block finishing the workout.
 */
export async function saveNotesToTemplate(workout: Workout): Promise<void> {
  if (!workout.templateId) return;
  try {
    const lib = useWorkoutLibraryStore.getState();
    const template = lib.templates.find((t) => t.id === workout.templateId);
    if (!template) return;
    const next = applyNotesToTemplate(template, workout);
    if (next !== template) await lib.saveTemplate(next);
  } catch (e) {
    console.warn('Saving exercise notes to the template failed', e);
  }
}
