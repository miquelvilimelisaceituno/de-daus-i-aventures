import { Prisma } from '../generated/prisma/client';

function hasCode(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

export const isUniqueViolation = (err: unknown) => hasCode(err, 'P2002');

export const isForeignKeyViolation = (err: unknown) => hasCode(err, 'P2003');

export const isRecordNotFound = (err: unknown) => hasCode(err, 'P2025');