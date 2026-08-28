import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFamilyDto } from './dto/create-family.dto';
import type { CreateFamilyWirdDto } from './dto/create-family-wird.dto';
import type { UpdateFamilyReminderDto } from './dto/update-family-reminder.dto';

const FAMILY_MEMBER_LIMIT = 12;
const FAMILY_OWNER_LIMIT = 3;

@Injectable()
export class FamilyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(ownerId: string, dto: CreateFamilyDto) {
    await this.activeMember(ownerId);
    const owned = await this.prisma.familySpace.count({
      where: { ownerId, status: 'ACTIVE' },
    });
    if (owned >= FAMILY_OWNER_LIMIT) {
      throw new BadRequestException('Family space limit reached');
    }

    const family = await this.prisma.$transaction(async (tx) => {
      const created = await tx.familySpace.create({
        data: {
          publicId: this.publicId('fam'),
          ownerId,
          name: dto.name.trim(),
          description: this.nullableTrim(dto.description),
        },
      });
      await tx.familyMembership.create({
        data: { familyId: created.id, userId: ownerId, role: 'OWNER' },
      });
      return created;
    });

    await this.audit.write({
      actorId: ownerId,
      module: 'FAMILY',
      action: 'FAMILY_SPACE_CREATED',
      entityType: 'FamilySpace',
      entityId: family.id,
      metadata: { familyPublicId: family.publicId },
    });

