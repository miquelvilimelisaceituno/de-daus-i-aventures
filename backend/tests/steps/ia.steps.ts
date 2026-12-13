import path from 'node:path';
import { afterAll, afterEach, beforeEach, expect, jest } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { claude } from '../../src/ai/claude-client';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { searchKey } from '../../src/db/search-key';
import { resetIdeasLimits } from '../../src/services/ideas.service';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/ia.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Pau»); el seu uid de prova és el nom en minúscules.
const uid = (name: string) => name.toLowerCase();
// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (name: string) => ({ Authorization: `Bearer test:${uid(name)}` });

defineFeature(feature, (test) => {
  let res: Response;
  let cid: string;
  // El doble de Claude (com verifyToken, D21): mai es crida l'API real.
  let generate: jest.SpiedFunction<typeof claude.generateIdeas>;

  beforeEach(async () => {
    await resetDb();
    resetIdeasLimits();
    generate = jest.spyOn(claude, 'generateIdeas');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const ideasUrl = () => `/api/campaigns/${cid}/ideas`;
  /** El text de la campanya que ha rebut Claude a l'última crida. */
  const sent = () => generate.mock.calls.at(-1)![0].user;

  const createSession = (number: string, status: 'played' | 'cancelled' | 'scheduled', summary: string | null) =>
    prisma.session.create({
      data: {
        campaignId: cid,
        number: Number(number),
        title: `Sessió ${number}`,
        summary,
        status,
        startsAt: new Date(`2026-11-0${number}T17:00:00Z`),
      },
    });

  // Passos que comparteixen els escenaris ----------------------------------------
  // Les dades es preparen amb Prisma: l'API només es fa servir per a l'acció que es prova.

  const background = (given: DefineStepFunction, and: DefineStepFunction) => {
    given(
      /^la campanya "(.*)" amb el màster "(.*)" i el jugador "(.*)"$/,
      async (name: string, master: string, player: string) => {
        await prisma.user.createMany({
          data: [
            { id: uid(master), name: master },
            { id: uid(player), name: player },
          ],
        });
        const campaign = await prisma.campaign.create({
          data: {
            name,
            inviteCode: 'DRAC2024',
            memberships: {
              create: [
                { userId: uid(master), role: 'master' },
                { userId: uid(player), role: 'player' },
              ],
            },
          },
        });
        cid = campaign.id;
      },
    );
    and(/^el lloc revelat "(.*)" i el PNJ secret "(.*)"$/, async (place: string, npc: string) => {
      await prisma.entity.createMany({
        data: [
          { campaignId: cid, type: 'location', name: place, searchName: searchKey(place), isSecret: false },
          { campaignId: cid, type: 'npc', name: npc, searchName: searchKey(npc), isSecret: true },
        ],
      });
    });
    and(
      /^la sessió (\d+) jugada amb el resum "(.*)" i un combat jugat a "(.*)"$/,
      async (number: string, summary: string, place: string) => {
        const session = await createSession(number, 'played', summary);
        const location = await prisma.entity.findFirstOrThrow({ where: { campaignId: cid, name: place } });
        await prisma.encounter.create({
          data: {
            campaignId: cid,
            sessionId: session.id,
            position: 1,
            title: 'Combat',
            type: 'combat',
            status: 'played',
            locationId: location.id,
          },
        });
      },
    );
    and(/^la sessió (\d+) cancel·lada amb el resum "(.*)"$/, async (number: string, summary: string) => {
      await createSession(number, 'cancelled', summary);
    });
    and(
      /^la sessió (\d+) programada amb un encontre social planificat "(.*)"$/,
      async (number: string, title: string) => {
        const session = await createSession(number, 'scheduled', null);
        await prisma.encounter.create({
          data: { campaignId: cid, sessionId: session.id, position: 1, title, type: 'social', status: 'planned' },
        });
      },
    );
    and(
      /^Claude respon amb 3 idees, una de les quals parla de "(.*)" i de "(.*)"$/,
      (known: string, invented: string) => {
        generate.mockResolvedValue({
          ideas: [
            { type: 'combat', title: 'Emboscada', seed: 'I si els esperaven?', entities: [known, invented] },
            { type: 'social', title: 'Una conversa', seed: 'Què saben els guàrdies?', entities: [] },
            { type: 'discovery', title: 'Un mapa', seed: 'On porta el mapa?', entities: [] },
          ],
        });
      },
    );
  };

  const asks = (step: DefineStepFunction) =>
    step(
      /^(?:el|la) "(.*)" demana idees(?: amb el text "(.*)"| amb un text de (\d+) caràcters)?$/,
      async (who: string, focus?: string, length?: string) => {
        const body = length ? { focus: 'a'.repeat(Number(length)) } : focus ? { focus } : {};
        res = await request(app).post(ideasUrl()).set(as(who)).send(body);
      },
    );

  const noRequest = (step: DefineStepFunction) =>
    step('Claude no rep cap petició', () => {
      expect(generate).not.toHaveBeenCalled();
    });

  const status = (step: DefineStepFunction, text: string, code: number) =>
    step(text, () => {
      expect(res.status).toBe(code);
    });

  // Escenaris -------------------------------------------------------------------

  test('El màster rep 3 idees', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    then(/^rep (\d+) idees amb un tipus, un títol i una llavor$/, (n: string) => {
      expect(res.status).toBe(200);
      expect(res.body.ideas).toHaveLength(Number(n));
      for (const idea of res.body.ideas) {
        expect(idea).toEqual(
          expect.objectContaining({ type: expect.any(String), title: expect.any(String), seed: expect.any(String) }),
        );
      }
    });
    and(/^l'entitat "(.*)" té enllaç i "(.*)" no en té$/, (known: string, invented: string) => {
      const entities = res.body.ideas.flatMap((idea: { entities: unknown[] }) => idea.entities);
      expect(entities).toContainEqual({ name: known, id: expect.any(String) });
      expect(entities).toContainEqual({ name: invented, id: null });
    });
  });

  test('Claude rep la història, els secrets i el text del màster', ({ given, and, when, then, but }) => {
    background(given, and);
    asks(when);
    then(/^Claude rep "(.*)" i "(.*)"$/, (first: string, second: string) => {
      expect(res.status).toBe(200);
      expect(sent()).toContain(first);
      expect(sent()).toContain(second);
    });
    and(/^Claude rep "(.*)" marcada com a secreta$/, (name: string) => {
      expect(sent()).toContain(`${name} [SECRETA]`);
    });
    and(/^Claude rep "(.*)"$/, (text: string) => {
      expect(sent()).toContain(text);
    });
    but(/^Claude no rep "(.*)" ni el nom del jugador "(.*)"$/, (text: string, player: string) => {
      expect(sent()).not.toContain(text);
      expect(sent()).not.toContain(player);
    });
  });

  test('Un jugador no pot demanar idees', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    status(then, 'rep un «no permès»', 403);
    noRequest(and);
  });

  test('Text massa llarg', ({ given, and, when, then }) => {
    background(given, and);
    asks(when);
    status(then, 'rep un error de validació', 400);
    noRequest(and);
  });

  test('Claude falla', ({ given, and, when, then }) => {
    background(given, and);
    given('Claude no respon', () => {
      generate.mockRejectedValue(new Error('Request timed out'));
    });
    asks(when);
    then(/^rep l'error "(.*)"$/, (message: string) => {
      expect(res.status).toBe(502);
      expect(res.body.error).toBe(message);
    });
  });

  test('Massa peticions en una hora', ({ given, and, when, then }) => {
    background(given, and);
    given(/^(?:el|la) "(.*)" ja ha demanat idees (\d+) vegades en l'última hora$/, async (who: string, n: string) => {
      for (let i = 0; i < Number(n); i += 1) {
        await request(app).post(ideasUrl()).set(as(who)).send({});
      }
      generate.mockClear();
    });
    asks(when);
    status(then, 'rep un «massa peticions»', 429);
    noRequest(and);
  });

  test('Campanya arxivada', ({ given, and, when, then }) => {
    background(given, and);
    given('la campanya està arxivada', async () => {
      await prisma.campaign.update({ where: { id: cid }, data: { archivedAt: new Date() } });
    });
    asks(when);
    status(then, 'rep un «conflicte»', 409);
  });
});
