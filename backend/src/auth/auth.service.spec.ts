import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService refresh account guard', () => {
  function setup(count: number) {
    const database = {
      userSession: {
        updateMany: jest.fn().mockResolvedValue({ count }),
        create: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (callback: (db: typeof database) => unknown) =>
        callback(database),
      ),
    };
    const jwt = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-id',
        sid: 'session-id',
        typ: 'refresh',
      }),
      signAsync: jest.fn().mockResolvedValue('rotated-token'),
    };
    const config = {
      getOrThrow: jest.fn().mockReturnValue('test-secret'),
      get: jest.fn().mockReturnValue(undefined),
    };
    const args = [prisma, {}, jwt, config, {}, {}] as unknown as ConstructorParameters<typeof AuthService>;
    return { service: new AuthService(...args), database, jwt };
  }

  it('requires an active, non-deleted account in the atomic rotation', async () => {
    const { service, database, jwt } = setup(0);
    await expect(service.refresh('old-token')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(database.userSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          user: { is: { status: 'ACTIVE', deletedAt: null } },
          status: 'ACTIVE',
          userId: 'user-id',
          id: 'session-id',
          refreshExpiresAt: { gt: expect.any(Date) },
        }),
        data: expect.objectContaining({ status: 'REVOKED', revokeReason: 'ROTATED' }),
      }),
    );
    expect(database.userSession.create).not.toHaveBeenCalled();
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('still issues replacement tokens when rotation succeeds', async () => {
    const { service, database } = setup(1);
    await expect(service.refresh('old-token')).resolves.toMatchObject({
      accessToken: 'rotated-token',
      refreshToken: 'rotated-token',
    });
    expect(database.userSession.create).toHaveBeenCalledTimes(1);
  });
});
