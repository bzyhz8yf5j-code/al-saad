import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
      roles: user.roles.map((entry) => entry.role),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        publicId: this.profilePublicId(userId),
        fullName: dto.fullName?.trim() ?? 'مستخدم السعد',
        displayName: dto.displayName?.trim(),
        gender: dto.gender,
        birthDate: dto.birthDate,
        countryCode: dto.countryCode?.toUpperCase(),
        city: dto.city?.trim(),
        biography: dto.biography?.trim(),
      },
      update: {
        fullName: dto.fullName?.trim(),
        displayName: dto.displayName?.trim(),
        gender: dto.gender,
        birthDate: dto.birthDate,
        countryCode: dto.countryCode?.toUpperCase(),
        city: dto.city?.trim(),
        biography: dto.biography?.trim(),
      },
    });

    return this.findPublicById(userId);
  }

  private profilePublicId(userId: string): string {
    return `prf_${userId.replaceAll('-', '').slice(0, 16)}`.slice(0, 20);
  }
}
