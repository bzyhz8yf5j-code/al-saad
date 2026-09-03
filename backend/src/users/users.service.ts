import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { MediaService } from '../media/media.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateAccountPreferencesDto } from './dto/update-account-preferences.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly media: MediaService,
  ) {}

  findByEmail(normalizedEmail: string) {
    return this.prisma.user.findUnique({
      where: { normalizedEmail },
      include: { profile: true },
    });
  }

  async findPublicById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        publicId: true,
        email: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        passwordChangedAt: true,
        preferredLanguage: true,
        timezone: true,
        profileVisibility: true,
        showFullName: true,
        showBirthDate: true,
        showGender: true,
        showCountry: true,
        showCity: true,
        showBiography: true,
        showOnlineStatus: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
        personalizationEnabled: true,
        nearbyMosqueSuggestions: true,
        lightModeEnabled: true,
        contentSuggestionsEnabled: true,
        createdAt: true,
        profile: {
          select: {
            publicId: true,
            fullName: true,
            displayName: true,
            gender: true,
            birthDate: true,
            countryCode: true,
            city: true,
            avatarUrl: true,
            avatarFileId: true,
            biography: true,
          },
        },
        roles: {
          where: {
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: {
            role: {
              select: { code: true, nameAr: true, nameEn: true },
            },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const profile = user.profile
      ? {
          ...user.profile,
          avatarUrl: user.profile.avatarFileId
            ? this.memberAvatarUrl(user.publicId)
            : user.profile.avatarUrl,
          avatarFileId: undefined,
        }
      : null;

    return {
      ...user,
      profile,
      profileCompletion: this.profileCompletion(user.profile),
      roles: user.roles.map((entry) => entry.role),
    };
  }

  async publicMemberProfile(publicId: string, requesterId?: string) {
    const user = await this.visibleMember(publicId, requesterId);
    const profile = user.profile;

    return {
      publicId: user.publicId,
      profilePublicId: profile?.publicId ?? null,
      displayName:
        profile?.displayName ??
        (user.showFullName ? profile?.fullName : null) ??
        'عضو السعد',
      fullName: user.showFullName ? profile?.fullName ?? null : null,
      birthDate:
        user.showBirthDate && profile?.birthDate
          ? profile.birthDate.toISOString().slice(0, 10)
          : null,
      gender: user.showGender ? profile?.gender ?? null : null,
      countryCode: user.showCountry ? profile?.countryCode ?? null : null,
      city: user.showCity ? profile?.city ?? null : null,
      biography: user.showBiography ? profile?.biography ?? null : null,
      avatarUrl: profile?.avatarFileId
        ? this.memberAvatarUrl(user.publicId)
        : null,
      joinedAt: user.createdAt,
      canDirectMessage:
        Boolean(requesterId) && requesterId !== user.id && user.allowDirectMessages,
      canInviteToGroup:
        Boolean(requesterId) && requesterId !== user.id && user.allowGroupInvites,
    };
  }

  async memberAvatar(publicId: string, requesterId?: string) {
    const user = await this.visibleMember(publicId, requesterId);
    const avatarFileId = user.profile?.avatarFileId;
    if (!avatarFileId) throw new NotFoundException('Avatar not found');
    return this.media.readProfileAvatar(avatarFileId, user.id);
  }

  async privacy(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        profileVisibility: true,
        showFullName: true,
        showBirthDate: true,
        showGender: true,
        showCountry: true,
        showCity: true,
        showBiography: true,
        showOnlineStatus: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async preferences(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        preferredLanguage: true,
        timezone: true,
        personalizationEnabled: true,
        nearbyMosqueSuggestions: true,
        lightModeEnabled: true,
        contentSuggestionsEnabled: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.birthDate && dto.birthDate > new Date()) {
      throw new BadRequestException('Birth date cannot be in the future');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, profile: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const profile = await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        publicId: this.profilePublicId(userId),
        fullName: dto.fullName?.trim() ?? 'مستخدم السعد',
        displayName: this.nullableTrim(dto.displayName),
        gender: dto.gender,
        birthDate: dto.birthDate,
        countryCode: this.nullableUpper(dto.countryCode),
        city: this.nullableTrim(dto.city),
        biography: this.nullableTrim(dto.biography),
      },
      update: {
        fullName: dto.fullName?.trim(),
        displayName: this.nullableTrim(dto.displayName),
        gender: dto.gender,
        birthDate: dto.birthDate,
        countryCode: this.nullableUpper(dto.countryCode),
        city: this.nullableTrim(dto.city),
        biography: this.nullableTrim(dto.biography),
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'PROFILE',
      action: 'PROFILE_UPDATED',
      entityType: 'UserProfile',
      entityId: profile.id,
      oldValues: this.auditProfile(user.profile),
      newValues: this.auditProfile(profile),
    });

    return this.findPublicById(userId);
  }

  async replaceAvatar(userId: string, file: Express.Multer.File) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        profile: {
          select: {
            id: true,
            avatarFileId: true,
            avatarFile: { select: { objectKey: true, publicId: true } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const uploaded = await this.media.uploadProfileAvatar(userId, file);
    const previous = user.profile?.avatarFile;

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.userProfile.upsert({
          where: { userId },
          create: {
            userId,
            publicId: this.profilePublicId(userId),
            fullName: 'مستخدم السعد',
            avatarFileId: uploaded.id,
            avatarUrl: null,
          },
          update: {
            avatarFileId: uploaded.id,
            avatarUrl: null,
          },
        });

        if (user.profile?.avatarFileId) {
          await tx.storedFile.updateMany({
            where: {
              id: user.profile.avatarFileId,
              ownerId: userId,
              deletedAt: null,
            },
            data: { status: 'DELETED', deletedAt: new Date() },
          });
        }
      });
    } catch (error) {
      await this.media.rollbackUpload(uploaded.id, uploaded.objectKey);
      throw error;
    }

    await this.media.deletePhysicalObject(previous?.objectKey);
    await this.audit.write({
      actorId: userId,
      module: 'PROFILE',
      action: previous ? 'AVATAR_REPLACED' : 'AVATAR_ADDED',
      entityType: 'UserProfile',
      entityId: user.profile?.id ?? userId,
      metadata: {
        previousFilePublicId: previous?.publicId ?? null,
        currentFilePublicId: uploaded.publicId,
      },
    });

    return this.findPublicById(userId);
  }

  async removeAvatar(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        avatarFileId: true,
        avatarFile: { select: { objectKey: true, publicId: true } },
      },
    });

    if (!profile?.avatarFileId || !profile.avatarFile) {
      return { deleted: false };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.update({
        where: { userId },
        data: { avatarFileId: null, avatarUrl: null },
      });
      await tx.storedFile.updateMany({
        where: { id: profile.avatarFileId!, ownerId: userId, deletedAt: null },
        data: { status: 'DELETED', deletedAt: new Date() },
      });
    });

    await this.media.deletePhysicalObject(profile.avatarFile.objectKey);
    await this.audit.write({
      actorId: userId,
      module: 'PROFILE',
      action: 'AVATAR_REMOVED',
      entityType: 'UserProfile',
      entityId: profile.id,
      metadata: { filePublicId: profile.avatarFile.publicId },
    });

    return { deleted: true };
  }

  async updatePrivacy(userId: string, dto: UpdatePrivacyDto) {
    const previous = await this.privacy(userId);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        profileVisibility: true,
        showFullName: true,
        showBirthDate: true,
        showGender: true,
        showCountry: true,
        showCity: true,
        showBiography: true,
        showOnlineStatus: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'PROFILE',
      action: 'PRIVACY_PREFERENCES_UPDATED',
      entityType: 'User',
      entityId: userId,
      oldValues: previous,
      newValues: updated,
    });

    return updated;
  }

  async updatePreferences(userId: string, dto: UpdateAccountPreferencesDto) {
    const timezone = dto.timezone?.trim();
    if (timezone && !this.isValidTimezone(timezone)) {
      throw new BadRequestException('Invalid IANA timezone');
    }

    const previous = await this.preferences(userId);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        preferredLanguage: dto.preferredLanguage,
        timezone,
        personalizationEnabled: dto.personalizationEnabled,
        nearbyMosqueSuggestions: dto.nearbyMosqueSuggestions,
        lightModeEnabled: dto.lightModeEnabled,
        contentSuggestionsEnabled: dto.contentSuggestionsEnabled,
      },
      select: {
        preferredLanguage: true,
        timezone: true,
        personalizationEnabled: true,
        nearbyMosqueSuggestions: true,
        lightModeEnabled: true,
        contentSuggestionsEnabled: true,
      },
    });

    await this.audit.write({
      actorId: userId,
      module: 'PROFILE',
      action: 'ACCOUNT_PREFERENCES_UPDATED',
      entityType: 'User',
      entityId: userId,
      oldValues: previous,
      newValues: updated,
    });

    return updated;
  }

  private async visibleMember(publicId: string, requesterId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { publicId },
      select: {
        id: true,
        publicId: true,
        status: true,
        deletedAt: true,
        createdAt: true,
        profileVisibility: true,
        showFullName: true,
        showBirthDate: true,
        showGender: true,
        showCountry: true,
        showCity: true,
        showBiography: true,
        showOnlineStatus: true,
        allowDirectMessages: true,
        allowGroupInvites: true,
        profile: {
          select: {
            publicId: true,
            fullName: true,
            displayName: true,
            gender: true,
            birthDate: true,
            countryCode: true,
            city: true,
            biography: true,
            avatarFileId: true,
          },
        },
      },
    });

    if (!user || user.status !== 'ACTIVE' || user.deletedAt) {
      throw new NotFoundException('Member profile not found');
    }

    const isOwner = requesterId === user.id;
    if (!isOwner) {
      if (user.profileVisibility === 'PRIVATE') {
        throw new NotFoundException('Member profile not found');
      }
      if (user.profileVisibility === 'MEMBERS' && !requesterId) {
        throw new NotFoundException('Member profile not found');
      }
    }

    return user;
  }

  private memberAvatarUrl(publicId: string): string {
    return `/api/v1/members/${publicId}/avatar`;
  }

  private nullableTrim(
    value: string | null | undefined,
  ): string | null | undefined {
    if (value === undefined || value === null) return value;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private nullableUpper(
    value: string | null | undefined,
  ): string | null | undefined {
    if (value === undefined || value === null) return value;
    const trimmed = value.trim();
    return trimmed ? trimmed.toUpperCase() : null;
  }

  private isValidTimezone(value: string): boolean {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  }

  private auditProfile(
    profile: Record<string, unknown> | null,
  ): Record<string, unknown> | undefined {
    if (!profile) return undefined;
    const { id, userId, createdAt, updatedAt, birthDate, ...safe } = profile;
    return {
      ...safe,
      birthDate:
        birthDate instanceof Date
          ? birthDate.toISOString().slice(0, 10)
          : birthDate,
    };
  }

  private profileCompletion(profile: {
    fullName: string;
    displayName: string | null;
    gender: string;
    birthDate: Date | null;
    countryCode: string | null;
    city: string | null;
    avatarUrl: string | null;
    avatarFileId: string | null;
    biography: string | null;
  } | null): number {
    if (!profile) return 0;
    const completed = [
      Boolean(profile.fullName),
      Boolean(profile.displayName),
      profile.gender !== 'UNSPECIFIED',
      Boolean(profile.birthDate),
      Boolean(profile.countryCode),
      Boolean(profile.city),
      Boolean(profile.avatarFileId || profile.avatarUrl),
      Boolean(profile.biography),
    ].filter(Boolean).length;
    return Math.round((completed / 8) * 100);
  }

  private profilePublicId(userId: string): string {
    return `prf_${userId.replaceAll('-', '').slice(0, 16)}`.slice(0, 20);
  }
}
