import { Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookmarkDto } from './dto/create-bookmark.dto';
import { CreateKhatmahDto } from './dto/create-khatmah.dto';
import { QuranAyahQueryDto } from './dto/quran-query.dto';
import { SaveReadingProgressDto } from './dto/save-reading-progress.dto';
import { UpdateBookmarkNoteDto } from './dto/update-bookmark-note.dto';
import { UpdateKhatmahProgressDto } from './dto/update-khatmah-progress.dto';
import { UpdateKhatmahStatusDto } from './dto/update-khatmah-status.dto';

@Injectable()
export class QuranService {
  constructor(private readonly prisma: PrismaService) {}

  listSurahs() {
    return this.prisma.quranSurah.findMany({ orderBy: { surahNumber: 'asc' } });
  }

  async getSurah(surahNumber: number, query: QuranAyahQueryDto) {
    const surah = await this.prisma.quranSurah.findUnique({ where: { surahNumber } });
    if (!surah) throw new NotFoundException('Surah not found');
    const ayahs = await this.prisma.quranAyah.findMany({
      where: {
        surahNumber,
        ayahNumber: {
          gte: query.from,
          lte: query.to,
        },
      },
      orderBy: { ayahNumber: 'asc' },
    });
    return { surah, ayahs };
  }

  getPage(pageNumber: number) {
    return this.prisma.quranAyah.findMany({
      where: { pageNumber },
      orderBy: [{ surahNumber: 'asc' }, { ayahNumber: 'asc' }],
    });
  }

  getReadingProgress(userId: string) {
    return this.prisma.quranReadingProgress.findUnique({ where: { userId } });
  }

  saveReadingProgress(userId: string, dto: SaveReadingProgressDto) {
    return this.prisma.quranReadingProgress.upsert({
      where: { userId },
      create: { userId, ...dto },
      update: { ...dto, lastReadAt: new Date() },
    });
  }

