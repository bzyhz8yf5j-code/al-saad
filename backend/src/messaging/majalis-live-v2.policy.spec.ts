import { canMajalisLive, canModerateTarget, defaultLiveRole } from './majalis-live-v2.policy';

describe('Majalis live V2 policy', () => {
  it('keeps listeners microphone-free and hand-raise only', () => {
    expect(canMajalisLive('LISTENER', 'RAISE_HAND')).toBe(true);
    expect(canMajalisLive('LISTENER', 'SPEAK')).toBe(false);
    expect(canMajalisLive('LISTENER', 'MUTE_PARTICIPANT')).toBe(false);
  });

  it('lets moderators manage speakers but not peer moderators or hosts', () => {
    expect(canMajalisLive('MODERATOR', 'PROMOTE_SPEAKER')).toBe(true);
    expect(canModerateTarget('MODERATOR', 'SPEAKER')).toBe(true);
    expect(canModerateTarget('MODERATOR', 'MODERATOR')).toBe(false);
    expect(canModerateTarget('MODERATOR', 'HOST')).toBe(false);
  });

  it('reserves moderator management, host transfer and archive for host/admin', () => {
    for (const action of ['MANAGE_MODERATORS', 'TRANSFER_HOST', 'ARCHIVE_SESSION'] as const) {
      expect(canMajalisLive('MODERATOR', action)).toBe(false);
      expect(canMajalisLive('HOST', action)).toBe(true);
      expect(canMajalisLive('SAAD_ADMIN', action)).toBe(true);
    }
  });

  it('gives Al-Saad administration the highest moderation scope', () => {
    expect(canModerateTarget('SAAD_ADMIN', 'HOST')).toBe(true);
    expect(canModerateTarget('HOST', 'SAAD_ADMIN')).toBe(false);
  });

  it('maps group roles to safe live defaults', () => {
    expect(defaultLiveRole('MEMBER', false)).toBe('LISTENER');
    expect(defaultLiveRole('MODERATOR', false)).toBe('MODERATOR');
    expect(defaultLiveRole('OWNER', true)).toBe('HOST');
  });
});
