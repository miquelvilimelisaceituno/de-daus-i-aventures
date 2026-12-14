import { randomInt } from 'node:crypto';
import { isUniqueViolation } from '../db/errors';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

const MAX_CODE_ATTEMPTS = 5;

export async function withFreshInviteCode<T>(
  write: (code: string) => Promise<T>,
  generateCode: () => string = generateInviteCode,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt++) {
    try {
      return await write(generateCode());
    } catch (err) {
      if (isUniqueViolation(err)) continue;
      throw err;
    }
  }
  throw new Error("No s'ha pogut generar un codi d'invitació únic");
}