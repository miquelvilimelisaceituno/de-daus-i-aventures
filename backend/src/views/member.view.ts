import type { MembershipRole } from '../generated/prisma/enums';

interface MemberRow {
  role: MembershipRole;
  joinedAt: Date;
  user: { id: string; name: string; avatarUrl: string | null };
}

export function toMemberView({ user, role, joinedAt }: MemberRow) {
  return { userId: user.id, name: user.name, avatarUrl: user.avatarUrl, role, joinedAt };
}