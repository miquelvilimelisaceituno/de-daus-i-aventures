import { prisma } from './prisma';
import type { Db } from './types';

export function inTransaction<T>(work: (tx: Db) => Promise<T>): Promise<T> {
  return prisma.$transaction((tx) => work(tx));
}