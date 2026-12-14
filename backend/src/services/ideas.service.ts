import { AiNotConfiguredError, claude } from '../ai/claude-client';
import { buildIdeasPrompt, type Story } from '../ai/ideas-prompt';
import { searchKey } from '../db/search-key';
import type { EncounterType } from '../generated/prisma/enums';
import { HttpError } from '../http/http-error';
import * as ideasRepository from '../repositories/ideas.repository';
import { IDEAS_COUNT, MAX_IDEA_ENTITIES, type ClaudeIdeas, type IdeasRequest } from '../schemas/ideas.schemas';
import type { CampaignMember } from './campaign-member';

export const TITLE_MAX = 60;
export const SEED_MAX = 200;
export const MAX_REQUESTS_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

export const FAILED_MESSAGE = "No s'han pogut generar les idees. Torna-ho a provar d'aquí a una estona.";

export interface Idea {
  type: EncounterType;
  title: string;
  seed: string;
  entities: { name: string; id: string | null }[];
}

const inFlight = new Set<string>();
const requestTimes = new Map<string, number[]>();

export function resetIdeasLimits() {
  inFlight.clear();
  requestTimes.clear();
}

const cut = (text: string, max: number) => {
  const clean = text.trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

export function toIdeas(raw: ClaudeIdeas, compendium: { id: string; name: string }[]): Idea[] {
  const byKey = new Map(compendium.map((entity) => [searchKey(entity.name), entity]));
  return raw.ideas.slice(0, IDEAS_COUNT).map((idea) => {
    const seen = new Set<string>();
    const entities = idea.entities
      .map((name) => name.trim())
      .filter((name) => {
        const key = searchKey(name);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, MAX_IDEA_ENTITIES)
      .map((name) => {
        const match = byKey.get(searchKey(name));
        return match ? { name: match.name, id: match.id } : { name, id: null };
      });
    return { type: idea.type, title: cut(idea.title, TITLE_MAX), seed: cut(idea.seed, SEED_MAX), entities };
  });
}

function reserve(campaignId: string, now: number) {
  if (inFlight.has(campaignId)) {
    throw new HttpError(409, 'Ja s\'estan generant idees. Espera que acabin.');
  }
  const recent = (requestTimes.get(campaignId) ?? []).filter((time) => now - time < HOUR_MS);
  if (recent.length >= MAX_REQUESTS_PER_HOUR) {
    const minutes = Math.max(1, Math.ceil((recent[0] + HOUR_MS - now) / 60_000));
    requestTimes.set(campaignId, recent);
    throw new HttpError(429, `Has demanat massa idees. Torna-ho a provar d'aquí a ${minutes} min.`);
  }
  requestTimes.set(campaignId, [...recent, now]);
  inFlight.add(campaignId);
}

async function loadStory(campaignId: string) {
  const { name } = await ideasRepository.findCampaignName(campaignId);
  const played = await ideasRepository.findPlayedSessions(campaignId);
  const next = await ideasRepository.findNextSession(campaignId);
  const entities = await ideasRepository.findEntities(campaignId);
  const story: Story = { campaignName: name, played, next, entities };
  return { story, entities };
}

export async function generateIdeas(me: CampaignMember, { focus }: IdeasRequest, now = Date.now()): Promise<Idea[]> {
  reserve(me.campaignId, now);
  try {
    const { story, entities } = await loadStory(me.campaignId);
    const raw = await claude.generateIdeas(buildIdeasPrompt(story, focus));
    return toIdeas(raw, entities);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw new HttpError(503, 'La IA no està configurada');
    console.error('Idees de Claude:', err);
    throw new HttpError(502, FAILED_MESSAGE);
  } finally {
    inFlight.delete(me.campaignId);
  }
}