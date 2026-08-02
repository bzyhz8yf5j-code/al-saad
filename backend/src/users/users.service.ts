import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(normalizedEmail: string) {
    return this.prisma.user.findUnique({
      where: { normalizedEmail },
      include: { profile: true },
    });
  }

  findPublicById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        publicId: true,
        email: true,
        phone: true,
        status: true,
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
      },
    });
  }
}
