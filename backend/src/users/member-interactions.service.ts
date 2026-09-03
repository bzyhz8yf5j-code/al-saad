import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { BlockMemberDto } from './dto/block-member.dto';
import { SearchMembersDto } from './dto/search-members.dto';

export type MemberInteractionKind = 'DIRECT_MESSAGE' | 'GROUP_INVITE';

@Injectable()
export class MemberInteractionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async search(requesterId: string, dto: SearchMembersDto) {
    const query = dto.q.trim();
    if (query.length < 2) {
      throw new BadRequestException('Search query must contain at least two characters');
    }

    const limit = dto.limit ?? 20;
    const countryCode = dto.countryCode?.trim().toUpperCase();
    const city = dto.city?.trim();
    const filters: Prisma.UserWhereInput[] = [
      {
        OR: [
          { publicId: { contains: query, mode: 'insensitive' } },
          {
            profile: {
              is: {
                displayName: { contains: query, mode: 'insensitive' },
              },
            },
          },
          {
            AND: [
              { showFullName: true },
              {
                profile: {
                  is: {
                    fullName: { contains: query, mode: 'insensitive' },
                  },
                },
              },
            ],
          },
        ],
      },
    ];

    if (countryCode) {
      filters.push({
        showCountry: true,
        profile: { is: { countryCode } },
      });
    }
    if (city) {
      filters.push({
        showCity: true,
        profile: { is: { city: { contains: city, mode: 'insensitive' } } },
      });
    }

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: requesterId },
        status: 'ACTIVE',
        deletedAt: null,
        profileVisibility: { in: ['PUBLIC', 'MEMBERS'] },
        blocksInitiated: { none: { blockedId: requesterId } },
        blocksReceived: { none: { blockerId: requesterId } },
        AND: filters,
      },
      cursor: dto.cursor ? { publicId: dto.cursor } : undefined,
      skip: dto.cursor ? 1 : 0,
      orderBy: { publicId: 'asc' },
      take: limit + 1,
      select: {
        publicId: true,
        createdAt: true,
        showFullName: true,
        showCountry: true,
        showCity: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
        profile: {
          select: {
            fullName: true,
            displayName: true,
            countryCode: true,
            city: true,
            avatarFileId: true,
          },
        },
      },
    });

    const hasMore = users.length > limit;
    const visibleUsers = hasMore ? users.slice(0, limit) : users;

    return {
      results: visibleUsers.map((user) => ({
        publicId: user.publicId,
        displayName:
          user.profile?.displayName ??
          (user.showFullName ? user.profile?.fullName : null) ??
          'عضو السعد',
        fullName: user.showFullName ? user.profile?.fullName ?? null : null,
        countryCode: user.showCountry
          ? user.profile?.countryCode ?? null
          : null,
        city: user.showCity ? user.profile?.city ?? null : null,
        avatarUrl: user.profile?.avatarFileId
          ? this.memberAvatarUrl(user.publicId)
          : null,
        joinedAt: user.createdAt,
        canDirectMessage: user.allowDirectMessages,
        canInviteToGroup: user.allowGroupInvites,
      })),
      nextCursor:
        hasMore && visibleUsers.length > 0
          ? visibleUsers[visibleUsers.length - 1].publicId
          : null,
    };
  }

  async capabilities(requesterId: string, targetPublicId: string) {
    const target = await this.activeTarget(targetPublicId);
    const isSelf = requesterId === target.id;
    const blocked = isSelf
      ? false
      : await this.isBlockedPair(requesterId, target.id);

    const canViewProfile =
      isSelf ||
      (!blocked &&
        (target.profileVisibility === 'PUBLIC' ||
          target.profileVisibility === 'MEMBERS'));

    return {
      publicId: target.publicId,
      relationshipBlocked: blocked,
      canViewProfile,
      canDirectMessage:
        !isSelf && !blocked && target.allowDirectMessages,
      canInviteToGroup:
        !isSelf && !blocked && target.allowGroupInvites,
    };
  }

  async assertProfileAccessible(
    requesterId: string | undefined,
    targetPublicId: string,
  ): Promise<void> {
    if (!requesterId) return;
    const target = await this.activeTarget(targetPublicId);
    if (target.id === requesterId) return;
    if (await this.isBlockedPair(requesterId, target.id)) {
      throw new NotFoundException('Member profile not found');
    }
  }

  async assertInteractionAllowed(
    requesterId: string,
    targetPublicId: string,
    kind: MemberInteractionKind,
  ) {
    const capability = await this.capabilities(requesterId, targetPublicId);
    const allowed =
      kind === 'DIRECT_MESSAGE'
        ? capability.canDirectMessage
        : capability.canInviteToGroup;

    if (!allowed) {
      throw new ForbiddenException('Interaction is unavailable');
    }

    return { allowed: true, kind, publicId: capability.publicId };
  }

  async block(
    blockerId: string,
    targetPublicId: string,
    dto: BlockMemberDto,
  ) {
    const target = await this.activeTarget(targetPublicId);
    if (target.id === blockerId) {
      throw new BadRequestException('A user cannot block their own account');
    }

    const reason = dto.reason?.trim() || null;
    const record = await this.prisma.userBlock.upsert({
      where: {
        blockerId_blockedId: {
          blockerId,
          blockedId: target.id,
        },
      },
      create: { blockerId, blockedId: target.id, reason },
      update: { reason },
      select: { id: true, createdAt: true, updatedAt: true },
    });

    await this.audit.write({
      actorId: blockerId,
      module: 'MEMBER_INTERACTIONS',
      action: 'MEMBER_BLOCKED',
      entityType: 'UserBlock',
      entityId: record.id,
      metadata: { blockedUserPublicId: target.publicId },
    });

    return {
      blocked: true,
      publicId: target.publicId,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    };
  }

  async unblock(blockerId: string, targetPublicId: string) {
    const target = await this.activeTarget(targetPublicId);
    const result = await this.prisma.userBlock.deleteMany({
      where: { blockerId, blockedId: target.id },
    });

    if (result.count > 0) {
      await this.audit.write({
        actorId: blockerId,
        module: 'MEMBER_INTERACTIONS',
        action: 'MEMBER_UNBLOCKED',
        entityType: 'UserBlock',
        entityId: target.id,
        metadata: { unblockedUserPublicId: target.publicId },
      });
    }

    return { blocked: false, publicId: target.publicId };
  }

  async listBlocked(blockerId: string) {
    const records = await this.prisma.userBlock.findMany({
      where: { blockerId },
      orderBy: { createdAt: 'desc' },
      select: {
        reason: true,
        createdAt: true,
        blocked: {
          select: {
            publicId: true,
            profile: {
              select: {
                displayName: true,
                fullName: true,
              },
            },
          },
        },
      },
    });

    return records.map((record) => ({
      publicId: record.blocked.publicId,
      displayName:
        record.blocked.profile?.displayName ??
        record.blocked.profile?.fullName ??
        'عضو السعد',
      avatarUrl: null,
      reason: record.reason,
      blockedAt: record.createdAt,
    }));
  }

  private async activeTarget(publicId: string) {
    const target = await this.prisma.user.findUnique({
      where: { publicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        deletedAt: true,
        profileVisibility: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
      },
    });

    if (!target || target.status !== 'ACTIVE' || target.deletedAt) {
      throw new NotFoundException('Member not found');
    }
    return target;
  }

  private async isBlockedPair(firstUserId: string, secondUserId: string) {
    const record = await this.prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: firstUserId, blockedId: secondUserId },
          { blockerId: secondUserId, blockedId: firstUserId },
        ],
      },
      select: { id: true },
    });
    return Boolean(record);
  }

  private memberAvatarUrl(publicId: string): string {
    return `/api/v1/members/${publicId}/avatar`;
  }
}