  listBookmarks(userId: string) {
    return this.prisma.quranBookmark.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        ayah: {
          include: {
            surah: true,
          },
        },
      },
    });
  }

  async addBookmark(userId: string, dto: CreateBookmarkDto) {
    const existing = await this.prisma.quranBookmark.findFirst({
      where: {
        userId,
        surahNumber: dto.surahNumber,
        ayahNumber: dto.ayahNumber,
        deletedAt: null,
      },
      include: {
        ayah: {
          include: {
            surah: true,
          },
        },
      },
    });
    if (existing) return existing;

    return this.prisma.quranBookmark.create({
      data: { userId, publicId: this.publicId('qbm'), ...dto },
      include: {
        ayah: {
          include: {
            surah: true,
          },
        },
      },
    });
  }

  async updateBookmarkNote(
    userId: string,
    bookmarkId: string,
    dto: UpdateBookmarkNoteDto,
  ) {
    const bookmark = await this.prisma.quranBookmark.findFirst({
      where: { id: bookmarkId, userId, deletedAt: null },
    });
    if (!bookmark) throw new NotFoundException('Bookmark not found');

    return this.prisma.quranBookmark.update({
      where: { id: bookmark.id },
      data: { note: dto.note.trim() || null },
      include: {
        ayah: {
          include: {
            surah: true,
          },
        },
      },
    });
  }

  async deleteBookmark(userId: string, bookmarkId: string) {
    const result = await this.prisma.quranBookmark.updateMany({
      where: { id: bookmarkId, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException('Bookmark not found');
    return { deleted: true };
  }

  getTodayWird(userId: string) {
    return this.dailyWirdView(userId);
  }

  async completeTodayWird(userId: string) {
    const wird = await this.ensureTodayWird(userId);
    if (wird.isCompleted) return this.dailyWirdView(userId);

    const khatmah = wird.khatmah;
    if (!khatmah) throw new NotFoundException('Daily wird khatmah not found');

    const ayahs = await this.prisma.quranAyah.findMany({
      where: { pageNumber: khatmah.currentPage },
      orderBy: { globalNumber: 'asc' },
      select: {
        surahNumber: true,
        ayahNumber: true,
        pageNumber: true,
      },
    });
    if (!ayahs.length) throw new NotFoundException('Daily wird page not found');

    const firstAyahBySurah = new Map<number, number>();
    const lastAyahBySurah = new Map<number, number>();
    for (const ayah of ayahs) {
      if (!firstAyahBySurah.has(ayah.surahNumber)) {
        firstAyahBySurah.set(ayah.surahNumber, ayah.ayahNumber);
      }
      lastAyahBySurah.set(ayah.surahNumber, ayah.ayahNumber);
    }

    const lastAyah = ayahs.at(-1)!;
    const completedAt = new Date();
    const progressRate = Math.min(
      100,
      Number(((khatmah.currentPage / 604) * 100).toFixed(2)),
    );
    const khatmahCompleted = khatmah.currentPage >= 604;

    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.quranDailyWird.updateMany({
        where: { id: wird.id, userId, isCompleted: false },
        data: {
          completedAmount: wird.targetAmount,
          isCompleted: true,
          completedAt,
        },
      });
      if (!claimed.count) return;

      await tx.quranKhatmahProgress.createMany({
        data: [...firstAyahBySurah.entries()].map(([surahNumber, fromAyah]) => ({
          khatmahId: khatmah.id,
          surahNumber,
          fromAyah,
          toAyah: lastAyahBySurah.get(surahNumber)!,
          fromPage: khatmah.currentPage,
          toPage: khatmah.currentPage,
        })),
      });

      await tx.quranReadingProgress.upsert({
        where: { userId },
        create: {
          userId,
          surahNumber: lastAyah.surahNumber,
          ayahNumber: lastAyah.ayahNumber,
          pageNumber: lastAyah.pageNumber,
          lastReadAt: completedAt,
        },
        update: {
          surahNumber: lastAyah.surahNumber,
          ayahNumber: lastAyah.ayahNumber,
          pageNumber: lastAyah.pageNumber,
          lastReadAt: completedAt,
        },
      });

      await tx.quranKhatmah.update({
        where: { id: khatmah.id },
        data: {
          currentSurah: lastAyah.surahNumber,
          currentAyah: lastAyah.ayahNumber,
          currentPage: lastAyah.pageNumber,
          progressRate,
          status: khatmahCompleted ? 'COMPLETED' : khatmah.status,
          completedAt: khatmahCompleted ? completedAt : null,
        },
      });
    });

    return this.dailyWirdView(userId);
  }

  listKhatmahs(userId: string) {
    return this.prisma.quranKhatmah.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        wirdPlans: {
          orderBy: { targetDate: 'desc' },
          take: 30,
        },
      },
    });
  }

  async createKhatmah(userId: string, dto: CreateKhatmahDto) {
    const targetDate = this.baghdadDate();
    return this.prisma.$transaction(async (tx) => {
      await tx.quranKhatmah.updateMany({
        where: { userId, status: 'ACTIVE' },
        data: { status: 'PAUSED' },
      });
      const khatmah = await tx.quranKhatmah.create({
        data: { userId, publicId: this.publicId('qkh'), ...dto },
      });
      await tx.quranDailyWird.updateMany({
        where: { userId, targetDate, isCompleted: false },
        data: { khatmahId: khatmah.id },
      });
      return khatmah;
    });
  }

  async updateKhatmahStatus(
    userId: string,
    khatmahId: string,
    dto: UpdateKhatmahStatusDto,
  ) {
    const khatmah = await this.prisma.quranKhatmah.findFirst({
      where: { id: khatmahId, userId },
    });
    if (!khatmah) throw new NotFoundException('Khatmah not found');
    if (khatmah.status === 'COMPLETED' || khatmah.status === 'CANCELLED') {
      return khatmah;
    }

    const targetDate = this.baghdadDate();
    return this.prisma.$transaction(async (tx) => {
      if (dto.status === 'ACTIVE') {
        await tx.quranKhatmah.updateMany({
          where: { userId, status: 'ACTIVE', id: { not: khatmahId } },
          data: { status: 'PAUSED' },
        });
        await tx.quranDailyWird.updateMany({
          where: { userId, targetDate, isCompleted: false },
          data: { khatmahId },
        });
      }

      return tx.quranKhatmah.update({
        where: { id: khatmahId },
        data: { status: dto.status },
      });
    });
  }

  async addKhatmahProgress(userId: string, khatmahId: string, dto: UpdateKhatmahProgressDto) {
    const khatmah = await this.prisma.quranKhatmah.findFirst({ where: { id: khatmahId, userId } });
    if (!khatmah) throw new NotFoundException('Khatmah not found');

    const currentPage = dto.toPage ?? khatmah.currentPage;
    const progressRate = Math.min(100, Number(((currentPage / 604) * 100).toFixed(2)));
    const completed = progressRate >= 100;

    return this.prisma.$transaction(async (tx) => {
      await tx.quranKhatmahProgress.create({ data: { khatmahId, ...dto } });
      return tx.quranKhatmah.update({
        where: { id: khatmahId },
        data: {
          currentSurah: dto.surahNumber,
          currentAyah: dto.toAyah,
          currentPage,
          progressRate,
          status: completed ? 'COMPLETED' : 'ACTIVE',
          completedAt: completed ? new Date() : null,
        },
      });
    });
  }

  private async dailyWirdView(userId: string) {
    const wird = await this.ensureTodayWird(userId);
    const pageNumber = wird.khatmah?.currentPage ?? 1;
    const [firstAyah, lastAyah] = await Promise.all([
      this.prisma.quranAyah.findFirst({
        where: { pageNumber },
        orderBy: { globalNumber: 'asc' },
        select: {
          surahNumber: true,
          ayahNumber: true,
          juzNumber: true,
          surah: { select: { nameAr: true } },
        },
      }),
      this.prisma.quranAyah.findFirst({
        where: { pageNumber },
        orderBy: { globalNumber: 'desc' },
        select: {
          surahNumber: true,
          ayahNumber: true,
          juzNumber: true,
          surah: { select: { nameAr: true } },
        },
      }),
    ]);
    if (!firstAyah || !lastAyah) throw new NotFoundException('Daily wird page not found');

    return {
      publicId: wird.publicId,
      targetDate: wird.targetDate,
      unit: wird.unit,
      targetAmount: wird.targetAmount,
      completedAmount: wird.completedAmount,
      isCompleted: wird.isCompleted,
      completedAt: wird.completedAt,
      pageNumber,
      juzNumber: firstAyah.juzNumber,
      from: {
        surahNumber: firstAyah.surahNumber,
        surahNameAr: firstAyah.surah.nameAr,
        ayahNumber: firstAyah.ayahNumber,
      },
      to: {
        surahNumber: lastAyah.surahNumber,
        surahNameAr: lastAyah.surah.nameAr,
        ayahNumber: lastAyah.ayahNumber,
      },
    };
  }

  private async ensureTodayWird(userId: string) {
    const targetDate = this.baghdadDate();
    const uniqueWhere = { userId_targetDate: { userId, targetDate } };
    const existing = await this.prisma.quranDailyWird.findUnique({
      where: uniqueWhere,
      include: { khatmah: true },
    });
    if (existing?.khatmah) return existing;

    let khatmah = await this.prisma.quranKhatmah.findFirst({
      where: { userId, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (!khatmah) {
      const savedProgress = await this.prisma.quranReadingProgress.findUnique({
        where: { userId },
      });
      khatmah = await this.prisma.quranKhatmah.create({
        data: {
          userId,
          publicId: this.publicId('qkh'),
          title: 'ورد القرآن اليومي',
          currentSurah: savedProgress?.surahNumber ?? 1,
          currentAyah: savedProgress?.ayahNumber ?? 1,
          currentPage: savedProgress?.pageNumber ?? 1,
        },
      });
    }

    if (!existing) {
      const previousWird = await this.prisma.quranDailyWird.findFirst({
        where: {
          userId,
          isCompleted: true,
          targetDate: { lt: targetDate },
          khatmahId: khatmah.id,
        },
        orderBy: { targetDate: 'desc' },
      });
      const pageNumber = previousWird
        ? Math.min(604, khatmah.currentPage + 1)
        : khatmah.currentPage;
      if (pageNumber !== khatmah.currentPage) {
        khatmah = await this.prisma.quranKhatmah.update({
          where: { id: khatmah.id },
          data: { currentPage: pageNumber },
        });
      }
    }

    return this.prisma.quranDailyWird.upsert({
      where: uniqueWhere,
      create: {
        userId,
        publicId: this.publicId('qwd'),
        khatmahId: khatmah.id,
        unit: 'PAGE',
        targetAmount: 1,
        targetDate,
      },
      update: existing?.khatmahId ? {} : { khatmahId: khatmah.id },
      include: { khatmah: true },
    });
  }

  private baghdadDate(): Date {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Baghdad',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
        .formatToParts(new Date())
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, part.value]),
    );
    return new Date(
      Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
    );
  }

  private publicId(prefix: string): string {
    return `${prefix}_${randomBytes(8).toString('hex')}`.slice(0, 20);
  }
}
