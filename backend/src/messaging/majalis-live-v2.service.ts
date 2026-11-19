import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHmac, randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { LiveSessionSignalDto } from './dto/live-session-signal.dto';
import {
  MajalisLiveMicDto,
  MajalisLiveReasonDto,
  MajalisLiveRoleDto,
} from './dto/majalis-live-v2.dto';
import {
  canMajalisLive,
  canModerateTarget,
  defaultLiveRole,
  type MajalisLiveAction,
  type MajalisLiveRole,
} from './majalis-live-v2.policy';

type LiveSessionShape = {
  id: string;
  publicId: string;
  hostId: string;
  status: 'LIVE' | 'ENDED';
  startedAt: Date;
  archivedAt?: Date | null;
};

@Injectable()
export class MajalisLiveV2Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async state(actorId: string, groupPublicId: string) {
    const context = await this.context(actorId, groupPublicId);
    const session = await this.currentSession(context.group.id);
    if (!session) return null;
    return this.view(actorId, context.isAdmin, session);
  }

  async transport(actorId: string, groupPublicId: string) {
    await this.context(actorId, groupPublicId);

    const turnUrls = (process.env.MAJALIS_TURN_URLS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);
    const iceServers: Array<{
      urls: string | string[];
      username?: string;
      credential?: string;
    }> = [{ urls: 'stun:stun.cloudflare.com:3478' }];

    let turnCredentialMode: 'NONE' | 'STATIC' | 'EPHEMERAL' = 'NONE';
    let turnCredentialExpiresAt: string | null = null;

    if (turnUrls.length) {
      const sharedSecret = process.env.MAJALIS_TURN_SHARED_SECRET?.trim();
      const staticUsername = process.env.MAJALIS_TURN_USERNAME?.trim();
      const staticCredential = process.env.MAJALIS_TURN_CREDENTIAL?.trim();

      if (sharedSecret) {
        const requestedTtl = Number.parseInt(
          process.env.MAJALIS_TURN_TTL_SECONDS ?? '900',
          10,
        );
        const ttl = Number.isFinite(requestedTtl)
          ? Math.min(3600, Math.max(300, requestedTtl))
          : 900;
        const expiresAtSeconds = Math.floor(Date.now() / 1000) + ttl;
        const username = `${expiresAtSeconds}:majalis-${randomBytes(6).toString('hex')}`;
        const credential = createHmac('sha1', sharedSecret)
          .update(username)
          .digest('base64');
        iceServers.push({ urls: turnUrls, username, credential });
        turnCredentialMode = 'EPHEMERAL';
        turnCredentialExpiresAt = new Date(
          expiresAtSeconds * 1000,
        ).toISOString();
      } else if (staticUsername && staticCredential) {
        iceServers.push({
          urls: turnUrls,
          username: staticUsername,
          credential: staticCredential,
        });
        turnCredentialMode = 'STATIC';
      }
    }

    const requested = (
      process.env.MAJALIS_MEDIA_TRANSPORT ?? 'mesh'
    ).toLowerCase();
    const sfuUrl = process.env.MAJALIS_SFU_URL?.trim() || null;

    return {
      mode: 'MESH' as const,
      targetMode: requested === 'sfu' ? ('SFU' as const) : ('MESH' as const),
      iceServers,
      turnConfigured: iceServers.length > 1,
      turnCredentialMode,
      turnCredentialExpiresAt,
      sfu: {
        prepared: Boolean(sfuUrl),
        active: false,
        endpoint: sfuUrl,
      },
    };
  }

  async start(actorId: string, groupPublicId: string) {
    const context = await this.context(actorId, groupPublicId);
    if (
      !context.isAdmin &&
      !['OWNER', 'MODERATOR'].includes(context.membership?.role ?? '')
    ) {
      throw new ForbiddenException(
        'Only a council supervisor can start a live session',
      );
    }

    let session = await this.currentSession(context.group.id);
    if (!session) {
      session = await this.prisma.memberGroupLiveSession.create({
        data: {
          publicId: this.publicId('live'),
          groupId: context.group.id,
          hostId: actorId,
        },
      });
      await this.prisma.memberGroupLiveParticipant.create({
        data: {
          sessionId: session.id,
          userId: actorId,
          role: 'HOST',
          micState: 'MUTED',
        },
      });
      await this.writeAudit(
        actorId,
        'MAJALIS_LIVE_V2_STARTED',
        session.id,
        groupPublicId,
        session.publicId,
      );
    }
    return this.view(actorId, context.isAdmin, session);
  }

  async join(actorId: string, groupPublicId: string) {
    const context = await this.context(actorId, groupPublicId);
    const session = await this.currentSession(context.group.id);
    if (!session) throw new NotFoundException('No live session is active');

    const existing = await this.prisma.memberGroupLiveParticipant.findUnique({
      where: {
        sessionId_userId: { sessionId: session.id, userId: actorId },
      },
    });
    if (existing?.bannedAt) {
      throw new ForbiddenException('You are blocked from this live session');
    }

    const role: MajalisLiveRole = context.isAdmin
      ? 'SAAD_ADMIN'
      : defaultLiveRole(
          context.membership!.role,
          session.hostId === actorId,
        );

    await this.prisma.$transaction(async (tx) => {
      await tx.memberGroupLiveParticipant.upsert({
        where: { sessionId_userId: { sessionId: session.id, userId: actorId } },
        create: { sessionId: session.id, userId: actorId, role, micState: 'MUTED' },
        update: {},
      });
      const joined = await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId: actorId, bannedAt: null },
        data: {
          leftAt: null,
          kickedAt: null,
          lastSeenAt: new Date(),
          ...(session.hostId === actorId ? { role: 'HOST' as const } : {}),
        },
      });
      if (joined.count !== 1) throw new ForbiddenException('You are blocked from this live session');
    });
    return this.view(actorId, context.isAdmin, session);
  }

  async leave(actorId: string, groupPublicId: string) {
    const { session, participant } = await this.activeParticipant(
      actorId,
      groupPublicId,
    );
    if (participant.role === 'HOST') {
      throw new BadRequestException(
        'Transfer hosting or archive the session before leaving',
      );
    }
    await this.prisma.$transaction(async (tx) => {
      const left = await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId: actorId, leftAt: null, bannedAt: null, role: { not: 'HOST' } },
        data: { leftAt: new Date(), handRaisedAt: null },
      });
      if (left.count !== 1) throw new ForbiddenException('Live participation changed');
      await tx.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, userId: actorId, micState: { not: 'FORCED_MUTED' } },
        data: { micState: 'MUTED' },
      });
    });
    return { left: true };
  }

  async raiseHand(actorId: string, groupPublicId: string) {
    const { session, participant } = await this.activeParticipant(
      actorId,
      groupPublicId,
    );
    if (participant.role !== 'LISTENER') {
      throw new BadRequestException(
        'Only listeners can enter the speaking queue',
      );
    }
    const updated = await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: { sessionId: session.id, userId: actorId },
      },
      data: { handRaisedAt: participant.handRaisedAt ?? new Date() },
      select: { handRaisedAt: true },
    });
    return { raised: true, handRaisedAt: updated.handRaisedAt };
  }

  async lowerHand(actorId: string, groupPublicId: string) {
    const { session } = await this.activeParticipant(actorId, groupPublicId);
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: { sessionId: session.id, userId: actorId },
      },
      data: { handRaisedAt: null },
    });
    return { raised: false };
  }

  async dismissHand(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'DISMISS_HAND',
    );
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: { handRaisedAt: null },
    });
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_HAND_DISMISSED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      { targetMemberPublicId: memberPublicId },
    );
    return { raised: false, dismissed: true };
  }

  async setSelfMic(
    actorId: string,
    groupPublicId: string,
    dto: MajalisLiveMicDto,
  ) {
    const { session, participant, actorRole } = await this.activeParticipant(
      actorId,
      groupPublicId,
    );
    if (dto.enabled && !canMajalisLive(actorRole, 'SPEAK')) {
      throw new ForbiddenException('You are not currently a speaker');
    }
    if (dto.enabled && participant.micState === 'FORCED_MUTED') {
      throw new ForbiddenException('A supervisor muted your microphone');
    }
    // Self-mute must never release a supervisor's forced mute. Guard the
    // write itself against a concurrent demotion, ban or forced mute.
    const result = await this.prisma.memberGroupLiveParticipant.updateMany({
      where: {
        sessionId: session.id,
        userId: actorId,
        leftAt: null,
        bannedAt: null,
        micState: { not: 'FORCED_MUTED' },
        ...(dto.enabled && actorRole !== 'SAAD_ADMIN'
          ? { role: { in: ['SPEAKER', 'MODERATOR', 'HOST', 'SAAD_ADMIN'] as MajalisLiveRole[] } }
          : {}),
      },
      data: {
        micState: dto.enabled ? 'UNMUTED' : 'MUTED',
        lastSeenAt: new Date(),
      },
    });
    if (dto.enabled && result.count !== 1) {
      throw new ForbiddenException('Microphone permission changed; ask your supervisor');
    }
    return { enabled: dto.enabled };
  }

  async setRole(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
    dto: MajalisLiveRoleDto,
  ) {
    const action: MajalisLiveAction =
      dto.role === 'MODERATOR'
        ? 'MANAGE_MODERATORS'
        : dto.role === 'SPEAKER'
          ? 'PROMOTE_SPEAKER'
          : 'DEMOTE_SPEAKER';
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      action,
    );
    if (target.participant.role === 'HOST') {
      throw new BadRequestException(
        'Transfer hosting before changing the host role',
      );
    }
    if (
      target.actorRole === 'MODERATOR' &&
      ['MODERATOR', 'SAAD_ADMIN'].includes(target.participant.role)
    ) {
      throw new ForbiddenException(
        'Moderators cannot change another moderator',
      );
    }

    const updated = await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: {
        role: dto.role,
        micState: 'MUTED',
        handRaisedAt: null,
        promotedAt: dto.role === 'SPEAKER' ? new Date() : null,
      },
      select: { role: true, micState: true },
    });

    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_ROLE_CHANGED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      { targetMemberPublicId: memberPublicId, role: updated.role },
    );
    return {
      memberPublicId,
      role: updated.role,
      micState: updated.micState,
    };
  }

  async forceMute(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'MUTE_PARTICIPANT',
    );
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: { micState: 'FORCED_MUTED' },
    });
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_FORCE_MUTED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      { targetMemberPublicId: memberPublicId },
    );
    return { muted: true };
  }

  async releaseMute(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'UNMUTE_PARTICIPANT',
    );
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: { micState: 'MUTED' },
    });
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_FORCE_MUTE_RELEASED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      { targetMemberPublicId: memberPublicId },
    );
    return { muted: false, released: true };
  }

  async kick(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
    dto: MajalisLiveReasonDto,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'KICK_PARTICIPANT',
    );
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: {
        leftAt: new Date(),
        kickedAt: new Date(),
        micState: 'MUTED',
        handRaisedAt: null,
      },
    });
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_KICKED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      {
        targetMemberPublicId: memberPublicId,
        reason: dto.reason?.trim() || null,
      },
    );
    return { kicked: true };
  }

  async ban(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
    dto: MajalisLiveReasonDto,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'BAN_PARTICIPANT',
    );
    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: {
          sessionId: target.session.id,
          userId: target.targetUserId,
        },
      },
      data: {
        leftAt: new Date(),
        bannedAt: new Date(),
        banReason: dto.reason?.trim() || null,
        micState: 'MUTED',
        handRaisedAt: null,
      },
    });
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_BANNED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      {
        targetMemberPublicId: memberPublicId,
        reason: dto.reason?.trim() || null,
      },
    );
    return { banned: true };
  }

  async transferHost(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
  ) {
    const target = await this.moderationTarget(
      actorId,
      groupPublicId,
      memberPublicId,
      'TRANSFER_HOST',
      true,
    );
    await this.prisma.$transaction([
      this.prisma.memberGroupLiveSession.update({
        where: { id: target.session.id },
        data: { hostId: target.targetUserId },
      }),
      this.prisma.memberGroupLiveParticipant.update({
        where: {
          sessionId_userId: {
            sessionId: target.session.id,
            userId: target.session.hostId,
          },
        },
        data: { role: 'MODERATOR', micState: 'MUTED' },
      }),
      this.prisma.memberGroupLiveParticipant.update({
        where: {
          sessionId_userId: {
            sessionId: target.session.id,
            userId: target.targetUserId,
          },
        },
        data: { role: 'HOST', micState: 'MUTED', handRaisedAt: null },
      }),
    ]);
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_HOST_TRANSFERRED',
      target.session.id,
      groupPublicId,
      target.session.publicId,
      { targetMemberPublicId: memberPublicId },
    );
    return { transferred: true, hostMemberPublicId: memberPublicId };
  }

  async archive(
    actorId: string,
    groupPublicId: string,
    dto: MajalisLiveReasonDto,
  ) {
    const context = await this.context(actorId, groupPublicId);
    const session = await this.currentSession(context.group.id);
    if (!session) return { archived: true };
    const actorRole = await this.actorRole(actorId, context.isAdmin, session);
    this.assertAction(actorRole, 'ARCHIVE_SESSION');

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.memberGroupLiveSession.update({
        where: { id: session.id },
        data: {
          status: 'ENDED',
          endedAt: now,
          archivedAt: now,
          archiveReason: dto.reason?.trim() || null,
        },
      }),
      this.prisma.memberGroupLiveParticipant.updateMany({
        where: { sessionId: session.id, leftAt: null },
        data: { leftAt: now, micState: 'MUTED', handRaisedAt: null },
      }),
    ]);
    await this.writeAudit(
      actorId,
      'MAJALIS_LIVE_V2_ARCHIVED',
      session.id,
      groupPublicId,
      session.publicId,
      { reason: dto.reason?.trim() || null },
    );
    return { archived: true };
  }

  async sendSignal(
    actorId: string,
    groupPublicId: string,
    dto: LiveSessionSignalDto,
  ) {
    const { session, participant, actorRole } = await this.activeParticipant(
      actorId,
      groupPublicId,
    );

    if (dto.kind === 'OFFER') {
      if (!canMajalisLive(actorRole, 'SPEAK')) {
        throw new ForbiddenException(
          'Listeners cannot publish audio offers',
        );
      }
      if (participant.micState !== 'UNMUTED') {
        throw new ForbiddenException(
          'Open the microphone before publishing audio',
        );
      }
    }

    const targetUser = await this.prisma.user.findFirst({
      where: {
        publicId: dto.targetMemberPublicId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!targetUser) throw new NotFoundException('Live participant not found');
    if (targetUser.id === actorId) {
      throw new BadRequestException('Cannot signal the same participant');
    }

    const targetParticipant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: {
          sessionId_userId: {
            sessionId: session.id,
            userId: targetUser.id,
          },
        },
        select: { leftAt: true, bannedAt: true },
      });
    if (
      !targetParticipant ||
      targetParticipant.leftAt ||
      targetParticipant.bannedAt
    ) {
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
        senderId: actorId,
        targetUserId: targetUser.id,
        kind: dto.kind,
        payload: dto.payload as never,
      },
    });
    return { sent: true };
  }

  async listSignals(
    actorId: string,
    groupPublicId: string,
    after?: string,
  ) {
    const { session } = await this.activeParticipant(actorId, groupPublicId);

    await this.prisma.memberGroupLiveParticipant.update({
      where: {
        sessionId_userId: { sessionId: session.id, userId: actorId },
      },
      data: { lastSeenAt: new Date() },
    });

    const windowEnd = new Date();
    const parsed = after ? new Date(after) : new Date(windowEnd.getTime() - 30_000);
    const parsedTime = Number.isNaN(parsed.getTime())
      ? windowEnd.getTime() - 30_000
      : parsed.getTime();
    const from = new Date(
      Math.max(parsedTime, windowEnd.getTime() - 60_000),
    );

    const signals = await this.prisma.memberGroupLiveSignal.findMany({
      where: {
        sessionId: session.id,
        targetUserId: actorId,
        createdAt: { gte: from, lte: windowEnd },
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
      cursor: windowEnd.toISOString(),
    };
  }

  private async moderationTarget(
    actorId: string,
    groupPublicId: string,
    memberPublicId: string,
    action: MajalisLiveAction,
    allowHigherTarget = false,
  ) {
    const context = await this.context(actorId, groupPublicId);
    const session = await this.currentSession(context.group.id);
    if (!session) throw new NotFoundException('No live session is active');
    const actorRole = await this.actorRole(actorId, context.isAdmin, session);
    this.assertAction(actorRole, action);

    const targetUser = await this.prisma.user.findFirst({
      where: {
        publicId: memberPublicId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!targetUser) throw new NotFoundException('Live participant not found');
    if (targetUser.id === actorId) {
      throw new BadRequestException(
        'This action requires another participant',
      );
    }

    const participant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: {
          sessionId_userId: {
            sessionId: session.id,
            userId: targetUser.id,
          },
        },
      });
    if (!participant || participant.leftAt || participant.bannedAt) {
      throw new NotFoundException('Live participant not found');
    }
    if (
      !allowHigherTarget &&
      !canModerateTarget(actorRole, participant.role as MajalisLiveRole)
    ) {
      throw new ForbiddenException(
        'You cannot manage a participant with this role',
      );
    }
    return {
      context,
      session,
      actorRole,
      participant,
      targetUserId: targetUser.id,
    };
  }

  private async activeParticipant(actorId: string, groupPublicId: string) {
    const context = await this.context(actorId, groupPublicId);
    const session = await this.currentSession(context.group.id);
    if (!session) throw new NotFoundException('No live session is active');

    const participant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: {
          sessionId_userId: { sessionId: session.id, userId: actorId },
        },
      });
    if (!participant || participant.leftAt || participant.bannedAt) {
      throw new ForbiddenException('Join the live session first');
    }
    const actorRole = context.isAdmin
      ? ('SAAD_ADMIN' as const)
      : (participant.role as MajalisLiveRole);
    return { context, session, participant, actorRole };
  }

  private async context(actorId: string, groupPublicId: string) {
    const [group, isAdmin] = await Promise.all([
      this.prisma.memberGroup.findFirst({
        where: { publicId: groupPublicId, status: 'ACTIVE' },
        select: { id: true, publicId: true },
      }),
      this.isPlatformAdmin(actorId),
    ]);
    if (!group) throw new NotFoundException('Group not found');

    const membership = await this.prisma.memberGroupMembership.findUnique({
      where: { groupId_userId: { groupId: group.id, userId: actorId } },
      select: { role: true },
    });
    if (!membership && !isAdmin) {
      throw new ForbiddenException('Council membership is required');
    }
    return { group, membership, isAdmin };
  }

  private async currentSession(groupId: string) {
    return this.prisma.memberGroupLiveSession.findFirst({
      where: { groupId, status: 'LIVE' },
      orderBy: { startedAt: 'desc' },
    });
  }

  private async actorRole(
    actorId: string,
    isAdmin: boolean,
    session: { id: string; hostId: string },
  ) {
    if (isAdmin) return 'SAAD_ADMIN' as const;
    if (session.hostId === actorId) return 'HOST' as const;

    const participant =
      await this.prisma.memberGroupLiveParticipant.findUnique({
        where: {
          sessionId_userId: { sessionId: session.id, userId: actorId },
        },
        select: { role: true, leftAt: true, bannedAt: true },
      });
    if (!participant || participant.leftAt || participant.bannedAt) {
      throw new ForbiddenException('Join the live session first');
    }
    return participant.role as MajalisLiveRole;
  }

  private assertAction(role: MajalisLiveRole, action: MajalisLiveAction) {
    if (!canMajalisLive(role, action)) {
      throw new ForbiddenException(
        'This live-session action is not allowed',
      );
    }
  }

  private async isPlatformAdmin(userId: string) {
    const role = await this.prisma.userRole.findFirst({
      where: {
        userId,
        role: { code: 'PLATFORM_ADMIN', isActive: true },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { userId: true },
    });
    return Boolean(role);
  }

  private async view(
    actorId: string,
    isAdmin: boolean,
    session: LiveSessionShape,
  ) {
    const participants =
      await this.prisma.memberGroupLiveParticipant.findMany({
        where: { sessionId: session.id, leftAt: null, bannedAt: null },
        orderBy: [{ handRaisedAt: 'asc' }, { joinedAt: 'asc' }],
      });
    const users = await this.prisma.user.findMany({
      where: { id: { in: participants.map((item) => item.userId) } },
      select: {
        id: true,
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
    });
    const byId = new Map(users.map((user) => [user.id, user]));
    const queue = participants
      .filter((participant) => participant.handRaisedAt)
      .sort(
        (a, b) =>
          a.handRaisedAt!.getTime() - b.handRaisedAt!.getTime(),
      );
    const queuePosition = new Map(
      queue.map((participant, index) => [participant.userId, index + 1]),
    );
    const self =
      participants.find((item) => item.userId === actorId) ?? null;

    return {
      publicId: session.publicId,
      status: session.status,
      startedAt: session.startedAt,
      hostMemberPublicId: byId.get(session.hostId)?.publicId ?? null,
      selfMemberPublicId: byId.get(actorId)?.publicId ?? null,
      selfRole: isAdmin ? 'SAAD_ADMIN' : self?.role ?? null,
      joined: Boolean(self),
      queueLength: queue.length,
      participants: participants
        .map((participant) => {
          const user = byId.get(participant.userId);
          return {
            publicId: user?.publicId ?? null,
            displayName: this.displayName(user),
            avatarUrl: user?.profile?.avatarFileId
              ? `/api/v1/members/${user.publicId}/avatar`
              : null,
            role: participant.role,
            micState: participant.micState,
            handRaisedAt: participant.handRaisedAt,
            queuePosition:
              queuePosition.get(participant.userId) ?? null,
            joinedAt: participant.joinedAt,
            isHost: participant.userId === session.hostId,
          };
        })
        .filter((participant) => participant.publicId),
    };
  }

  private displayName(
    user:
      | {
          showFullName: boolean;
          profile: {
            displayName: string | null;
            fullName: string | null;
            avatarFileId: string | null;
          } | null;
        }
      | undefined,
  ) {
    if (!user) return 'عضو السعد';
    if (user.showFullName && user.profile?.fullName) {
      return user.profile.fullName;
    }
    return (
      user.profile?.displayName ||
      user.profile?.fullName ||
      'عضو السعد'
    );
  }

  private publicId(prefix: string) {
    return `${prefix}_${randomBytes(8).toString('hex')}`;
  }

  private async writeAudit(
    actorId: string,
    action: string,
    entityId: string,
    groupPublicId: string,
    liveSessionPublicId: string,
    metadata: Record<string, unknown> = {},
  ) {
    await this.audit.write({
      actorId,
      module: 'GROUPS',
      action,
      entityType: 'MemberGroupLiveSession',
      entityId,
      metadata: {
        groupPublicId,
        liveSessionPublicId,
        ...metadata,
      },
    });
  }
}
