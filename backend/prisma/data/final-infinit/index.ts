/**
 * Dades reals d'«El final infinit»: el que carrega `prisma/seed.ts`.
 * Cada bloc de sessions s'afegeix a SESSIONS quan s'ha revisat.
 */
import { ENTITATS } from './entitats';
import { SESSIONS_01_10 } from './sessions-01-10';
import { SESSIONS_11_20 } from './sessions-11-20';
import { SESSIONS_21_30 } from './sessions-21-30';
import { SESSIONS_31_33 } from './sessions-31-33';
import type { DadesCampanya } from './tipus';

export const DADES: DadesCampanya = {
  name: 'El final infinit',
  description:
    "Quatre presoners sense memòria es desperten en una presó secreta de l'Imperi i fugen cap a les Planícies Zemnianes. Una campanya de D&D a Wildemount, des del juliol del 2024.",
  entitats: ENTITATS,
  sessions: [...SESSIONS_01_10, ...SESSIONS_11_20, ...SESSIONS_21_30, ...SESSIONS_31_33],
};