import { EncounterType } from '../diary/encounter.model';

export interface Idea {
  type: EncounterType;
  title: string;
  seed: string;
  entities: { name: string; id: string | null }[];
}