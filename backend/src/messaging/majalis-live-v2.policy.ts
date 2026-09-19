export type MajalisLiveRole = 'LISTENER' | 'SPEAKER' | 'MODERATOR' | 'HOST' | 'SAAD_ADMIN';

export type MajalisLiveAction =
  | 'RAISE_HAND'
  | 'DISMISS_HAND'
  | 'SPEAK'
  | 'PROMOTE_SPEAKER'
  | 'DEMOTE_SPEAKER'
  | 'MUTE_PARTICIPANT'
  | 'UNMUTE_PARTICIPANT'
  | 'KICK_PARTICIPANT'
  | 'BAN_PARTICIPANT'
  | 'MANAGE_MODERATORS'
  | 'TRANSFER_HOST'
  | 'ARCHIVE_SESSION';

const rank: Record<MajalisLiveRole, number> = {
  LISTENER: 0,
  SPEAKER: 1,
  MODERATOR: 2,
  HOST: 3,
  SAAD_ADMIN: 4,
};

const grants: Record<MajalisLiveAction, MajalisLiveRole[]> = {
  RAISE_HAND: ['LISTENER'],
  DISMISS_HAND: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  SPEAK: ['SPEAKER', 'MODERATOR', 'HOST', 'SAAD_ADMIN'],
  PROMOTE_SPEAKER: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  DEMOTE_SPEAKER: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  MUTE_PARTICIPANT: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  UNMUTE_PARTICIPANT: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  KICK_PARTICIPANT: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  BAN_PARTICIPANT: ['MODERATOR', 'HOST', 'SAAD_ADMIN'],
  MANAGE_MODERATORS: ['HOST', 'SAAD_ADMIN'],
  TRANSFER_HOST: ['HOST', 'SAAD_ADMIN'],
  ARCHIVE_SESSION: ['HOST', 'SAAD_ADMIN'],
};

export function canMajalisLive(role: MajalisLiveRole, action: MajalisLiveAction) {
  return grants[action].includes(role);
}

export function canModerateTarget(actor: MajalisLiveRole, target: MajalisLiveRole) {
  if (actor === 'SAAD_ADMIN') return target !== 'SAAD_ADMIN';
  return rank[actor] > rank[target];
}

export function defaultLiveRole(groupRole: 'OWNER' | 'MODERATOR' | 'MEMBER', isHost: boolean): MajalisLiveRole {
  if (isHost) return 'HOST';
  if (groupRole === 'MODERATOR' || groupRole === 'OWNER') return 'MODERATOR';
  return 'LISTENER';
}
