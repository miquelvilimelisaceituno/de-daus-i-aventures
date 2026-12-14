import { signal } from '@angular/core';
import { Encounter } from '../encounter.model';

export function fakeResource<T>(initial: T, { isLoading = false, error = undefined as unknown } = {}) {
  const value = signal(initial);
  const reloads = signal(0);
  return {
    value,
    set: (next: T) => value.set(next),
    update: (fn: (current: T) => T) => value.update(fn),
    isLoading: signal(isLoading),
    error: signal(error),
    reloads,
    reload: () => reloads.update((n) => n + 1),
  };
}

export const EMBOSCADA: Encounter = {
  id: 'en1',
  sessionId: 's3',
  session: { number: 3, title: 'El pont de Ponent' },
  position: 1,
  title: 'Emboscada al pont',
  type: 'combat',
  description: 'Els bandits surten de la boira.\nSón sis.',
  status: 'planned',
  location: { id: 'e1', type: 'location', name: 'El pont de Ponent', archivedAt: null, isSecret: false },
  participants: [
    { id: 'e2', type: 'npc', name: 'Brugal el Vell', archivedAt: null, isSecret: false },
    { id: 'e3', type: 'faction', name: 'La Mà Negra', archivedAt: null, isSecret: true },
  ],
};

export const TAVERNA: Encounter = {
  ...EMBOSCADA,
  id: 'en2',
  position: 2,
  title: 'La taverna',
  type: 'social',
  description: null,
  status: 'played',
  location: null,
  participants: [],
};

export const FUGIDA: Encounter = { ...TAVERNA, id: 'en3', position: 3, title: 'Fugida', type: 'exploration' };