    return this.detail(ownerId, family.publicId);
  }

  async list(userId: string) {
    const memberships = await this.prisma.familyMembership.findMany({
      where: { userId, family: { status: 'ACTIVE' } },
      orderBy: { joinedAt: 'desc' },
      select: {
        role: true,
        joinedAt: true,
        family: {
          select: {
            id: true,
            publicId: true,
            name: true,
            description: true,
            ownerId: true,
            reminderEnabled: true,
            reminderTime: true,
            _count: { select: { memberships: true } },
          },
        },
      },
    });

    return memberships.map((membership) => ({
      publicId: membership.family.publicId,
      name: membership.family.name,
      description: membership.family.description,
      myRole: membership.role,
      memberCount: membership.family._count.memberships,
      reminderEnabled: membership.family.reminderEnabled,
      reminderTime: membership.family.reminderTime,
      joinedAt: membership.joinedAt,
    }));
  }

  async detail(userId: string, familyPublicId: string) {
    const membership = await this.prisma.familyMembership.findFirst({
      where: {
        userId,
        family: { publicId: familyPublicId, status: 'ACTIVE' },
      },
      select: {
        role: true,
        family: {
          select: {
            id: true,
            publicId: true,
            ownerId: true,
            name: true,
            description: true,
            reminderEnabled: true,
            reminderTime: true,
            memberships: {
              orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
              select: { userId: true, role: true, joinedAt: true },
            },
            wirds: {
              where: { dateKey: this.todayKey() },
              take: 1,
              select: {
                id: true,
                publicId: true,
                title: true,
                body: true,
                dateKey: true,
                creatorId: true,
                completions: { select: { userId: true, completedAt: true } },
              },
            },
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('Family space not found');

    const memberIds = membership.family.memberships.map((item) => item.userId);
    const users = await this.prisma.user.findMany({
      where: { id: { in: memberIds }, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        publicId: true,
        showFullName: true,
        profile: { select: { displayName: true, fullName: true } },
      },
    });
    const userMap = new Map(users.map((member) => [member.id, member]));
    const todayWird = membership.family.wirds[0] ?? null;
    const completionMap = new Map(
      (todayWird?.completions ?? []).map((item) => [item.userId, item.completedAt]),
    );

    return {
      publicId: membership.family.publicId,
      name: membership.family.name,
      description: membership.family.description,
      myRole: membership.role,
      memberLimit: FAMILY_MEMBER_LIMIT,
      reminderEnabled: membership.family.reminderEnabled,
      reminderTime: membership.family.reminderTime,
      members: membership.family.memberships.map((item) => {
        const member = userMap.get(item.userId);
        return {
          publicId: member?.publicId ?? null,
          displayName: member ? this.displayName(member) : 'عضو السعد',
          role: item.role,
          joinedAt: item.joinedAt,
          completedToday: completionMap.has(item.userId),
          completedAt: completionMap.get(item.userId) ?? null,
        };
      }),
      todayWird: todayWird
        ? {
            publicId: todayWird.publicId,
            title: todayWird.title,
            body: todayWird.body,
            dateKey: todayWird.dateKey,
            completionCount: todayWird.completions.length,
            completedByViewer: completionMap.has(userId),
          }
        : null,
    };
  }

  async invitations(userId: string) {
    await this.expireInvitations(userId);
    const invitations = await this.prisma.familyInvitation.findMany({
      where: { inviteeId: userId, status: 'PENDING', expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: {
        publicId: true,
        inviterId: true,
        expiresAt: true,
        createdAt: true,
        family: { select: { publicId: true, name: true } },
      },
    });
    const inviters = await this.userSummaries(invitations.map((item) => item.inviterId));
    return invitations.map((item) => ({
      publicId: item.publicId,
      family: item.family,
      inviter: inviters.get(item.inviterId) ?? { publicId: null, displayName: 'عضو السعد' },
      expiresAt: item.expiresAt,
      createdAt: item.createdAt,
    }));
  }

  async invite(ownerId: string, familyPublicId: string, memberPublicId: string) {
    const family = await this.ownerFamily(ownerId, familyPublicId);
    const memberCount = await this.prisma.familyMembership.count({
      where: { familyId: family.id },
    });
    if (memberCount >= FAMILY_MEMBER_LIMIT) {
      throw new BadRequestException('Family member limit reached');
    }

    const target = await this.prisma.user.findUnique({
      where: { publicId: memberPublicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        deletedAt: true,
        allowGroupInvites: true,
      },
    });
    if (
      !target ||
      target.status !== 'ACTIVE' ||
      target.deletedAt ||
      !target.allowGroupInvites ||
      target.id === ownerId
    ) {
      throw new NotFoundException('Member not found');
    }

    const blocked = await this.prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: ownerId, blockedId: target.id },
          { blockerId: target.id, blockedId: ownerId },
        ],
      },
      select: { id: true },
    });
    if (blocked) throw new NotFoundException('Member not found');

    const member = await this.prisma.familyMembership.findUnique({
      where: { familyId_userId: { familyId: family.id, userId: target.id } },
      select: { userId: true },
    });
    if (member) throw new BadRequestException('Member already belongs to this family');

    const existing = await this.prisma.familyInvitation.findFirst({
      where: { familyId: family.id, inviteeId: target.id, status: 'PENDING' },
      select: { publicId: true, expiresAt: true },
    });
    if (existing && existing.expiresAt > new Date()) {
      return { ...existing, duplicate: true };
    }
    if (existing) {
      await this.prisma.familyInvitation.updateMany({
        where: { familyId: family.id, inviteeId: target.id, status: 'PENDING' },
        data: { status: 'EXPIRED', respondedAt: new Date() },
      });
    }

    const invitation = await this.prisma.familyInvitation.create({
      data: {
        publicId: this.publicId('fin'),
        familyId: family.id,
        inviterId: ownerId,
        inviteeId: target.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000),
      },
      select: { id: true, publicId: true, expiresAt: true },
    });
    await this.audit.write({
      actorId: ownerId,
      module: 'FAMILY',
      action: 'FAMILY_INVITATION_SENT',
      entityType: 'FamilyInvitation',
      entityId: invitation.id,
      metadata: { familyPublicId, inviteePublicId: target.publicId },
    });
    return { publicId: invitation.publicId, expiresAt: invitation.expiresAt, duplicate: false };
  }

  async respond(userId: string, invitationPublicId: string, action: 'accept' | 'decline') {
    const invitation = await this.prisma.familyInvitation.findFirst({
      where: { publicId: invitationPublicId, inviteeId: userId, status: 'PENDING' },
      select: {
        id: true,
        familyId: true,
        expiresAt: true,
        family: { select: { publicId: true, status: true } },
      },
    });
    if (!invitation || invitation.family.status !== 'ACTIVE') {
      throw new NotFoundException('Family invitation not found');
    }
    if (invitation.expiresAt <= new Date()) {
      await this.prisma.familyInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED', respondedAt: new Date() },
      });
      throw new BadRequestException('Family invitation has expired');
    }

    if (action === 'decline') {
      await this.prisma.familyInvitation.update({
        where: { id: invitation.id },
        data: { status: 'DECLINED', respondedAt: new Date() },
      });
      return { accepted: false };
    }

    await this.prisma.$transaction(async (tx) => {
      const count = await tx.familyMembership.count({ where: { familyId: invitation.familyId } });
      if (count >= FAMILY_MEMBER_LIMIT) {
        throw new BadRequestException('Family member limit reached');
      }
      await tx.familyMembership.upsert({
        where: { familyId_userId: { familyId: invitation.familyId, userId } },
        create: { familyId: invitation.familyId, userId, role: 'MEMBER' },
        update: {},
      });
      await tx.familyInvitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      });
    });
    return { accepted: true, familyPublicId: invitation.family.publicId };
  }

  async setTodayWird(
    ownerId: string,
    familyPublicId: string,
    dto: CreateFamilyWirdDto,
  ) {
    const family = await this.ownerFamily(ownerId, familyPublicId);
    const dateKey = this.todayKey();
    const wird = await this.prisma.familyWird.upsert({
      where: { familyId_dateKey: { familyId: family.id, dateKey } },
      create: {
        publicId: this.publicId('fwd'),
        familyId: family.id,
        creatorId: ownerId,
        dateKey,
        title: dto.title.trim(),
        body: dto.body.trim(),
      },
      update: {
        creatorId: ownerId,
        title: dto.title.trim(),
        body: dto.body.trim(),
      },
      select: { id: true, publicId: true, title: true, body: true, dateKey: true },
    });
    await this.audit.write({
      actorId: ownerId,
      module: 'FAMILY',
      action: 'FAMILY_WIRD_SET',
      entityType: 'FamilyWird',
      entityId: wird.id,
      metadata: { familyPublicId, dateKey: this.todayLabel() },
    });
    return wird;
  }

  async completeWird(userId: string, familyPublicId: string, wirdPublicId: string) {
    const membership = await this.memberFamily(userId, familyPublicId);
    const wird = await this.prisma.familyWird.findFirst({
      where: { id: undefined, publicId: wirdPublicId, familyId: membership.family.id, dateKey: this.todayKey() },
      select: { id: true, publicId: true },
    });
    if (!wird) throw new NotFoundException('Family wird not found');

    const existing = await this.prisma.familyWirdCompletion.findUnique({
      where: { wirdId_userId: { wirdId: wird.id, userId } },
      select: { completedAt: true },
    });
    if (!existing) {
      await this.prisma.familyWirdCompletion.create({ data: { wirdId: wird.id, userId } });
    }
    const count = await this.prisma.familyWirdCompletion.count({ where: { wirdId: wird.id } });
    return { completed: true, duplicate: Boolean(existing), completionCount: count };
  }

  async updateReminder(
    ownerId: string,
    familyPublicId: string,
    dto: UpdateFamilyReminderDto,
  ) {
    const family = await this.ownerFamily(ownerId, familyPublicId);
    if (dto.enabled && !dto.time) {
      throw new BadRequestException('Reminder time is required');
    }
    const updated = await this.prisma.familySpace.update({
      where: { id: family.id },
      data: {
        reminderEnabled: dto.enabled,
        reminderTime: dto.enabled ? dto.time : null,
      },
      select: { reminderEnabled: true, reminderTime: true },
    });
    return updated;
  }

  private async ownerFamily(ownerId: string, familyPublicId: string) {
    const membership = await this.prisma.familyMembership.findFirst({
      where: {
        userId: ownerId,
        role: 'OWNER',
        family: { publicId: familyPublicId, status: 'ACTIVE' },
      },
      select: { family: { select: { id: true, publicId: true } } },
    });
    if (!membership) throw new ForbiddenException('Family owner permission is required');
    return membership.family;
  }

  private async memberFamily(userId: string, familyPublicId: string) {
    const membership = await this.prisma.familyMembership.findFirst({
      where: { userId, family: { publicId: familyPublicId, status: 'ACTIVE' } },
      select: { family: { select: { id: true, publicId: true } } },
    });
    if (!membership) throw new NotFoundException('Family space not found');
    return membership;
  }

  private async activeMember(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('Member not found');
    return user;
  }

  private async userSummaries(userIds: string[]) {
    const unique = [...new Set(userIds)];
    if (!unique.length) return new Map<string, { publicId: string | null; displayName: string }>();
    const users = await this.prisma.user.findMany({
      where: { id: { in: unique }, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        publicId: true,
        showFullName: true,
        profile: { select: { displayName: true, fullName: true } },
      },
    });
    return new Map(
      users.map((user) => [
        user.id,
        { publicId: user.publicId, displayName: this.displayName(user) },
      ]),
    );
  }

  private async expireInvitations(inviteeId: string) {
    await this.prisma.familyInvitation.updateMany({
      where: { inviteeId, status: 'PENDING', expiresAt: { lte: new Date() } },
      data: { status: 'EXPIRED', respondedAt: new Date() },
    });
  }

  private displayName(user: {
    showFullName: boolean;
    profile: { displayName: string | null; fullName: string } | null;
  }) {
    return user.profile?.displayName ?? (user.showFullName ? user.profile?.fullName : null) ?? 'عضو السعد';
  }

  private todayLabel(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Baghdad',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  private todayKey(): Date {
    return new Date(`${this.todayLabel()}T00:00:00.000Z`);
  }

  private nullableTrim(value?: string | null): string | null {
    const clean = value?.trim();
    return clean ? clean : null;
  }

  private publicId(prefix: 'fam' | 'fin' | 'fwd'): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
