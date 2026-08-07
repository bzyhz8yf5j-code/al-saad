import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { MemberInteractionsService } from '../users/member-interactions.service';
import { CreateMemberGroupDto } from './dto/create-member-group.dto';
import { InviteMemberToGroupDto } from './dto/invite-member-to-group.dto';

@Injectable()
export class GroupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly interactions: MemberInteractionsService,
    private readonly audit: AuditService,
  ) {}

  async createGroup(ownerId: string, dto: CreateMemberGroupDto) {
    const name = dto.name.trim();
    if (name.length < 2) {
      throw new BadRequestException('Group name is too short');
    }
    const description = this.nullableTrim(dto.description);

    const group = await this.prisma.$transaction(async (tx) => {
      const created = await tx.memberGroup.create({
        data: {
          publicId: this.publicId('grp'),
          ownerId,
          name,
          description,
        },
        select: {
          id: true,
          publicId: true,
          name: true,
          description: true,
          status: true,
          createdAt: true,
        },
      });
      await tx.memberGroupMembership.create({
        data: { groupId: created.id, userId: ownerId, role: 'OWNER' },
      });
      return created;
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'GROUPS',
      action: 'MEMBER_GROUP_CREATED',
      entityType: 'MemberGroup',
      entityId: group.id,
      metadata: { groupPublicId: group.publicId },
    });

    return {
      publicId: group.publicId,
      name: group.name,
      description: group.description,
      status: group.status,
      myRole: 'OWNER',
      memberCount: 1,
      createdAt: group.createdAt,
    };
  }

  async listGroups(userId: string) {
    const memberships = await this.prisma.memberGroupMembership.findMany({
      where: { userId, group: { status: 'ACTIVE' } },
      orderBy: { joinedAt: 'desc' },
      select: {
        role: true,
        joinedAt: true,
        group: {
          select: {
            publicId: true,
            name: true,
            description: true,
            status: true,
            owner: {
              select: {
                publicId: true,
                showFullName: true,
                profile: { select: { displayName: true, fullName: true } },
              },
            },
            _count: { select: { memberships: true } },
            createdAt: true,
          },
        },
      },
    });

    return memberships.map((membership) => ({
      publicId: membership.group.publicId,
      name: membership.group.name,
      description: membership.group.description,
      status: membership.group.status,
      myRole: membership.role,
      memberCount: membership.group._count.memberships,
      owner: {
        publicId: membership.group.owner.publicId,
        displayName: this.displayName(membership.group.owner),
      },
      joinedAt: membership.joinedAt,
      createdAt: membership.group.createdAt,
    }));
  }

  async groupDetail(userId: string, groupPublicId: string) {
    const membership = await this.prisma.memberGroupMembership.findFirst({
      where: { userId, group: { publicId: groupPublicId, status: 'ACTIVE' } },
      select: {
        role: true,
        joinedAt: true,
        group: {
          select: {
            publicId: true,
            name: true,
            description: true,
            status: true,
            createdAt: true,
            memberships: {
              orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
              select: {
                role: true,
                joinedAt: true,
                user: {
                  select: {
                    publicId: true,
                    showFullName: true,
                    profile: {
                      select: {
                        displayName: true,
                        fullName: true,
                        avatarFileId: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('Group not found');

    return {
      publicId: membership.group.publicId,
      name: membership.group.name,
      description: membership.group.description,
      status: membership.group.status,
      myRole: membership.role,
      joinedAt: membership.joinedAt,
      createdAt: membership.group.createdAt,
      members: membership.group.memberships.map((entry) => ({
        publicId: entry.user.publicId,
        displayName: this.displayName(entry.user),
        avatarUrl: entry.user.profile?.avatarFileId
          ? `/api/v1/members/${entry.user.publicId}/avatar`
          : null,
        role: entry.role,
        joinedAt: entry.joinedAt,
      })),
    };
  }

  async inviteMember(
    inviterId: string,
    groupPublicId: string,
    memberPublicId: string,
    dto: InviteMemberToGroupDto,
  ) {
    const manager = await this.groupManager(inviterId, groupPublicId);
    const invitee = await this.activeUser(memberPublicId);
    if (invitee.id === inviterId) {
      throw new BadRequestException('A user cannot invite their own account');
    }
    await this.interactions.assertInteractionAllowed(
      inviterId,
      memberPublicId,
      'GROUP_INVITE',
    );

    const existingMember = await this.prisma.memberGroupMembership.findUnique({
      where: {
        groupId_userId: { groupId: manager.group.id, userId: invitee.id },
      },
      select: { userId: true },
    });
    if (existingMember) {
      throw new BadRequestException('Member already belongs to this group');
    }

    const now = new Date();
    await this.prisma.memberGroupInvitation.updateMany({
      where: {
        groupId: manager.group.id,
        inviteeId: invitee.id,
        status: 'PENDING',
        expiresAt: { lte: now },
      },
      data: { status: 'EXPIRED', respondedAt: now },
    });

    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const pending = await this.prisma.memberGroupInvitation.findFirst({
      where: {
        groupId: manager.group.id,
        inviteeId: invitee.id,
        status: 'PENDING',
      },
      select: { id: true },
    });

    const invitation = pending
      ? await this.prisma.memberGroupInvitation.update({
          where: { id: pending.id },
          data: {
            inviterId,
            message: this.nullableTrim(dto.message),
            expiresAt,
          },
          select: {
            id: true,
            publicId: true,
            status: true,
            message: true,
            expiresAt: true,
            createdAt: true,
          },
        })
      : await this.prisma.memberGroupInvitation.create({
          data: {
            publicId: this.publicId('inv'),
            groupId: manager.group.id,
            inviterId,
            inviteeId: invitee.id,
            message: this.nullableTrim(dto.message),
            expiresAt,
          },
          select: {
            id: true,
            publicId: true,
            status: true,
            message: true,
            expiresAt: true,
            createdAt: true,
          },
        });

    await this.audit.write({
      actorId: inviterId,
      module: 'GROUPS',
      action: 'GROUP_INVITATION_SENT',
      entityType: 'MemberGroupInvitation',
      entityId: invitation.id,
      metadata: {
        groupPublicId,
        inviteePublicId: memberPublicId,
      },
    });

    return {
      publicId: invitation.publicId,
      groupPublicId,
      inviteePublicId: memberPublicId,
      status: invitation.status,
      message: invitation.message,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
    };
  }

  async incomingInvitations(inviteeId: string) {
    const now = new Date();
    await this.prisma.memberGroupInvitation.updateMany({
      where: { inviteeId, status: 'PENDING', expiresAt: { lte: now } },
      data: { status: 'EXPIRED', respondedAt: now },
    });

    const invitations = await this.prisma.memberGroupInvitation.findMany({
      where: { inviteeId, status: 'PENDING', expiresAt: { gt: now } },
      orderBy: { createdAt: 'desc' },
      select: {
        publicId: true,
        status: true,
        message: true,
        expiresAt: true,
        createdAt: true,
        group: {
          select: {
            publicId: true,
            name: true,
            description: true,
            _count: { select: { memberships: true } },
          },
        },
        inviter: {
          select: {
            publicId: true,
            showFullName: true,
            profile: {
              select: {
                displayName: true,
                fullName: true,
                avatarFileId: true,
              },
            },
          },
        },
      },
    });

    return invitations.map((invitation) => ({
      publicId: invitation.publicId,
      status: invitation.status,
      message: invitation.message,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
      group: {
        publicId: invitation.group.publicId,
        name: invitation.group.name,
        description: invitation.group.description,
        memberCount: invitation.group._count.memberships,
      },
      inviter: {
        publicId: invitation.inviter.publicId,
        displayName: this.displayName(invitation.inviter),
        avatarUrl: invitation.inviter.profile?.avatarFileId
          ? `/api/v1/members/${invitation.inviter.publicId}/avatar`
          : null,
      },
    }));
  }

  async acceptInvitation(inviteeId: string, invitationPublicId: string) {
    const invitation = await this.pendingInvitation(
      inviteeId,
      invitationPublicId,
    );
    const now = new Date();
    if (invitation.expiresAt <= now) {
      await this.prisma.memberGroupInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED', respondedAt: now },
      });
      throw new BadRequestException('Invitation has expired');
    }
    if (invitation.group.status !== 'ACTIVE') {
      throw new BadRequestException('Group is not active');
    }

    const capability = await this.interactions.capabilities(
      inviteeId,
      invitation.inviter.publicId,
    );
    if (capability.relationshipBlocked) {
      throw new ForbiddenException('Invitation is unavailable');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.memberGroupMembership.upsert({
        where: {
          groupId_userId: {
            groupId: invitation.groupId,
            userId: inviteeId,
          },
        },
        create: {
          groupId: invitation.groupId,
          userId: inviteeId,
          role: 'MEMBER',
        },
        update: {},
      });
      await tx.memberGroupInvitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED', respondedAt: now },
      });
    });

    await this.audit.write({
      actorId: inviteeId,
      module: 'GROUPS',
      action: 'GROUP_INVITATION_ACCEPTED',
      entityType: 'MemberGroupInvitation',
      entityId: invitation.id,
      metadata: { groupPublicId: invitation.group.publicId },
    });

    return {
      accepted: true,
      invitationPublicId,
      groupPublicId: invitation.group.publicId,
    };
  }

  async declineInvitation(inviteeId: string, invitationPublicId: string) {
    const invitation = await this.pendingInvitation(
      inviteeId,
      invitationPublicId,
    );
    await this.prisma.memberGroupInvitation.update({
      where: { id: invitation.id },
      data: { status: 'DECLINED', respondedAt: new Date() },
    });
    await this.audit.write({
      actorId: inviteeId,
      module: 'GROUPS',
      action: 'GROUP_INVITATION_DECLINED',
      entityType: 'MemberGroupInvitation',
      entityId: invitation.id,
      metadata: { groupPublicId: invitation.group.publicId },
    });
    return {
      declined: true,
      invitationPublicId,
      groupPublicId: invitation.group.publicId,
    };
  }

  async cancelInvitation(
    actorId: string,
    groupPublicId: string,
    invitationPublicId: string,
  ) {
    const manager = await this.groupManager(actorId, groupPublicId);
    const invitation = await this.prisma.memberGroupInvitation.findFirst({
      where: {
        publicId: invitationPublicId,
        groupId: manager.group.id,
        status: 'PENDING',
      },
      select: { id: true, invitee: { select: { publicId: true } } },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');

    await this.prisma.memberGroupInvitation.update({
      where: { id: invitation.id },
      data: { status: 'CANCELLED', respondedAt: new Date() },
    });
    await this.audit.write({
      actorId,
      module: 'GROUPS',
      action: 'GROUP_INVITATION_CANCELLED',
      entityType: 'MemberGroupInvitation',
      entityId: invitation.id,
      metadata: {
        groupPublicId,
        inviteePublicId: invitation.invitee.publicId,
      },
    });
    return { cancelled: true, invitationPublicId };
  }

  private async groupManager(userId: string, groupPublicId: string) {
    const membership = await this.prisma.memberGroupMembership.findFirst({
      where: {
        userId,
        role: { in: ['OWNER', 'MODERATOR'] },
        group: { publicId: groupPublicId, status: 'ACTIVE' },
      },
      select: {
        role: true,
        group: { select: { id: true, publicId: true } },
      },
    });
    if (!membership) {
      throw new ForbiddenException('Group management permission is required');
    }
    return membership;
  }

  private async pendingInvitation(
    inviteeId: string,
    invitationPublicId: string,
  ) {
    const invitation = await this.prisma.memberGroupInvitation.findFirst({
      where: {
        publicId: invitationPublicId,
        inviteeId,
        status: 'PENDING',
      },
      select: {
        id: true,
        groupId: true,
        expiresAt: true,
        group: {
          select: { publicId: true, status: true },
        },
        inviter: { select: { publicId: true } },
      },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    return invitation;
  }

  private async activeUser(publicId: string) {
    const user = await this.prisma.user.findUnique({
      where: { publicId },
      select: { id: true, publicId: true, status: true, deletedAt: true },
    });
    if (!user || user.status !== 'ACTIVE' || user.deletedAt) {
      throw new NotFoundException('Member not found');
    }
    return user;
  }

  private displayName(user: {
    showFullName: boolean;
    profile: { displayName: string | null; fullName: string } | null;
  }): string {
    return (
      user.profile?.displayName ??
      (user.showFullName ? user.profile?.fullName : null) ??
      'عضو السعد'
    );
  }

  private nullableTrim(
    value: string | null | undefined,
  ): string | null | undefined {
    if (value === undefined || value === null) return value;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private publicId(prefix: 'grp' | 'inv'): string {
    return `${prefix}_${randomBytes(10).toString('hex').slice(0, 16)}`;
  }
}
