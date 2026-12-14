import { madridToUtc } from './dates';
import type { ClauEntitat } from './entitats';
import type { DadesCampanya, EntitatSeed } from './tipus';

export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
}

export interface OpcionsCarrega {
  readonly imageBaseUrl: string;
  readonly log?: (missatge: string) => void;
}

export interface ResultatCarrega {
  readonly campaignId: string;
  readonly inviteCode: string;
  readonly creats: { campanya: boolean; entitats: number; sessions: number; encontres: number };
}

interface CampaignView {
  id: string;
  name: string;
  role: 'master' | 'player';
  archivedAt: string | null;
}
interface EntityView {
  id: string;
  type: string;
  name: string;
}
interface SessionView {
  id: string;
  number: number;
  title: string;
  status: string;
}
interface EncounterView {
  title: string;
}

export function imageUrl(base: string, file: string): string {
  return `${base.replace(/\/+$/, '')}/campanya/${file}`;
}

export async function carregaCampanya(
  api: ApiClient,
  dades: DadesCampanya,
  { imageBaseUrl, log = () => {} }: OpcionsCarrega,
): Promise<ResultatCarrega> {
  const creats = { campanya: false, entitats: 0, sessions: 0, encontres: 0 };

  const meves = await api.get<CampaignView[]>('/campaigns');
  let campanya = meves.find((c) => c.name === dades.name && c.role === 'master' && c.archivedAt === null);
  if (!campanya) {
    campanya = await api.post<CampaignView>('/campaigns', { name: dades.name, description: dades.description });
    creats.campanya = true;
    log(`Campanya creada: ${dades.name}`);
  } else {
    log(`Campanya existent: ${dades.name} (només es crea el que falta)`);
  }
  const base = `/campaigns/${campanya.id}`;

  const existents = [
    ...(await api.get<EntityView[]>(`${base}/entities`)),
    ...(await api.get<EntityView[]>(`${base}/entities?archived=true`)),
  ];
  const perNom = new Map(existents.map((e) => [e.name, e]));
  const ids = new Map<string, string>();
  for (const [clau, entitat] of Object.entries(dades.entitats) as [ClauEntitat, EntitatSeed][]) {
    const ja = perNom.get(entitat.name);
    if (ja) {
      if (ja.type !== entitat.type) {
        throw new Error(`L'entitat «${entitat.name}» ja existeix amb un altre tipus (${ja.type})`);
      }
      ids.set(clau, ja.id);
      continue;
    }
    const nova = await api.post<EntityView>(`${base}/entities`, {
      type: entitat.type,
      name: entitat.name,
      description: entitat.description,
      imageUrl: entitat.image ? imageUrl(imageBaseUrl, entitat.image) : null,
      isSecret: entitat.secret,
    });
    ids.set(clau, nova.id);
    creats.entitats++;
  }
  log(`Entitats: ${creats.entitats} de noves, ${ids.size} en total`);

  const id = (clau: ClauEntitat): string => {
    const value = ids.get(clau);
    if (!value) throw new Error(`Falta l'entitat «${clau}» a les dades`);
    return value;
  };

  const sessions = await api.get<SessionView[]>(`${base}/sessions`);
  for (const sessio of dades.sessions) {
    let ja = sessions.find((s) => s.number === sessio.number);
    if (ja && ja.title !== sessio.title) {
      throw new Error(`La sessió ${sessio.number} ja existeix amb un altre títol («${ja.title}»)`);
    }
    if (!ja) {
      ja = await api.post<SessionView>(`${base}/sessions`, {
        number: sessio.number,
        title: sessio.title,
        summary: sessio.summary,
        startsAt: madridToUtc(sessio.date, '18:00').toISOString(),
        endsAt: madridToUtc(sessio.date, '21:00').toISOString(),
      });
      creats.sessions++;
    }
    if (sessio.status === 'played' && ja.status !== 'played') {
      await api.patch(`${base}/sessions/${ja.id}`, { status: 'played' });
    }

    const titols = new Set(
      (await api.get<EncounterView[]>(`${base}/encounters?sessionId=${ja.id}`)).map((e) => e.title),
    );
    for (const encontre of sessio.encounters) {
      if (titols.has(encontre.title)) continue;
      await api.post(`${base}/encounters`, {
        sessionId: ja.id,
        title: encontre.title,
        type: encontre.type,
        description: encontre.description,
        status: encontre.status ?? 'played',
        locationId: encontre.location ? id(encontre.location) : null,
        participantIds: encontre.participants.map(id),
      });
      creats.encontres++;
    }
  }
  log(`Sessions: ${creats.sessions} de noves · Encontres: ${creats.encontres} de nous`);

  const detall = await api.get<{ inviteCode: string }>(base);
  return { campaignId: campanya.id, inviteCode: detall.inviteCode, creats };
}