import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { compare } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import { DeleteAccountDto } from './dto/delete-account.dto';

@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: MediaService,
  ) {}

  async deleteOwnAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        passwordHash: true,
        deletedAt: true,
        storedFiles: {
          where: { deletedAt: null },
          select: { id: true, objectKey: true },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException('User not found');
    }

    if (!user.passwordHash || !(await compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('كلمة المرور الحالية غير صحيحة');
    }

    const now = new Date();
    const tombstone = randomBytes(6).toString('hex');
    const publicId = `del_${tombstone}`.slice(0, 20);
    const profilePublicId = `prfdel_${tombstone}`.slice(0, 20);

    await this.prisma.$transaction(async (tx) => {
      await tx.userSession.updateMany({
        where: { userId, status: 'ACTIVE' },
        data: {
          status: 'REVOKED',
          revokedAt: now,
          revokeReason: 'ACCOUNT_DELETED',
        },
      });

      await tx.userDevice.updateMany({
        where: { userId },
        data: {
          isActive: false,
          isTrusted: false,
          pushToken: null,
          revokedAt: now,
        },
      });

      await tx.securityToken.deleteMany({ where: { userId } });
      await tx.twoFactorAuthentication.deleteMany({ where: { userId } });
      await tx.notificationPreference.deleteMany({ where: { userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.userBlock.deleteMany({
        where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      });

      await tx.storedFile.updateMany({
        where: { ownerId: userId, deletedAt: null },
        data: { status: 'DELETED', deletedAt: now },
      });

      await tx.userProfile.updateMany({
        where: { userId },
        data: {
          publicId: profilePublicId,
          fullName: 'عضو محذوف',
          displayName: null,
          gender: 'UNSPECIFIED',
          birthDate: null,
          countryCode: null,
          city: null,
          avatarFileId: null,
          avatarUrl: null,
          biography: null,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          publicId,
          email: null,
          normalizedEmail: null,
          username: null,
          normalizedUsername: null,
          phone: null,
          normalizedPhone: null,
          passwordHash: null,
          status: 'DEACTIVATED',
          emailVerifiedAt: null,
          phoneVerifiedAt: null,
          lastLoginAt: null,
          lastSeenAt: null,
          failedLoginCount: 0,
          lockedUntil: null,
          preferredLanguage: 'ar',
          timezone: 'Asia/Baghdad',
          profileVisibility: 'PRIVATE',
          showFullName: false,
          showBirthDate: false,
          showGender: false,
          showCountry: false,
          showCity: false,
          showBiography: false,
          showOnlineStatus: false,
          allowDirectMessages: false,
          allowGroupInvites: false,
          personalizationEnabled: false,
          nearbyMosqueSuggestions: false,
          lightModeEnabled: false,
          contentSuggestionsEnabled: false,
          deletedAt: now,
        },
      });
    });

    let removedPhysicalFiles = 0;
    for (const file of user.storedFiles) {
      try {
        await this.media.deletePhysicalObject(file.objectKey);
        removedPhysicalFiles += 1;
      } catch {
        // Account deletion must still complete. Orphan cleanup can safely retry later.
      }
    }

    try {
      await this.audit.write({
        actorId: userId,
        module: 'ACCOUNT',
        action: 'ACCOUNT_DELETED',
        entityType: 'User',
        entityId: userId,
        metadata: {
          selfService: true,
          storedFilesMarkedDeleted: user.storedFiles.length,
          physicalFilesRemoved: removedPhysicalFiles,
        },
      });
    } catch {
      // Never report a failed deletion after the irreversible transaction completed.
    }

    return { deleted: true };
  }
}
