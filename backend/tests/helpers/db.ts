import { env } from '../../src/config/env';
import { prisma } from '../../src/db/prisma';

export async function resetDb() {
  if (env.NODE_ENV !== 'test') {
    throw new Error('resetDb només es pot executar amb NODE_ENV=test');
  }

  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;

  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}
