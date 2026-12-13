import type { EncounterType, EntityType } from '../generated/prisma/enums';
import type { IdeasPrompt } from './claude-client';

// Muntatge del prompt de les idees (F7, HU-71). Funció pura: es prova sense BD ni Claude.
// No hi va mai cap id, cap membre ni cap nom o correu d'usuari (D57).

/** Descripció de cada entitat, com a màxim (HU-71). */
export const ENTITY_DESCRIPTION_MAX = 300;
/** Només les últimes sessions jugades porten la descripció dels encontres (HU-71). */
export const SESSIONS_WITH_DESCRIPTIONS = 3;
/** Mida màxima del text de la campanya: unes 15.000 tokens, sempre al tram barat (HU-71). */
export const MAX_CONTEXT_CHARS = 60_000;

export interface StoryEncounter {
  title: string;
  type: EncounterType;
  description: string | null;
  location: { name: string } | null;
  participants: { entity: { name: string } }[];
}

export interface Story {
  campaignName: string;
  played: { number: number; title: string; summary: string | null; encounters: StoryEncounter[] }[];
  next: { number: number; title: string; startsAt: Date; encounters: StoryEncounter[] } | null;
  entities: { type: EntityType; name: string; description: string | null; isSecret: boolean }[];
}

const TYPE_LABELS: Record<EncounterType, string> = {
  combat: 'combat',
  social: 'social',
  exploration: 'exploració',
  discovery: 'descobriment',
};

const ENTITY_LABELS: Record<EntityType, string> = {
  npc: 'PNJ',
  location: 'Lloc',
  faction: 'Facció',
};

export const SYSTEM_PROMPT = `Ets un ajudant per a un màster de Dungeons & Dragons que prepara la propera sessió de la seva campanya.
Reps la història jugada fins ara, la propera sessió i el compendi de la campanya. Les entitats marcades [SECRETA] només les coneix el màster: les pots fer servir.

Proposa exactament 3 idees perquè el màster les desenvolupi ell mateix. Són llavors, no escenes acabades:
- type: un d'aquests tipus d'encontre: combat, social, exploration o discovery. Varia'ls si el màster no demana el contrari.
- title: un títol curt, de 60 caràcters com a màxim.
- seed: UNA sola frase de 200 caràcters com a màxim, oberta: una pregunta, una imatge o un «I si…?». No desenvolupis l'escena, ni diàlegs, ni estadístiques, ni la solució.
- entities: fins a 3 noms del compendi implicats, escrits exactament com hi surten. Pot ser una llista buida.

Aprofita els fils oberts, els secrets i els personatges que fa temps que no surten. No repeteixis els encontres que ja estan planificats. Si el màster diu què vol preparar, totes les idees hi han d'anar.
Escriu en català.`;

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

function encounterLines(encounter: StoryEncounter, withDescription: boolean): string[] {
  const details = [`[${TYPE_LABELS[encounter.type]}] ${encounter.title}`];
  if (encounter.location) details.push(`lloc: ${encounter.location.name}`);
  if (encounter.participants.length > 0) {
    details.push(`participants: ${encounter.participants.map((p) => p.entity.name).join(', ')}`);
  }
  const lines = [`- ${details.join(' · ')}`];
  if (withDescription && encounter.description?.trim()) lines.push(`  ${oneLine(encounter.description)}`);
  return lines;
}

/**
 * El text de la campanya. `describedFrom`: les sessions amb número igual o més gran porten la
 * descripció dels seus encontres.
 */
function storyText(story: Story, focus: string | undefined, describedFrom: number): string {
  const lines = [`# Campanya «${story.campaignName}»`, '', '## Sessions jugades'];
  if (story.played.length === 0) lines.push('Encara no s\'ha jugat cap sessió.');
  for (const session of story.played) {
    lines.push('', `### Sessió ${session.number} · ${session.title}`);
    if (session.summary?.trim()) lines.push(oneLine(session.summary));
    for (const encounter of session.encounters) {
      lines.push(...encounterLines(encounter, session.number >= describedFrom));
    }
  }

  lines.push('', '## Propera sessió');
  if (!story.next) {
    lines.push('Encara no hi ha cap sessió programada.');
  } else {
    lines.push(`Sessió ${story.next.number} · ${story.next.title}`);
    if (story.next.encounters.length === 0) lines.push('Encara no té cap encontre planificat.');
    else lines.push('Encontres que el màster ja té planificats:');
    for (const encounter of story.next.encounters) lines.push(...encounterLines(encounter, false));
  }

  lines.push('', '## Compendi');
  for (const entity of story.entities) {
    const secret = entity.isSecret ? ' [SECRETA]' : '';
    const description = entity.description?.trim() ? `: ${cut(oneLine(entity.description), ENTITY_DESCRIPTION_MAX)}` : '';
    lines.push(`- [${ENTITY_LABELS[entity.type]}] ${entity.name}${secret}${description}`);
  }

  lines.push('', '## Què vol preparar el màster');
  lines.push(focus ?? 'No ho ha dit: tria tu el que doni més joc.');
  return lines.join('\n');
}

/**
 * Munta el prompt. Si el text passa de MAX_CONTEXT_CHARS, primer es treuen les descripcions
 * dels encontres, de la sessió més antiga a la més nova; si encara no hi cap, es talla.
 * El text del màster va al final perquè no es perdi mai.
 */
export function buildIdeasPrompt(story: Story, focus?: string): IdeasPrompt {
  const numbers = story.played.map((s) => s.number);
  const recent = numbers.slice(-SESSIONS_WITH_DESCRIPTIONS);
  // Llindars possibles: primer les 3 últimes amb descripció; després 2, 1 i cap.
  const thresholds = [...recent, Number.POSITIVE_INFINITY];

  let user = '';
  for (const describedFrom of thresholds) {
    user = storyText(story, focus, describedFrom);
    if (user.length <= MAX_CONTEXT_CHARS) return { system: SYSTEM_PROMPT, user };
  }

  const ending = `\n\n## Què vol preparar el màster\n${focus ?? 'No ho ha dit: tria tu el que doni més joc.'}`;
  const body = user.slice(0, user.lastIndexOf('\n\n## Què vol preparar el màster'));
  return { system: SYSTEM_PROMPT, user: `${body.slice(0, MAX_CONTEXT_CHARS - ending.length - 2)}…${ending}` };
}