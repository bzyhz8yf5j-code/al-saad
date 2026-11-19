import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import { MemberInteractionsService } from '../users/member-interactions.service';
import { CreateMemberGroupDto } from './dto/create-member-group.dto';
import { InviteMemberToGroupDto } from './dto/invite-member-to-group.dto';
import { LiveSessionSignalDto } from './dto/live-session-signal.dto';
import { ReviewGroupRecitationDto } from './dto/review-group-recitation.dto';
import { SubmitGroupRecitationDto } from './dto/submit-group-recitation.dto';
import { UpdateGroupMemberRoleDto } from './dto/update-group-member-role.dto';

@Injectable()
export class GroupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly interactions: MemberInteractionsService,
    private readonly audit: AuditService,
    private readonly media: MediaService,
  ) {}

  async createGroup(ownerId: string, dto: CreateMemberGroupDto) {
    const name = dto.name.trim();
    if (name.length < 2) {
      throw new BadRequestException('Group name is too short');
    }

    const group = await this.prisma.$transaction(async (tx) => {
      let owner = await this.memberAccount(ownerId, tx);
      // Preserve the legacy-account recovery flow, but persist the inferred
      // profile value only if council creation and ownership both succeed.
      if (dto.audience && dto.audience !== 'MIXED' &&
          owner.profile?.gender === 'UNSPECIFIED') {
        await tx.userProfile.updateMany({
          where: { userId: ownerId, gender: 'UNSPECIFIED' },
          data: { gender: dto.audience === 'WOMEN' ? 'FEMALE' : 'MALE' },
        });
        owner = await this.memberAccount(ownerId, tx);
      }

      const audience = dto.audience ?? this.audienceFor(owner.profile?.gender);
      if (!audience) {
        throw new BadRequestException(
          'Set the account gender before creating a Quran council',
        );
      }
      this.assertAudience(owner.profile?.gender, audience);

      const created = await tx.memberGroup.create({
        data: {
          publicId: this.publicId('grp'),
          ownerId,
          name,
          description: this.nullableTrim(dto.description),
          kind: dto.kind ?? 'QURAN_MEMORIZATION',
          audience,
          joinMode: dto.joinMode ?? 'INVITE_ONLY',
          capacity: dto.capacity ?? 30,
          scheduleLabel: this.nullableTrim(dto.scheduleLabel),
        },
        select: {
          id: true,
          publicId: true,
          name: true,
          description: true,
          kind: true,
          audience: true,
          joinMode: true,
          capacity: true,
          scheduleLabel: true,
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
      action: 'QURAN_COUNCIL_CREATED',
      entityType: 'MemberGroup',
      entityId: group.id,
      metadata: {
        groupPublicId: group.publicId,
        kind: group.kind,
        audience: group.audience,
        joinMode: group.joinMode,
      },
    });

    return {
      publicId: group.publicId,
      name: group.name,
      description: group.description,
      kind: group.kind,
      audience: group.audience,
      joinMode: group.joinMode,
      capacity: group.capacity,
      scheduleLabel: group.scheduleLabel,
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
            kind: true,
            audience: true,
            joinMode: true,
            capacity: true,
            scheduleLabel: true,
            status: true,
            owner: {
              select: {
                publicId: true,
                showFullName: true,
                profile: { select: { displayName: true, fullName: true } },
              },
            },
            _count: { select: { memberships: true, recitations: true } },
            createdAt: true,
          },
        },
      },
    });

    return memberships.map((membership) => ({
      publicId: membership.group.publicId,
      name: membership.group.name,
      description: membership.group.description,
      kind: membership.group.kind,
      audience: membership.group.audience,
      joinMode: membership.group.joinMode,
      capacity: membership.group.capacity,
      scheduleLabel: membership.group.scheduleLabel,
      status: membership.group.status,
      myRole: membership.role,
      memberCount: membership.group._count.memberships,
      recitationCount: membership.group._count.recitations,
      owner: {
        publicId: membership.group.owner.publicId,
        displayName: this.displayName(membership.group.owner),
      },
      joinedAt: membership.joinedAt,
      createdAt: membership.group.createdAt,
    }));
  }

  async discoverGroups(userId: string) {
    const account = await this.memberAccount(userId);
    const audience = this.audienceFor(account.profile?.gender);

    const groups = await this.prisma.memberGroup.findMany({
      where: {
        status: 'ACTIVE',
        joinMode: 'OPEN',
        audience: audience ? { in: [audience, 'MIXED'] } : 'MIXED',
        memberships: { none: { userId } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        publicId: true,
        name: true,
        description: true,
        kind: true,
        audience: true,
        joinMode: true,
        capacity: true,
        scheduleLabel: true,
        owner: {
          select: {
            publicId: true,
            showFullName: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
        _count: { select: { memberships: true, recitations: true } },
        createdAt: true,
      },
    });

    return groups
      .filter((group) => group._count.memberships < group.capacity)
      .map((group) => ({
        publicId: group.publicId,
        name: group.name,
        description: group.description,
        kind: group.kind,
        audience: group.audience,
        joinMode: group.joinMode,
        capacity: group.capacity,
        scheduleLabel: group.scheduleLabel,
        memberCount: group._count.memberships,
        recitationCount: group._count.recitations,
        owner: {
          publicId: group.owner.publicId,
          displayName: this.displayName(group.owner),
        },
        createdAt: group.createdAt,
      }));
  }

  async joinOpenGroup(userId: string, groupPublicId: string) {
    const account = await this.memberAccount(userId);
    const group = await this.prisma.memberGroup.findUnique({
      where: { publicId: groupPublicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        joinMode: true,
        audience: true,
        capacity: true,
      },
    });
    if (!group || group.status !== 'ACTIVE') {
      throw new NotFoundException('Group not found');
    }
    if (group.joinMode !== 'OPEN') {
      throw new ForbiddenException('This council requires an invitation');
    }
    this.assertAudience(account.profile?.gender, group.audience);

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.memberGroupMembership.findUnique({
        where: { groupId_userId: { groupId: group.id, userId } },
        select: { userId: true },
      });
      if (existing) return;

      const memberCount = await tx.memberGroupMembership.count({
        where: { groupId: group.id },
      });
      if (memberCount >= group.capacity) {
        throw new BadRequestException('Council capacity has been reached');
      }

      await tx.memberGroupMembership.create({
        data: { groupId: group.id, userId, role: 'MEMBER' },
      });
      await tx.memberGroupInvitation.updateMany({
        where: { groupId: group.id, inviteeId: userId, status: 'PENDING' },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      });
    });

    await this.audit.write({
      actorId: userId,
      module: 'GROUPS',
      action: 'OPEN_QURAN_COUNCIL_JOINED',
      entityType: 'MemberGroup',
      entityId: group.id,
      metadata: { groupPublicId },
    });

    return { joined: true, groupPublicId };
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
            kind: true,
            audience: true,
            joinMode: true,
            capacity: true,
            scheduleLabel: true,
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
      kind: membership.group.kind,
      audience: membership.group.audience,
      joinMode: membership.group.joinMode,
      capacity: membership.group.capacity,
      scheduleLabel: membership.group.scheduleLabel,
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

  async deleteGroup(ownerId: string, groupPublicId: string) {
    const group = await this.prisma.memberGroup.findFirst({
      where: { publicId: groupPublicId, status: 'ACTIVE' },
      select: { id: true, ownerId: true, publicId: true },
    });
    if (!group) throw new NotFoundException('Group not found');
    if (group.ownerId !== ownerId) {
      throw new ForbiddenException('Only the council owner can delete the council');
    }

    const liveSessions = await this.prisma.memberGroupLiveSession.findMany({
      where: { groupId: group.id, status: 'LIVE' },
      select: { id: true, publicId: true },
    });
    const liveSessionIds = liveSessions.map((session) => session.id);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      if (liveSessionIds.length > 0) {
        await tx.memberGroupLiveSession.updateMany({
          where: { id: { in: liveSessionIds }, status: 'LIVE' },
          data: {
            status: 'ENDED',
            endedAt: now,
            archivedAt: now,
            archiveReason: 'COUNCIL_DELETED_BY_OWNER',
          },
        });
        await tx.memberGroupLiveParticipant.updateMany({
          where: { sessionId: { in: liveSessionIds }, leftAt: null },
          data: { leftAt: now, micState: 'MUTED', handRaisedAt: null },
        });
      }
      await tx.memberGroupInvitation.updateMany({
        where: { groupId: group.id, status: 'PENDING' },
        data: { status: 'CANCELLED', respondedAt: now },
      });
      await tx.memberGroup.update({
        where: { id: group.id },
        data: { status: 'ARCHIVED' },
      });
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'GROUPS',
      action: 'QURAN_COUNCIL_DELETED',
      entityType: 'MemberGroup',
      entityId: group.id,
      metadata: {
        groupPublicId,
        liveSessionPublicIds: liveSessions.map((session) => session.publicId),
      },
    });

    return {
      deleted: true,
      archived: true,
      liveSessionPublicIds: liveSessions.map((session) => session.publicId),
    };
  }

  async updateMemberRole(
    ownerId: string,
    groupPublicId: string,
    memberPublicId: string,
    dto: UpdateGroupMemberRoleDto,
  ) {
    const owner = await this.prisma.memberGroupMembership.findFirst({
      where: {
        userId: ownerId,
        role: 'OWNER',
        group: { publicId: groupPublicId, status: 'ACTIVE' },
      },
      select: { group: { select: { id: true } } },
    });
    if (!owner) {
      throw new ForbiddenException('Only the council owner can manage supervisors');
    }

    const target = await this.activeUser(memberPublicId);
    const membership = await this.prisma.memberGroupMembership.findUnique({
      where: {
        groupId_userId: { groupId: owner.group.id, userId: target.id },
      },
      select: { role: true },
    });
    if (!membership) throw new NotFoundException('Group member not found');
    if (membership.role === 'OWNER') {
      throw new BadRequestException('The council owner role cannot be changed');
    }

    const updated = await this.prisma.memberGroupMembership.update({
      where: {
        groupId_userId: { groupId: owner.group.id, userId: target.id },
      },
      data: { role: dto.role },
      select: { role: true, joinedAt: true },
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'GROUPS',
      action: 'QURAN_COUNCIL_MEMBER_ROLE_CHANGED',
      entityType: 'MemberGroup',
      entityId: owner.group.id,
      metadata: { groupPublicId, memberPublicId, role: updated.role },
    });

    return {
      groupPublicId,
      memberPublicId,
      role: updated.role,
      joinedAt: updated.joinedAt,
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
    this.assertAudience(invitee.profile?.gender, manager.group.audience);
    if (manager.group._count.memberships >= manager.group.capacity) {
      throw new BadRequestException('Council capacity has been reached');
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
      metadata: { groupPublicId, inviteePublicId: memberPublicId },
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
            kind: true,
            audience: true,
            joinMode: true,
            capacity: true,
            scheduleLabel: true,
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
        kind: invitation.group.kind,
        audience: invitation.group.audience,
        joinMode: invitation.group.joinMode,
        capacity: invitation.group.capacity,
        scheduleLabel: invitation.group.scheduleLabel,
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
    const invitation = await this.pendingInvitation(inviteeId, invitationPublicId);
    const account = await this.memberAccount(inviteeId);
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
    this.assertAudience(account.profile?.gender, invitation.group.audience);

    const capability = await this.interactions.capabilities(
      inviteeId,
      invitation.inviter.publicId,
    );
    if (capability.relationshipBlocked) {
      throw new ForbiddenException('Invitation is unavailable');
    }

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.memberGroupMembership.findUnique({
        where: {
          groupId_userId: { groupId: invitation.groupId, userId: inviteeId },
        },
        select: { userId: true },
      });
      if (!existing) {
        const count = await tx.memberGroupMembership.count({
          where: { groupId: invitation.groupId },
        });
        if (count >= invitation.group.capacity) {
          throw new BadRequestException('Council capacity has been reached');
        }
        await tx.memberGroupMembership.create({
          data: {
            groupId: invitation.groupId,
            userId: inviteeId,
            role: 'MEMBER',
          },
        });
      }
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
    const invitation = await this.pendingInvitation(inviteeId, invitationPublicId);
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

  async liveSession(userId: string, groupPublicId: string) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: membership.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) return null;

    await this.prisma.memberGroupLiveParticipant.updateMany({
      where: { sessionId: session.id, userId, leftAt: null },
      data: { lastSeenAt: new Date() },
    });
    return this.liveSessionView(userId, session);
  }

  async startLiveSession(userId: string, groupPublicId: string) {
    const manager = await this.groupManager(userId, groupPublicId);
    let session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: manager.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) {
      session = await this.prisma.memberGroupLiveSession.create({
        data: {
          publicId: this.publicId('live'),
          groupId: manager.group.id,
          hostId: userId,
        },
      });
      await this.audit.write({
        actorId: userId,
        module: 'GROUPS',
        action: 'GROUP_LIVE_SESSION_STARTED',
        entityType: 'MemberGroupLiveSession',
        entityId: session.id,
        metadata: { groupPublicId, liveSessionPublicId: session.publicId },
      });
    }
    return this.liveSessionView(userId, session);
  }

  async joinLiveSession(userId: string, groupPublicId: string) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: membership.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) throw new NotFoundException('No live session is active');

    await this.prisma.$transaction(async (tx) => {
      const participant = await tx.memberGroupLiveParticipant.upsert({
        where: { sessionId_userId: { sessionId: session.id, userId } },
        create: { sessionId: session.id, userId },
        update: {},
      });
      if (participant.bannedAt) {
        throw new ForbiddenException('You are blocked from this live session');
      }
      const rejoined = await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId, bannedAt: null },
        data: { leftAt: null, joinedAt: new Date(), lastSeenAt: new Date() },
      });
      if (rejoined.count !== 1) {
        throw new ForbiddenException('You are blocked from this live session');
      }
    });
    return this.liveSessionView(userId, session);
  }

  async leaveLiveSession(userId: string, groupPublicId: string) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: membership.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) return { left: true };
    if (session.hostId === userId) {
      throw new BadRequestException('Transfer hosting or archive the session before leaving');
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId, leftAt: null, bannedAt: null, role: { not: 'HOST' } },
        data: { leftAt: new Date(), lastSeenAt: new Date(), handRaisedAt: null },
      });
      await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId, leftAt: { not: null }, micState: { not: 'FORCED_MUTED' } },
        data: { micState: 'MUTED' },
      });
    });
    return { left: true };
  }

  async endLiveSession(userId: string, groupPublicId: string) {
    const manager = await this.groupManager(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: manager.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) return { ended: true };

    await this.prisma.$transaction([
      this.prisma.memberGroupLiveSession.update({
        where: { id: session.id },
        data: { status: 'ENDED', endedAt: new Date() },
      }),
      this.prisma.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, leftAt: null },
        data: { leftAt: new Date(), lastSeenAt: new Date() },
      }),
    ]);
    await this.audit.write({
      actorId: userId,
      module: 'GROUPS',
      action: 'GROUP_LIVE_SESSION_ENDED',
      entityType: 'MemberGroupLiveSession',
      entityId: session.id,
      metadata: { groupPublicId, liveSessionPublicId: session.publicId },
    });
    return { ended: true };
  }

  async sendLiveSignal(
    userId: string,
    groupPublicId: string,
    dto: LiveSessionSignalDto,
  ) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: membership.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) throw new NotFoundException('No live session is active');

    const sender = await this.prisma.memberGroupLiveParticipant.findUnique({
      where: { sessionId_userId: { sessionId: session.id, userId } },
    });
    if (!sender || sender.leftAt || sender.bannedAt) {
      throw new ForbiddenException('Join the live session before sending audio');
    }
    // The compatibility endpoint must enforce the same offer restrictions as V2.
    if (dto.kind === 'OFFER' &&
        (!['SPEAKER', 'MODERATOR', 'HOST', 'SAAD_ADMIN'].includes(sender.role) ||
          sender.micState !== 'UNMUTED')) {
      throw new ForbiddenException('Microphone publishing is not allowed');
    }
    const target = await this.prisma.user.findFirst({
      where: {
        publicId: dto.targetMemberPublicId,
        memberGroupMemberships: { some: { groupId: membership.group.id } },
      },
      select: { id: true },
    });
    if (!target) throw new NotFoundException('Live participant not found');
    const targetParticipant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: {
          sessionId_userId: { sessionId: session.id, userId: target.id },
        },
      });
    if (!targetParticipant || targetParticipant.leftAt || targetParticipant.bannedAt) {
      throw new NotFoundException('Live participant not found');
    }
    const serialized = JSON.stringify(dto.payload);
    if (serialized.length > 32_000) {
      throw new BadRequestException('Live signal is too large');
    }

    await this.prisma.memberGroupLiveSignal.create({
      data: {
        publicId: this.publicId('sig'),
        sessionId: session.id,
        senderId: userId,
        targetUserId: target.id,
        kind: dto.kind,
        payload: dto.payload as never,
      },
    });
    return { sent: true };
  }

  async listLiveSignals(
    userId: string,
    groupPublicId: string,
    after?: string,
  ) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const session = await this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId: membership.group.id, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
    if (!session) return { signals: [], cursor: new Date().toISOString() };
    const participant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: { sessionId_userId: { sessionId: session.id, userId } },
      });
    if (!participant || participant.leftAt || participant.bannedAt) {
      throw new ForbiddenException('Join the live session first');
    }
    await this.prisma.memberGroupLiveParticipant.update({
      where: { sessionId_userId: { sessionId: session.id, userId } },
      data: { lastSeenAt: new Date() },
    });

    const parsed = after ? new Date(after) : new Date(Date.now() - 30_000);
    const from = Number.isNaN(parsed.getTime())
      ? new Date(Date.now() - 30_000)
      : parsed;
    const signals = await this.prisma.memberGroupLiveSignal.findMany({
      where: {
        sessionId: session.id,
        targetUserId: userId,
        createdAt: { gte: from },
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
    const senderIds = [...new Set(signals.map((signal) => signal.senderId))];
    const senders = await this.prisma.user.findMany({
      where: { id: { in: senderIds } },
      select: { id: true, publicId: true },
    });
    const senderPublicId = new Map(
      senders.map((sender) => [sender.id, sender.publicId]),
    );
    return {
      signals: signals.map((signal) => ({
        publicId: signal.publicId,
        kind: signal.kind,
        payload: signal.payload,
        senderMemberPublicId: senderPublicId.get(signal.senderId),
        createdAt: signal.createdAt,
      })),
      cursor: new Date().toISOString(),
    };
  }

  private async liveSessionView(
    userId: string,
    session: {
      id: string;
      publicId: string;
      hostId: string;
      status: 'LIVE' | 'ENDED';
      startedAt: Date;
    },
  ) {
    const cutoff = new Date(Date.now() - 45_000);
    const participants = await this.prisma.memberGroupLiveParticipant.findMany({
      where: {
        sessionId: session.id,
        leftAt: null,
        bannedAt: null,
        lastSeenAt: { gte: cutoff },
      },
      orderBy: { joinedAt: 'asc' },
    });
    const userIds = [...new Set([session.hostId, ...participants.map((item) => item.userId), userId])];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        publicId: true,
        showFullName: true,
        profile: { select: { displayName: true, fullName: true } },
      },
    });
    const userById = new Map(users.map((user) => [user.id, user]));
    return {
      publicId: session.publicId,
      status: session.status,
      startedAt: session.startedAt,
      hostMemberPublicId: userById.get(session.hostId)?.publicId ?? null,
      selfMemberPublicId: userById.get(userId)?.publicId ?? null,
      participants: participants.flatMap((participant) => {
        const user = userById.get(participant.userId);
        return user
          ? [{
              publicId: user.publicId,
              displayName: this.displayName(user),
              joinedAt: participant.joinedAt,
              isHost: participant.userId === session.hostId,
            }]
          : [];
      }),
    };
  }

  async listRecitations(userId: string, groupPublicId: string) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const recitations = await this.prisma.memberGroupRecitation.findMany({
      where: { groupId: membership.group.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        publicId: true,
        title: true,
        surahNumber: true,
        fromAyah: true,
        toAyah: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
        submitter: {
          select: {
            publicId: true,
            showFullName: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
        supervisor: {
          select: {
            publicId: true,
            showFullName: true,
            profile: { select: { displayName: true, fullName: true } },
          },
        },
      },
    });

    return recitations.map((recitation) => ({
      publicId: recitation.publicId,
      title: recitation.title,
      surahNumber: recitation.surahNumber,
      fromAyah: recitation.fromAyah,
      toAyah: recitation.toAyah,
      status: recitation.status,
      reviewNote: recitation.reviewNote,
      reviewedAt: recitation.reviewedAt,
      createdAt: recitation.createdAt,
      audioUrl:
        `/api/v1/groups/${groupPublicId}/recitations/${recitation.publicId}/audio`,
      submitter: {
        publicId: recitation.submitter.publicId,
        displayName: this.displayName(recitation.submitter),
      },
      supervisor: recitation.supervisor
        ? {
            publicId: recitation.supervisor.publicId,
            displayName: this.displayName(recitation.supervisor),
          }
        : null,
    }));
  }

  async submitRecitation(
    userId: string,
    groupPublicId: string,
    audio: Express.Multer.File,
    dto: SubmitGroupRecitationDto,
  ) {
    const membership = await this.groupMembership(userId, groupPublicId);
    if (
      (dto.fromAyah === undefined) !== (dto.toAyah === undefined) ||
      (dto.fromAyah !== undefined &&
        dto.toAyah !== undefined &&
        dto.toAyah < dto.fromAyah)
    ) {
      throw new BadRequestException('Ayah range is invalid');
    }

    const stored = await this.media.uploadGroupRecitation(userId, audio);
    try {
      const recitation = await this.prisma.memberGroupRecitation.create({
        data: {
          publicId: this.publicId('rec'),
          groupId: membership.group.id,
          submitterId: userId,
          audioFileId: stored.id,
          title: dto.title.trim(),
          surahNumber: dto.surahNumber,
          fromAyah: dto.fromAyah,
          toAyah: dto.toAyah,
        },
        select: {
          id: true,
          publicId: true,
          title: true,
          surahNumber: true,
          fromAyah: true,
          toAyah: true,
          status: true,
          createdAt: true,
        },
      });

      await this.audit.write({
        actorId: userId,
        module: 'GROUPS',
        action: 'GROUP_RECITATION_SUBMITTED',
        entityType: 'MemberGroupRecitation',
        entityId: recitation.id,
        metadata: { groupPublicId, recitationPublicId: recitation.publicId },
      });

      return {
        publicId: recitation.publicId,
        title: recitation.title,
        surahNumber: recitation.surahNumber,
        fromAyah: recitation.fromAyah,
        toAyah: recitation.toAyah,
        status: recitation.status,
        reviewNote: null,
        reviewedAt: null,
        createdAt: recitation.createdAt,
        audioUrl:
          `/api/v1/groups/${groupPublicId}/recitations/${recitation.publicId}/audio`,
      };
    } catch (error) {
      await this.media.rollbackUpload(stored.id, stored.objectKey);
      throw error;
    }
  }

  async reviewRecitation(
    supervisorId: string,
    groupPublicId: string,
    recitationPublicId: string,
    dto: ReviewGroupRecitationDto,
  ) {
    const manager = await this.groupManager(supervisorId, groupPublicId);
    const existing = await this.prisma.memberGroupRecitation.findFirst({
      where: { publicId: recitationPublicId, groupId: manager.group.id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Recitation not found');

    const recitation = await this.prisma.memberGroupRecitation.update({
      where: { id: existing.id },
      data: {
        status: dto.status,
        supervisorId,
        reviewNote: this.nullableTrim(dto.reviewNote),
        reviewedAt: new Date(),
      },
      select: {
        id: true,
        publicId: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
      },
    });

    await this.audit.write({
      actorId: supervisorId,
      module: 'GROUPS',
      action: 'GROUP_RECITATION_REVIEWED',
      entityType: 'MemberGroupRecitation',
      entityId: recitation.id,
      metadata: {
        groupPublicId,
        recitationPublicId,
        status: recitation.status,
      },
    });

    return {
      publicId: recitation.publicId,
      status: recitation.status,
      reviewNote: recitation.reviewNote,
      reviewedAt: recitation.reviewedAt,
    };
  }

  async readRecitationAudio(
    userId: string,
    groupPublicId: string,
    recitationPublicId: string,
  ) {
    const membership = await this.groupMembership(userId, groupPublicId);
    const recitation = await this.prisma.memberGroupRecitation.findFirst({
      where: { publicId: recitationPublicId, groupId: membership.group.id },
      select: { audioFileId: true },
    });
    if (!recitation) throw new NotFoundException('Recitation not found');
    return this.media.readStoredFile(recitation.audioFileId);
  }

  private async groupMembership(userId: string, groupPublicId: string) {
    const membership = await this.prisma.memberGroupMembership.findFirst({
      where: { userId, group: { publicId: groupPublicId, status: 'ACTIVE' } },
      select: {
        role: true,
        group: {
          select: {
            id: true,
            publicId: true,
            kind: true,
            audience: true,
            capacity: true,
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('Group not found');
    return membership;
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
        group: {
          select: {
            id: true,
            publicId: true,
            audience: true,
            capacity: true,
            _count: { select: { memberships: true } },
          },
        },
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
      where: { publicId: invitationPublicId, inviteeId, status: 'PENDING' },
      select: {
        id: true,
        groupId: true,
        expiresAt: true,
        group: {
          select: {
            publicId: true,
            status: true,
            audience: true,
            capacity: true,
          },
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
      select: {
        id: true,
        publicId: true,
        status: true,
        deletedAt: true,
        profile: { select: { gender: true } },
      },
    });
    if (!user || user.status !== 'ACTIVE' || user.deletedAt) {
      throw new NotFoundException('Member not found');
    }
    return user;
  }

  private async memberAccount(
    userId: string,
    database: Pick<PrismaService, 'user'> = this.prisma,
  ) {
    const user = await database.user.findFirst({
      where: { id: userId, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        publicId: true,
        profile: { select: { gender: true } },
      },
    });
    if (!user) throw new NotFoundException('Member not found');
    return user;
  }

  private audienceFor(
    gender: 'MALE' | 'FEMALE' | 'UNSPECIFIED' | null | undefined,
  ): 'MEN' | 'WOMEN' | null {
    if (gender === 'MALE') return 'MEN';
    if (gender === 'FEMALE') return 'WOMEN';
    return null;
  }

  private assertAudience(
    gender: 'MALE' | 'FEMALE' | 'UNSPECIFIED' | null | undefined,
    audience: 'MEN' | 'WOMEN' | 'MIXED',
  ): void {
    if (audience === 'MIXED') return;
    const memberAudience = this.audienceFor(gender);
    if (!memberAudience) {
      throw new BadRequestException(
        'Set the account gender before joining a Quran council',
      );
    }
    if (memberAudience !== audience) {
      throw new ForbiddenException('This council is not available to this account');
    }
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

  private publicId(prefix: 'grp' | 'inv' | 'rec' | 'live' | 'sig'): string {
    return `${prefix}_${randomBytes(10).toString('hex').slice(0, 16)}`;
  }
}
