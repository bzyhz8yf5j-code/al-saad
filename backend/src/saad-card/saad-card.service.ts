import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type Achievement = {
  code: string;
  titleAr: string;
  titleEn: string;
  unlocked: boolean;
  progress: number;
  target: number;
};

@Injectable()
export class SaadCardService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyCard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        publicId: true,
        createdAt: true,
        profile: {
          select: {
            fullName: true,
            displayName: true,
            avatarFileId: true,
            biography: true,
            countryCode: true,
            city: true,
          },
        },
        roles: {
          where: {
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: {
            role: {
              select: {
                code: true,
                nameAr: true,
                nameEn: true,
              },
            },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    const [
      bookmarkCount,
      completedWirdCount,
      completedKhatmahCount,
      completedMemorizationSessions,
      completedMemorizationPlans,
      readingProgress,
      averageMemorizationGrade,
    ] = await Promise.all([
      this.prisma.quranBookmark.count({
        where: { userId, deletedAt: null },
      }),
      this.prisma.quranDailyWird.count({
        where: { userId, isCompleted: true },
      }),
      this.prisma.quranKhatmah.count({
        where: { userId, status: 'COMPLETED' },
      }),
      this.prisma.quranMemorizationSession.count({
        where: { userId, status: 'COMPLETED' },
      }),
      this.prisma.quranMemorizationPlan.count({
        where: { userId, status: 'COMPLETED' },
      }),
      this.prisma.quranReadingProgress.findUnique({
        where: { userId },
        select: {
          surahNumber: true,
          ayahNumber: true,
          pageNumber: true,
          lastReadAt: true,
        },
      }),
      this.prisma.quranMemorizationSession.aggregate({
        where: {
          userId,
          status: 'COMPLETED',
          finalGrade: { not: null },
        },
        _avg: { finalGrade: true },
      }),
    ]);

    const totalPoints =
      bookmarkCount * 2 +
      completedWirdCount * 5 +
      completedMemorizationSessions * 10 +
      completedMemorizationPlans * 100 +
      completedKhatmahCount * 250;

    const level = Math.max(1, Math.floor(totalPoints / 250) + 1);
    const currentLevelStart = (level - 1) * 250;
    const nextLevelAt = level * 250;
    const levelProgress = Math.min(
      100,
      Math.round(((totalPoints - currentLevelStart) / 250) * 100),
    );

    const achievements = this.buildAchievements({
      bookmarkCount,
      completedWirdCount,
      completedKhatmahCount,
      completedMemorizationSessions,
      completedMemorizationPlans,
    });

    return {
      identity: {
        publicId: user.publicId,
        fullName: user.profile?.fullName ?? 'مستخدم السعد',
        displayName:
          user.profile?.displayName ??
          user.profile?.fullName ??
          'مستخدم السعد',
        avatarUrl: user.profile?.avatarFileId
          ? `/api/v1/members/${user.publicId}/avatar`
          : null,
        biography: user.profile?.biography ?? null,
        location: {
          countryCode: user.profile?.countryCode ?? null,
          city: user.profile?.city ?? null,
        },
        memberSince: user.createdAt,
        roles: user.roles.map((entry) => entry.role),
      },
      card: {
        titleAr: 'بطاقة السعد',
        titleEn: 'Al-Saad Card',
        level,
        totalPoints,
        nextLevelAt,
        levelProgress,
        frame: this.resolveFrame(
          level,
          achievements.filter((item) => item.unlocked).length,
        ),
      },
      quran: {
        bookmarks: bookmarkCount,
        completedWirds: completedWirdCount,
        completedKhatmahs: completedKhatmahCount,
        completedMemorizationSessions,
        completedMemorizationPlans,
        averageMemorizationGrade:
          averageMemorizationGrade._avg.finalGrade === null
            ? null
            : Number(averageMemorizationGrade._avg.finalGrade),
        readingProgress,
      },
      achievements,
      unlockedAchievements: achievements.filter((item) => item.unlocked).length,
      totalAchievements: achievements.length,
    };
  }

  async getSummary(userId: string) {
    const card = await this.getMyCard(userId);

    return {
      publicId: card.identity.publicId,
      displayName: card.identity.displayName,
      avatarUrl: card.identity.avatarUrl,
      level: card.card.level,
      totalPoints: card.card.totalPoints,
      frame: card.card.frame,
      unlockedAchievements: card.unlockedAchievements,
    };
  }

  private buildAchievements(input: {
    bookmarkCount: number;
    completedWirdCount: number;
    completedKhatmahCount: number;
    completedMemorizationSessions: number;
    completedMemorizationPlans: number;
  }): Achievement[] {
    return [
      this.achievement(
        'FIRST_BOOKMARK',
        'أول علامة',
        'First Bookmark',
        input.bookmarkCount,
        1,
      ),
      this.achievement(
        'BOOKMARK_COLLECTOR',
        'جامع العلامات',
        'Bookmark Collector',
        input.bookmarkCount,
        25,
      ),
      this.achievement(
        'FIRST_WIRD',
        'بداية الورد',
        'First Wird',
        input.completedWirdCount,
        1,
      ),
      this.achievement(
        'WIRD_30',
        'ثبات ثلاثين وردًا',
        'Thirty Wirds',
        input.completedWirdCount,
        30,
      ),
      this.achievement(
        'FIRST_MEMORIZATION_SESSION',
        'أول جلسة حفظ',
        'First Memorization Session',
        input.completedMemorizationSessions,
        1,
      ),
      this.achievement(
        'MEMORIZATION_50',
        'خمسون جلسة حفظ',
        'Fifty Memorization Sessions',
        input.completedMemorizationSessions,
        50,
      ),
      this.achievement(
        'FIRST_MEMORIZATION_PLAN',
        'إتمام خطة حفظ',
        'Completed Memorization Plan',
        input.completedMemorizationPlans,
        1,
      ),
      this.achievement(
        'FIRST_KHATMAH',
        'الختمة الأولى',
        'First Khatmah',
        input.completedKhatmahCount,
        1,
      ),
      this.achievement(
        'KHATMAH_5',
        'خمس ختمات',
        'Five Khatmahs',
        input.completedKhatmahCount,
        5,
      ),
    ];
  }

  private achievement(
    code: string,
    titleAr: string,
    titleEn: string,
    progress: number,
    target: number,
  ): Achievement {
    return {
      code,
      titleAr,
      titleEn,
      unlocked: progress >= target,
      progress: Math.min(progress, target),
      target,
    };
  }

  private resolveFrame(level: number, unlockedAchievements: number) {
    if (level >= 10 || unlockedAchievements >= 8) return 'GOLD';
    if (level >= 5 || unlockedAchievements >= 5) return 'SILVER';
    if (level >= 2 || unlockedAchievements >= 2) return 'BRONZE';
    return 'CLASSIC';
  }
}
