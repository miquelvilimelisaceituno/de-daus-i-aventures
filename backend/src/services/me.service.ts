import type { AuthUser } from '../auth/verify-token';
import { isRecordNotFound } from '../db/errors';
import * as usersRepository from '../repositories/users.repository';
import type { UpdateProfile } from '../schemas/me.schemas';
import { ProfileNotFoundError } from './errors';

function defaultName(auth: AuthUser): string {
  const name = auth.name ?? auth.email?.split('@')[0] ?? 'Aventurer';
  return name.trim().slice(0, 40) || 'Aventurer';
}

export function ensureProfile(auth: AuthUser, name?: string) {
  return usersRepository.createIfMissing(auth.uid, name ?? defaultName(auth));
}

export async function getProfile(userId: string) {
  const profile = await usersRepository.findProfile(userId);
  if (!profile) throw new ProfileNotFoundError();
  return profile;
}

export async function updateProfile(userId: string, data: UpdateProfile) {
  try {
    return await usersRepository.updateProfile(userId, data);
  } catch (err) {
    if (isRecordNotFound(err)) {
      throw new ProfileNotFoundError();
    }
    throw err;
  }
}