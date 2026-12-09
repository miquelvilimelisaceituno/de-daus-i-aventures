import path from 'node:path';
import { afterAll, beforeEach, expect } from '@jest/globals';
import { defineFeature, loadFeature, type DefineStepFunction } from 'jest-cucumber';
import request, { type Response } from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { resetDb } from '../helpers/db';

const feature = loadFeature(path.join(__dirname, '../../../features/calendari.feature'));
const app = createApp();

// Als escenaris els usuaris tenen nom («Pau»); el seu uid de prova és el nom en minúscules.
const uid = (name: string) => name.toLowerCase();
// D21: amb NODE_ENV=test, "test:<uid>" és un token vàlid per a aquest uid.
const as = (name: string) => ({ Authorization: `Bearer test:${uid(name)}` });

// Les dates dels escenaris són de desembre, quan Madrid és UTC+1 (sense horari d'estiu).
const madrid = (day: string, time: string) => new Date(`${day}T${time}:00+01:00`);
const madridTime = (date: Date) =>
  new Intl.DateTimeFormat('ca', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).format(date);

const STATUS = { jugada: 'played', programada: 'scheduled' } as const;

defineFeature(feature, (test) => {
  let res: Response;
  let cid: string;

  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const url = (rest = '') => `/api/campaigns/${cid}/sessions${rest}`;
  const sessionNumbered = (number: string) =>
    prisma.session.findFirstOrThrow({ where: { campaignId: cid, number: Number(number) } });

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

    const session = /^la sessió (\d+) "(.*)" (jugada|programada) el "(.*)" de (\d\d:\d\d) a (\d\d:\d\d)$/;
    const createSession = async (
      number: string,
      title: string,
      status: keyof typeof STATUS,
      day: string,
      from: string,
      to: string,
    ) => {
      await prisma.session.create({
        data: {
          campaignId: cid,
          number: Number(number),
          title,
          status: STATUS[status],
          startsAt: madrid(day, from),
          endsAt: madrid(day, to),
        },
      });
    };
    and(session, createSession);
    and(session, createSession);
  };

  /**
   * Arrossegar una sessió a un altre dia: el frontend envia l'inici i la fi desplaçats el mateix
   * nombre de dies, amb la mateixa hora (movedDates). Aquí es fa el mateix.
   */
  const movesSession = (step: DefineStepFunction) =>
    step(/^el "(.*)" mou la sessió (\d+) al "(.*)"$/, async (who: string, number: string, day: string) => {
      const session = await sessionNumbered(number);
      const startsAt = madrid(day, madridTime(session.startsAt));
      const endsAt = madrid(day, madridTime(session.endsAt!));
      res = await request(app)
        .patch(url(`/${session.id}`))
        .set(as(who))
        .send({ startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
    });

  // Escenaris -------------------------------------------------------------------

  test('Crear una sessió clicant un dia', ({ given, and, when, then }) => {
    background(given, and);
    when(
      /^el "(.*)" crea la sessió "(.*)" el "(.*)" a les (\d\d:\d\d) sense número$/,
      async (who: string, title: string, day: string, time: string) => {
        res = await request(app)
          .post(url())
          .set(as(who))
          .send({ title, startsAt: madrid(day, time).toISOString() });
        expect(res.status).toBe(201);
      },
    );
    then(/^la sessió "(.*)" té el número (\d+) i està programada$/, (title: string, number: string) => {
      expect(res.body).toMatchObject({ title, number: Number(number), status: 'scheduled' });
    });
  });

  test("Moure una sessió manté l'hora i la durada", ({ given, and, when, then }) => {
    background(given, and);
    movesSession(when);
    then(
      /^la sessió (\d+) comença el "(.*)" a les (\d\d:\d\d) i acaba a les (\d\d:\d\d)$/,
      async (number: string, day: string, from: string, to: string) => {
        expect(res.status).toBe(200);
        const session = await sessionNumbered(number);
        expect(session.startsAt).toEqual(madrid(day, from));
        expect(session.endsAt).toEqual(madrid(day, to));
      },
    );
    and(/^el diari mostra la sessió (\d+) entre les del "(.*)"$/, async (number: string, day: string) => {
      const from = madrid(day, '00:00');
      const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);
      const listed = await request(app)
        .get(url(`?from=${from.toISOString()}&to=${to.toISOString()}`))
        .set(as('Pau'));
      expect(listed.status).toBe(200);
      expect(listed.body.map((s: { number: number }) => s.number)).toEqual([Number(number)]);
    });
  });

  test('No es pot eliminar una sessió amb encontres jugats', ({ given, and, when, then }) => {
    background(given, and);
    given(/^la sessió (\d+) té un encontre jugat$/, async (number: string) => {
      const session = await sessionNumbered(number);
      await prisma.encounter.create({
        data: { campaignId: cid, sessionId: session.id, position: 1, title: 'Baralla a la taverna', type: 'combat', status: 'played' },
      });
    });
    when(/^el "(.*)" elimina la sessió (\d+)$/, async (who: string, number: string) => {
      res = await request(app).delete(url(`/${(await sessionNumbered(number)).id}`)).set(as(who));
    });
    then(/^veu l'error "(.*)"$/, (message: string) => {
      expect(res.status).toBe(409);
      expect(res.body.error).toBe(message);
    });
    and(/^la sessió (\d+) continua al diari$/, async (number: string) => {
      const listed = await request(app).get(url()).set(as('Pau'));
      expect(listed.body.map((s: { number: number }) => s.number)).toContain(Number(number));
    });
  });

  test('Un jugador no pot moure sessions', ({ given, and, when, then }) => {
    background(given, and);
    movesSession(when);
    then('rep un «no permès»', () => {
      expect(res.status).toBe(403);
    });
    and(
      /^la sessió (\d+) continua començant el "(.*)" a les (\d\d:\d\d)$/,
      async (number: string, day: string, time: string) => {
        expect((await sessionNumbered(number)).startsAt).toEqual(madrid(day, time));
      },
    );
  });
});