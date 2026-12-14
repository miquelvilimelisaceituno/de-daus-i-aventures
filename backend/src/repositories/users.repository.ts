import { prisma } from '../db/prisma';
import type { Db } from '../db/types';

const PROFILE_SELECT = { id: true, name: true, avatarUrl: true, isAdmin: true } as const;

export function findProfile(id: string, db: Db = prisma) {
  return db.user.findUnique({ where: { id }, select: PROFILE_SELECT });
}

export async function exists(id: string, db: Db = prisma) {
  return (await db.user.findUnique({ where: { id }, select: { id: true } })) !== null;
}

export function createIfMissing(id: string, name: string, db: Db = prisma) {
  return db.user.upsert({ where: { id }, create: { id, name }, update: {}, select: PROFILE_SELECT });
}

export function updateProfile(id: string, data: { name?: string; avatarUrl?: string | null }, db: Db = prisma) {
  return db.user.update({ where: { id }, data, select: PROFILE_SELECT });
}