/**
 * Carrega una campanya a través de l'API, com ho faria el màster des de l'app:
 * s'apliquen totes les regles (policies, validació, 404 → 403 → 400 → 409) i
 * no calen les credencials de la BD.
 *
 * Es pot tornar a executar: busca el que ja existeix (la campanya pel nom, les entitats
 * pel nom, les sessions pel número i els encontres pel títol) i només crea el que falta.
 * Si una sessió existent té un altre títol o una entitat té un altre tipus, s'atura:
 * vol dir que la campanya no és la del script.
 */
import { madridToUtc } from './dates';
import type { ClauEntitat } from './entitats';
import type { DadesCampanya, EntitatSeed } from './tipus';

/** El mínim que el script necessita de l'API. En producció és `fetch`; als tests, supertest. */
export interface ApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body: unknown): Promise<T>;
}

export interface OpcionsCarrega {
  /** Base de les imatges: http://localhost:4200 a dda-dev, l'adreça de Vercel a producció. */
  readonly imageBaseUrl: string;
  readonly log?: (missatge: string) => void;
}

export interface ResultatCarrega {
  readonly campaignId: string;
  readonly inviteCode: string;
  readonly creats: { campanya: boolean; entitats: number; sessions: number; encontres: number };
}

// Només els camps de les respostes de l'API que fa servir el script.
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

/** «ovino.jpg» → «https://…/campanya/ovino.jpg». L'API només accepta adreces completes. */
export function imageUrl(base: string, file: string): string {
  return `${base.replace(/\/+$/, '')}/campanya/${file}`;
}

export async function carregaCampanya(
  api: ApiClient,
  dades: DadesCampanya,
  { imageBaseUrl, log = () => {} }: OpcionsCarrega,
): Promise<ResultatCarrega> {
  const creats = { campanya: false, entitats: 0, sessions: 0, encontres: 0 };

  // 1. La campanya: una del màster amb aquest nom i no arxivada, o una de nova.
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

  // 2. Les entitats. Les arxivades no surten a la llista normal: es demanen a part.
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

  // 3. Les sessions i els seus encontres, en l'ordre de les dades (la posició la posa l'API).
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
    // Es crea programada; es passa a jugada abans d'afegir-hi els encontres jugats.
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

  // 4. El codi d'invitació (el genera l'API; només el veu el màster).
  const detall = await api.get<{ inviteCode: string }>(base);
  return { campaignId: campanya.id, inviteCode: detall.inviteCode, creats };
}