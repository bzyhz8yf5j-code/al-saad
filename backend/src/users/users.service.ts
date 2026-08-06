import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateAccountPreferencesDto } from './dto/update-account-preferences.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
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

    return {
      ...user,
      profileCompletion: this.profileCompletion(user.profile),
      roles: user.roles.map((entry) => entry.role),
    };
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
        avatarUrl: this.nullableTrim(dto.avatarUrl),
        biography: this.nullableTrim(dto.biography),
      },
      update: {
        fullName: dto.fullName?.trim(),
        displayName: this.nullableTrim(dto.displayName),
        gender: dto.gender,
        birthDate: dto.birthDate,
        countryCode: this.nullableUpper(dto.countryCode),
        city: this.nullableTrim(dto.city),
        avatarUrl: this.nullableTrim(dto.avatarUrl),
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

  private nullableTrim(value: string | null | undefined): string | null | undefined {
    if (value === undefined || value === null) return value;
    const trimmed = value.trim();
    return trimmed || null;
  }

  private nullableUpper(value: string | null | undefined): string | null | undefined {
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

  private auditProfile(profile: Record<string, unknown> | null): Record<string, unknown> | undefined {
    if (!profile) return undefined;
    const { id, userId, createdAt, updatedAt, birthDate, ...safe } = profile;
    return {
      ...safe,
      birthDate: birthDate instanceof Date ? birthDate.toISOString().slice(0, 10) : birthDate,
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
      Boolean(profile.avatarUrl),
      Boolean(profile.biography),
    ].filter(Boolean).length;
    return Math.round((completed / 8) * 100);
  }

  private profilePublicId(userId: string): string {
    return `prf_${userId.replaceAll('-', '').slice(0, 16)}`.slice(0, 20);
  }
}
